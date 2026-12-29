'use strict';
// Synthetic only: no app launch, network, real accounts or state files.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const elements={},actions={},logs=[],account={id:'synthetic'},acc2={id:'other'};
let persists=0,opened=0,rejectWrite=false,modalCount=0,fail='',clock=Date.UTC(2026,0,1),timer=null;
class Clock extends Date{static now(){return clock}}
function el(k){return elements[k]??=( {value:'',disabled:false,hidden:false,validity:{},checkValidity:()=>true} )}
const env=vm.createContext({Date:Clock,esc,opt:(v,t)=>'<option>'+esc(t)+'</option>',btn:(id,t)=>'<button id="'+id+'">'+t+'</button>',
 document:{querySelectorAll:()=>[]},setTimeout:(f)=>{timer=f;return 1},clearTimeout:()=>{},
 $:el,modal:()=>{modalCount++},act:(id,f)=>{actions[id]=f},find:id=>id===account.id?account:id===acc2.id?acc2:null,
 write:async()=>{persists++;if(rejectWrite)throw Error('forced failure')},closePop:()=>opened++,renderList:()=>{},error:m=>{fail=m},
 confirm:()=>true,console});
const source=fs.readFileSync(path.join(__dirname,'../src/accounts.js'),'utf8');vm.runInContext(source,env);
env.manageAccount=()=>{};const Q=env.quota341View,C=env.quota341Compact;
const rec=(kind='remainingPct',value=25,more={})=>({source:'manual',period:'unknown',at:clock,kind,value,...more});
const quote=r=>Q({id:'a',quota341:r},clock),test=(name,f)=>{f();logs.push(name)};
test('unknown despite arbitrary reply stats',()=>{assert.equal(Q({id:'a',stats:12345}).state,'unknown');assert.doesNotMatch(C(account),/%|Token/)});
test('provider billing never conflated',()=>assert.equal(Q({id:'a',provider:true,quota341:rec()}).label,'接口额度未知'));
test('separate used vs remaining percentages',()=>{assert.match(quote(rec('usedPct',70)).label,/已用 70%/);assert.match(quote(rec('remainingPct',70)).label,/剩余 70%/);assert.equal(quote(rec('usedPct',70)).label.includes('30%'),false)});
test('integer tokens and counts keep units',()=>{assert.match(quote(rec('tokens',12)).label,/12 Token/);assert.match(quote(rec('count',3)).label,/3 次/);assert.equal(quote(rec('count',0)).state,'empty')});
test('limited / zero / low / fractional / 100% used',()=>{for(const [k,v,state] of [['limited',null,'empty'],['remainingPct',0,'empty'],['usedPct',100,'empty'],['remainingPct',7.5,'low'],['remainingPct',100,'manual'],['usedPct',2,'manual']])assert.equal(quote(rec(k,v)).state,state)});
test('time, cycle and provenance explicit',()=>{const q=quote(rec('remainingPct',23,{period:'week'}));for(const s of ['非实时','记录于','本周','未记录重置'])assert.ok(q.detail.includes(s))});
test('reset boundary becomes stale, never a refill',()=>{const original=rec('remainingPct',7,{resetAt:clock+100});const before=JSON.stringify(original);assert.equal(quote(original).state,'low');assert.equal(Q({quota341:original},clock+100).state,'stale');assert.doesNotMatch(Q({quota341:original},clock+101).label,/100|7/);assert.equal(JSON.stringify(original),before);assert.equal(quote(rec('tokens',12,{resetAt:clock-1})).state,'stale')});
test('24h local expiry, with or without reset, never a refill',()=>{for(const resetAt of [null,clock+172800000]){const r=rec('count',7,{resetAt});assert.equal(Q({quota341:r},clock+86399999).state,'manual');const stale=Q({quota341:r},clock+86400000);assert.equal(stale.state,'stale');assert.equal(stale.display,'剩余 7 次');assert.doesNotMatch(stale.label,/7|100/)} });
test('manual record time visibly present, unknown has none',()=>{const html=C({id:'a',quota341:rec('count',7)}),visible=html.slice(html.indexOf('>')+1);assert.match(visible,/手记.*记录 \d{2}\/\d{2} \d{2}:\d{2}/);assert.doesNotMatch(C(acc2),/记录 \d|\d{2}:\d{2}/)});
test('reject malformed, future, injected or untrusted records',()=>{for(const r of [rec('count',1.5),rec('tokens',Number.MAX_SAFE_INTEGER+1),rec('remainingPct',101),rec('usedPct',-1),rec('usedPct','90'),rec('tokens',NaN),rec('tokens',Infinity),rec('limited',4),rec('none',1),rec('count',1,{period:'<img>'}),rec('count',1,{source:'official'}),rec('count',1,{at:clock+300}),rec('count',1,{resetAt:Infinity}),rec('count',1,{at:0}),{}])assert.equal(quote(r).state,'unknown')});
test('compact escapes all attributes',()=>{const html=C({id:'"><img src=a>'});assert.doesNotMatch(html,/<img/);assert.match(html,/&quot;/);assert.match(html,/data-quota-state="unknown"/)});
test('round trip only preserves recorded data',()=>{const a={id:'a',quota341:rec('count',7)};assert.equal(Q(JSON.parse(JSON.stringify(a))).label,'手记 · 剩余 7 次');assert.equal(Q(acc2).state,'unknown')});
test('one local expiry callback, no external work',()=>{account.quota341=rec('tokens',3,{resetAt:clock+10});const node={dataset:{quota341Key:account.id},outerHTML:''};env.document.querySelectorAll=()=>[node];assert.match(C(account),/data-quota-state="manual"/);clock+=11;assert.ok(timer);timer();assert.match(node.outerHTML,/data-quota-state="stale"/);delete account.quota341;});
test('24h no-reset timer updates mounted label',()=>{account.quota341=rec('tokens',3);const node={dataset:{quota341Key:account.id},outerHTML:''};env.document.querySelectorAll=()=>[node];assert.match(C(account),/data-quota-state="manual"/);clock+=86400000;assert.ok(timer);timer();assert.match(node.outerHTML,/data-quota-state="stale"/);assert.match(node.outerHTML.slice(node.outerHTML.indexOf('>')+1),/待更新.*记录/);delete account.quota341;});
(async()=>{
 env.quota341Form(account);assert.equal(modalCount,1);assert.equal(persists,0);assert.equal(account.quota341,undefined);
 el('#quota341Kind').value='remainingPct';el('#quota341Value').value='';el('#quota341Period').value='week';await actions.quota341Save();assert.equal(persists,0);
 el('#quota341Value').value='25';await actions.quota341Save();assert.equal(persists,1);assert.equal(opened,1);assert.equal(account.quota341.value,25);assert.equal(account.quota341.at,clock);assert.equal(acc2.quota341,undefined);logs.push('explicit form save, blank rejection and per-account isolation');
 const prior=JSON.stringify(account.quota341);env.quota341Form(account);el('#quota341Kind').value='remainingPct';el('#quota341Value').value='8';rejectWrite=true;await actions.quota341Save();assert.equal(JSON.stringify(account.quota341),prior);assert.match(fail,/未保存/);logs.push('failed write restores prior record');
 rejectWrite=false;await actions.quota341Clear();assert.equal(account.quota341,undefined);logs.push('clear affects only the selected account');
 console.log('PASS '+logs.length+' synthetic quota checks: '+logs.join('; '));
})().catch(e=>{console.error(e);process.exitCode=1});
