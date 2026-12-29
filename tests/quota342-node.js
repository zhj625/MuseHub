'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {quota342ParseUsage:P,quota342ReadPage:R,quota342SettingsHref:S}=require('../src/quota342-page.js');
let n=0;function check(name,fn){fn();n++;console.log('PASS '+name)}
check('exact percent direction and weekly context',()=>{
 assert.deepEqual(P(['Usage','Weekly usage','26.25% used']),{kind:'usedPct',value:26.25,period:'week',resetAt:null,extraTokens:null});
 assert.equal(P(['Weekly usage','12% remaining']).kind,'remainingPct');
 assert.equal(P(['本周额度','已用 50%']).value,50);
});
check('explicit remaining/used pair accepted only if exactly complementary',()=>{
 assert.equal(P(['Weekly usage','26.25% used','73.75% remaining']).kind,'usedPct');
 assert.equal(P(['Weekly usage','26.25% used','30% remaining']),null);
 assert.equal(P(['20% used','30% used']),null);
});
check('additional tokens kept separate, no arithmetic on them',()=>{
 const q=P(['Weekly usage','30% used','Additional tokens','17,000 tokens remaining']);
 assert.equal(q.value,30);assert.equal(q.extraTokens,17000);
 assert.equal(P(['Additional tokens','17,000 tokens remaining']),null);
});
check('actual separate localized Usage row, exact extra unit and date-only reset',()=>{
 const p=P(['使用情况','免费版','已使用 0%','周限额重置时间：1月4日','额外的使用额度','已使用 0%（剩余 10 亿个词元）','从不过期']);
 assert.equal(p.value,0);assert.equal(p.period,'week');assert.equal(p.resetAt,null);assert.equal(p.resetDateLabel,'1月4日');assert.equal(p.planLabel,'免费版');
 assert.equal(p.extraUsedPct,0);assert.equal(p.extraTokenText,'剩余 10 亿个词元');assert.equal(p.extraNoExpiry,true);
 assert(!('extraUsedPct' in P(['免费版','已使用 12%','周限额重置时间：1月4日'])));
 assert.equal(P(['免费版','已使用 12%','额外的使用额度','已使用 10%','已使用 20%']).value,12);
 assert(!('extraUsedPct' in P(['免费版','已使用 12%','额外的使用额度','已使用 10%','已使用 20%'])));
});
check('reset and limit status only if explicitly available',()=>{
 const ts=Date.UTC(2029,0,1);assert.equal(P(['Weekly usage limit reached'],ts).resetAt,ts);
 assert.equal(P(['Weekly usage limit reached']).kind,'limited');
 assert.equal(P(['Usage','20% used','Resets tomorrow']).resetAt,null);
});
check('unlabeled, malformed, unrelated, conflicting fields fail closed',()=>{
 for(const list of [['Usage','20%'],['Usage','101% used'],['Weekly usage','-1% remaining'],['Usage','hello 40% used'],['Weekly usage','1,000 tokens remaining','1,500 tokens remaining'],['Weekly usage','9007199254740992 tokens remaining'],['Usage','<img>20% used']])assert.equal(P(list),null);
});
check('source/ready gate before any DOM queries',()=>{
 const poison={readyState:'complete',querySelectorAll(){throw Error('must not read DOM')}};
 for(const loc of [{protocol:'http:',hostname:'muse.ai'},{protocol:'https:',hostname:'muse.ai.evil.example'},{protocol:'https:',hostname:'muse.ai',port:'8080'}])assert.equal(R(poison,loc).status,'wrong-source');
 assert.equal(R({readyState:'loading'},{protocol:'https:',hostname:'muse.ai'}).status,'waiting');
});
check('Settings exact ordinary route and in-page link, all other destinations rejected',()=>{
 const loc=new URL('https://muse.ai/');
 for(const s of ['/settings','/settings/','#settings','https://muse.ai/settings'])assert.equal(S(s,loc),true,s);
 assert.equal(S('#',loc,'menuitem'),true);assert.equal(S('#',loc,'button'),false);
 for(const s of ['/settings/manage','/settings/account-management','/settings?tab=billing','/settings#purchase','/settings?other=1','/settings#other','/settings/usage','https://outside.invalid/settings','https://x@muse.ai/settings','javascript:alert(1)',''])assert.equal(S(s,loc,'menuitem'),false,s);
 assert.equal(S('/settings',loc,'menuitem','_blank'),false);
});
let time=Date.UTC(2026,11,29),account={id:'A'},peer={id:'B'},slot='A',writes=0;
const byId=id=>id===account.id?account:id===peer.id?peer:null,esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
class Clock extends Date{static now(){return time}}
let response,resolve,saveError=false;const els=[];
const context=vm.createContext({Date:Clock,esc,$:()=>null,document:{querySelectorAll:()=>els},setTimeout:()=>0,clearTimeout:()=>{},find:byId,
 jobs:new Map(),batch:null,closingPages:false,slots:new Map([['A',{account:'A'}],['B',{account:'B'}]]),docked:'A',notice:()=>{},write:async()=>{writes++;if(saveError)throw Error('synthetic failure')},
 call:async()=>response,console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/accounts.js'),'utf8'),context);
const mk=(a,more={})=>({source:'official-page',account:a.id,at:time,kind:'usedPct',value:30,period:'week',resetAt:null,extraTokens:100,...more});
const view=(a)=>context.quota342View(a,time);
check('fresh official remaining derived only from explicit used %, status and time',()=>{
 account.quota342=mk(account);assert.equal(view(account).state,'official');
 assert.match(view(account).label,/剩余 70%.*已用 30%/);assert.match(view(account).detail,/额外.*不计入/);
 assert.match(view(account).detail,/100% - 官网已用百分比换算.*并非官网直接/);
 assert.match(context.quota341Compact(account),/100% - 官网已用百分比换算/);
 assert.match(context.quota341Compact(account),/官网.*记录/);assert.equal(view(peer).state,'unknown');
});
check('direct remaining does not get used-percent conversion disclosure',()=>{account.quota342=mk(account,{kind:'remainingPct',value:12});assert.match(view(account).label,/剩余 12%/);assert.doesNotMatch(view(account).detail,/100% - 官网已用/)});
check('wrong-account and unknown source ignored, no fake timestamp',()=>{
 peer.quota342=mk(account);assert.equal(view(peer).state,'unknown');
 peer.quota342=mk(peer,{source:'unverified'});assert.equal(view(peer).state,'unknown');
 delete peer.quota342;
});
check('expiry / failure / reset do not manufacture balance',()=>{
 const q=mk(account);account.quota342=q;
 time+=15*60000;assert.equal(view(account).state,'stale');assert.doesNotMatch(view(account).label,/%/);assert.equal(account.quota342.at,q.at);
 account.quota342=mk(account,{resetAt:time});assert.equal(view(account).state,'stale');
 account.quota342=mk(account,{failedAt:time});assert.equal(view(account).state,'stale');
 delete account.quota342;
});
check('manual record preserved as fallback, providers never inherit Muse balance',()=>{
 account.quota341={source:'manual',kind:'count',value:2,period:'week',at:time,resetAt:null};
 account.quota342=mk(account,{failedAt:time});assert.match(view(account).label,/手记/);
 assert.equal(view({...account,provider:true}).label,'接口额度未知');
 delete account.quota342;delete account.quota341;
});
check('extended snapshots preserve independent source/reset/expiry and no missing numbers',()=>{
 const a={id:'A',quota347:{source:'official-subscription',account:'A',kind:'usedPct',value:3,period:'week',at:time,resetAt:time+1000,extraUsedPct:0,extraTokenText:'剩余 10 亿个词元',extraNoExpiry:true,planLabel:'免费版'}};
 const q=context.quota342View(a,time),v=context.quota3412ChatView(a,q,null,time);
 assert.equal(v.weekly.usedPct,3);assert.equal(v.weekly.remainingPct,97);assert.equal(v.extra.usedPct,0);assert.equal(v.extra.tokenText,'剩余 10 亿个词元');assert.equal(v.extra.expiryText,'从不过期');
 const later=time+1001;const after=context.quota3412ChatView(a,context.quota342View(a,later),null,later);
 assert.equal(after.weekly.state,'stale');assert.equal(after.weekly.meterPct,null);assert.equal(after.extra.state,'known');
 const stale= context.quota3412ChatView(a,context.quota342View(a,time+900001),null,time+900001);
 assert.equal(stale.extra.state,'stale');assert.equal(stale.extra.usedPct,null);
 a.quota347={...a.quota347,resetAt:null,resetDateLabel:'1月4日',extraUsedPct:null,extraTokenText:null,extraNoExpiry:null};
 const missing=context.quota3412ChatView(a,context.quota342View(a,time),null,time);assert.match(missing.weekly.resetText,/1月4日.*具体时刻未提供/);assert.equal(missing.extra.state,'unknown');assert.equal(missing.extra.tokenText,null);
 assert.equal(context.quota342RecordValue(a,{...a.quota347,extraTokenText:'<img>',extraUsedPct:101},'official-subscription',time).extraUsedPct,undefined);
});
(async()=>{
 const read=context.quota342Read;response={status:'ok',account:'A',slot:'A',at:time,kind:'usedPct',value:33,period:'week',resetAt:null,extraTokens:null};
 await read(account,'A',true);assert.equal(account.quota342.value,33);const old=account.quota342;
 time+=10000;response={...response,at:time};await read(account,'A');assert.equal(account.quota342.at,old.at);assert.equal(writes,1);
 n++;console.log('PASS unchanged reads do not rewrite whole database');
 time+=10000;response={status:'ok',account:'B',slot:'A',at:time,kind:'usedPct',value:99,period:'week'};await read(account,'A',true);assert.equal(account.quota342.value,33);
 time+=10000;response={status:'unrecognized',account:'A',slot:'A'};await read(account,'A',true);assert.equal(account.quota342.at,old.at);assert.equal(view(account).state,'stale');assert.equal(peer.quota342,undefined);
 n++;console.log('PASS crossed response rejected, failures keep old timestamp and mark stale');
 time+=10000;response={status:'ok',account:'A',slot:'A',at:time,kind:'usedPct',value:7,period:'week'};saveError=true;await read(account,'A',true);assert.equal(account.quota342.value,33);assert.equal(view(account).state,'stale');saveError=false;
 n++;console.log('PASS failed persistence preserves old cache');
 time+=10000;context.call=()=>new Promise(r=>resolve=r);const pending=read(account,'A',true);context.docked='B';resolve({status:'ok',account:'A',slot:'A',at:time,kind:'usedPct',value:90,period:'week'});await pending;assert.equal(account.quota342.value,33);
 n++;console.log('PASS changed pane rejects late read');
 time+=10000;context.docked='B';context.call=async()=>({status:'ok',account:'A',slot:'refresh',at:time,kind:'remainingPct',value:44,period:'week'});
 await context.quota342Refresh(account);assert.equal(account.quota342.value,44);assert.equal(peer.quota342,undefined);n++;console.log('PASS dedicated result is bound to selected profile, not current pane');
 time+=31000;context.call=async()=>({status:'ok',account:'B',slot:'refresh',at:time,kind:'remainingPct',value:99,period:'week'});await context.quota342Refresh(account);assert.equal(account.quota342.value,44);n++;console.log('PASS dedicated wrong account result never writes');
 console.log('PASS '+n+' synthetic quota342 checks');
})().catch(e=>{console.error(e);process.exitCode=1});
