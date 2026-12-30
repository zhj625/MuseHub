'use strict';
// Fixed 3.3 contract harness. Usage:
//   node tests/lean33-contracts-node.js [baseline-src-or-project] [candidate-src-or-project]
// Only reads source files and fixed tests beside this harness. No native host,
// production data, real account, WebView, network, filesystem writes or sending.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {performance}=require('node:perf_hooks');
const plain=x=>JSON.parse(JSON.stringify(x)),same=(a,b,label)=>assert.deepEqual(plain(a),plain(b),label),tick=()=>new Promise(r=>setImmediate(r));
const A='A00000000001',B='B00000000002',C='C00000000003',DM_A='D00000000001',DM_B='D00000000002',DM_C='D00000000003',G='E00000000001',G2='E00000000002';
const SA='F00000000001',SB='F00000000002',SC='F00000000003',ORIGIN='A10000000001',RC='A10000000002';
const constants={A,B,C,DM_A,DM_B,DM_C,G,G2,SA,SB,SC,ORIGIN,RC};
function resolveSrc(value){
 const root=path.resolve(value||path.join(__dirname,'..','src'));
 return fs.existsSync(path.join(root,'Host.cs'))?root:path.join(root,'src');
}
function sourceModules(src){
 // Parse the actual release's inline JS load order; candidate may consolidate
 // source modules but must still expose the tested runtime contract.
 const host=fs.readFileSync(path.join(src,'Host.cs'),'utf8');
 const match=host.match(/foreach\s*\(\s*var\s+fn\s+in\s+new\s*\[\]\s*\{([^}]+)\}\s*\)/);
 assert.ok(match,'Cannot locate Host inline JS load list (harness compatibility gap)');
 const names=[...match[1].matchAll(/"([a-z0-9_-]+)"/gi)].map(x=>x[1]);
 assert.ok(names.includes('base')&&names.length>2,'invalid module manifest');
 return names;
}
function makeDom(){
 const all=new Map(),anon=[],state={modalHtml:'',focus:'',notices:[],errors:[]};
 function node(id=''){return {id,checked:false,disabled:false,value:'',dataset:{},open:false,hidden:false,onclick:null,onchange:null,
   textContent:'',focus(){state.focus=id},addEventListener(){},removeEventListener(){},classList:{add(){},remove(){},toggle(){},contains(){return false}},
   click(){return this.onclick?.({preventDefault(){}})},showModal(){this.open=true},close(){this.open=false}}}
 const pop=node('popup');
 Object.defineProperty(pop,'innerHTML',{get(){return state.modalHtml},set(html){
   state.modalHtml=html;pop.textContent=html.replace(/<[^>]*>/g,'');
   [...all.keys()].filter(k=>!['popup','notice','draft','chips','main'].includes(k)).forEach(k=>all.delete(k));anon.length=0;
   for(const m of html.matchAll(/<(button|input|textarea|select|div)\b([^>]*)>/gi)){
     const attrs=m[2],id=attrs.match(/\bid="([^"]+)"/)?.[1]||'',n=node(id);
     for(const x of attrs.matchAll(/\bdata-([a-z-]+)="([^"]*)"/g))n.dataset[x[1].replace(/-([a-z])/g,(_,s)=>s.toUpperCase())]=x[2];
     n.checked=/\bchecked\b/.test(attrs);n.disabled=/\bdisabled\b/.test(attrs);
     if(id)all.set(id,n);if(Object.keys(n.dataset).length)anon.push(n)
   }
 }});
 all.set('popup',pop);for(const x of ['notice','draft','chips','main'])all.set(x,node(x));
 const doc={querySelector(s){if(s.startsWith('#'))return all.get(s.slice(1))||null;return doc.querySelectorAll(s)[0]||null},
  querySelectorAll(s){const m=s.match(/^\[data-([a-z-]+)(?:="([^"]*)")?\](:checked)?$/);if(!m)return [];
   const key=m[1].replace(/-([a-z])/g,(_,x)=>x.toUpperCase());return anon.filter(n=>Object.hasOwn(n.dataset,key)&&(m[2]===undefined||n.dataset[key]===m[2])&&(!m[3]||n.checked))},
  hidden:false,hasFocus:()=>true,body:{classList:{add(){},remove(){},toggle(){}}},addEventListener(){}};
 return {doc,all,anon,state,pop,get:id=>all.get(id),select:s=>doc.querySelectorAll(s)};
}
function fixture(src){
 const dom=makeDom(),trace=[],profiles=new Map([[A,'fixture-localstorage-and-cookie-A'],[B,'fixture-localstorage-and-cookie-B'],[C,'fixture-localstorage-and-cookie-C']]);
 const tabs=new Map(),directViews=new Map(),readbacks=new Map(),state={saved:'',failSave:false,unknownSend:false,clock:1700000000000,uid:0};
 let listener;
 const webview={addEventListener(name,fn){if(name==='message')listener=fn},postMessage(m){
   const args={...m};delete args.req;delete args.op;
   trace.push({op:m.op,args:plain(args)});
   let answer=true,error;
   try{
     switch(m.op){
      case 'save': if(state.failSave){state.failSave=false;throw Error('synthetic write failure')}state.saved=m.json;break;
      case 'load': answer=state.saved;break;
      case 'open': assert.ok(profiles.has(m.profile),'unknown synthetic profile');tabs.set(m.id,m.profile);break;
      case 'release': tabs.delete(m.id);break; // intentionally preserves profile storage
      case 'directRelease': directViews.delete(m.id);break; // direct official controller only; never remove login profile or relay tab
      case 'hide':case 'busy':case 'alert':case 'copy':break;
      case 'checkReply': answer=readbacks.get(m.code)||{};break;
      case 'page':
        assert.ok(['check','fill','send','read','ack','fileReady'].includes(m.action),'unexpected page operation');
        if(m.action==='send'){
          const stored=JSON.parse(state.saved),origin=stored.chats.flatMap(c=>c.msgs).find(p=>Object.values(p.receipts||{}).some(q=>q.code===m.code&&q.outcome==='unknown'));
          assert.ok(origin,'send must have persisted unknown intent');
          if(state.unknownSend)throw Error('synthetic send outcome unknown');
        }
        answer=m.action==='read'?{text:'fixture reply '+m.id}:m.action==='ack'?{cleared:true}:{ok:true};break;
      default:throw Error('DISALLOWED SYNTHETIC BRIDGE OP '+m.op);
     }
   }catch(e){error=e.message}
   queueMicrotask(()=>listener({data:error?{req:m.req,error}:{req:m.req,answer}}))
 }};
 const fakeCrypto={getRandomValues(buf){let v=BigInt(++state.uid);for(let i=buf.length-1;i>=0;i--){buf[i]=Number(v&255n);v>>=8n}return buf},subtle:crypto.webcrypto.subtle};
 class FixedDate extends Date{static now(){return ++state.clock}}
 const context=vm.createContext({assert:(ok,msg)=>assert.ok(ok,msg),console,performance,structuredClone,TextEncoder,TextDecoder,crypto:fakeCrypto,Date:FixedDate,document:dom.doc,window:{chrome:{webview},addEventListener(){}},innerWidth:1280,
   ...constants,confirm:()=>false,
   setTimeout(fn,ms){if(ms>1000)return {synthetic:true};return setTimeout(fn,0)},clearTimeout(h){if(!h?.synthetic)clearTimeout(h)},
   setInterval(){return {synthetic:true}},clearInterval(){}});
 for(const name of sourceModules(src))vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),context,{filename:name+'.js'});
 const run=code=>vm.runInContext(code,context);
 // Only paint/layout functions are replaced, not deletion, account lifetime,
 // quote/forward, routing, retry, transport, scheduler, state, save, or recovery.
 run("mode='fixture';navigate=(to)=>{screen=to};draw=()=>{};update=()=>{};runPanel=()=>{};refresh=()=>{};chips=()=>{};");
 function init({groupMembers=[A,B,C]}={}){
   context.groupMembers=groupMembers;
   run("db=migrate({v:2,accounts:[{id:A,name:'Alice',role:'策划者',brief:'产品',group:'fixture',color:0},{id:B,name:'Bob',role:'研究员',brief:'研究数字',group:'fixture',color:1},{id:C,name:'Cara',role:'执行者',brief:'执行',group:'fixture',color:2}],chats:[{...thread(false,[A]),id:DM_A},{...thread(false,[B]),id:DM_B},{...thread(false,[C]),id:DM_C},{...thread(true,groupMembers,'fixture group'),id:G},{...thread(true,[B,C],'other group'),id:G2}],prefs:{enter:true,autoOpen:false,autoLink:false}});activeId=G;screen='inbox';");
   run("for(const c of db.chats){if(c.id===G)c.slots={[A]:SA,[B]:SB,[C]:SC};for(const id of c.ids){const k=slot(c,id);slots.set(k,{chat:c.id,account:id,status:'已接入',used:Date.now()});linked.add(k);opens.add(k)}}");
   for(const [k,s] of run('Array.from(slots.entries())'))tabs.set(k,s.account);
   trace.length=0;
 }
 async function idle(){
   for(let i=0;i<3000;i++){if(run('!jobs.size&&!dispatch31Busy()')){await tick();return}await new Promise(r=>setTimeout(r,1))}
   throw Error('synthetic pipeline did not drain')
 }
 return {context,run,init,idle,trace,profiles,tabs,directViews,readbacks,state,dom,click:id=>dom.get(id)?.click(),sendTrace:()=>trace.filter(x=>x.op==='page'&&x.args.action==='send'),openTrace:()=>trace.filter(x=>x.op==='open'),releaseTrace:()=>trace.filter(x=>x.op==='release'),readTrace:()=>trace.filter(x=>x.op==='checkReply')};
}
async function accountContract(src){
 const f=fixture(src);f.init({groupMembers:[A,B]});const r=f.run;
 r("globalThis.dm=direct(A); dm.draft='original private draft';message(dm,'me','private history');globalThis.group=byId(G);group.draft='old group draft';message(group,'me','group history');globalThis.other=byId(G2); db.last=dm.id;activeId=dm.id;");
 const originalPrivate=plain(r('dm.msgs')),before=plain(r('db')),profile=f.profiles.get(A);
 r('deleteAccount(find(A))');assert.match(f.dom.state.modalHtml,/保留.*登录|登录.*保留/);assert.equal(f.dom.state.focus,'dismiss');
 await f.click('dismiss');same(r('db'),before,'cancel account deletion unchanged');
 r('deleteAccount(find(A))');await f.click('confirmRemove');assert.equal(r('!!find(A)'),false);assert.equal(r('!!direct(A)'),false);
 assert.equal(r('db.removed[0].account.id'),A);assert.equal(r('db.removed[0].dm.id'),DM_A);same(r('db.removed[0].dm.msgs'),originalPrivate);
 same(r('byId(G).ids'),[B]);assert.equal(r('lockedGroup(byId(G))'),true);assert.equal(r('byId(G).epoch'),1);
 assert.ok(r("byId(G).msgs.some(p=>p.text==='group history')"));assert.equal(r('byId(G2)===other'),true);
 assert.equal(f.profiles.get(A),profile);assert.equal(f.tabs.has(A),false);
 const released=f.releaseTrace().map(x=>x.args.id).sort();same(released,[A,SA,SB].sort());
 r('removedAccounts()');await f.click('restore'+A);
 assert.equal(r('find(A).id'),A);assert.equal(r('direct(A).id'),DM_A);same(r('direct(A).msgs'),originalPrivate);
 assert.equal(r('direct(A).draft'),'original private draft');same(r('byId(G).ids'),[B]);assert.equal(r('db.removed.length'),0);
 await r('openMember(direct(A),A)');same(f.openTrace().map(x=>({id:x.args.id,profile:x.args.profile})),[{id:A,profile:A}]);
 assert.equal(f.tabs.get(A),A);assert.equal(f.profiles.get(A),profile);
 // A full disk/profile cookie test belongs to the native isolated GUI fixture;
 // this proves JS identity and bridge contract, not native DPAPI/real cookies.
 assert.equal(f.sendTrace().length,0);
 return {released,restored:{id:r('find(A).id'),dm:r('direct(A).id'),draft:r('direct(A).draft'),group:plain(r('byId(G).ids')),epoch:r('byId(G).epoch')},openProfile:f.openTrace()[0].args.profile,profileSimulationRetained:true,sends:0};
}
async function deletePostContract(src){
 const f=fixture(src);f.init();const r=f.run;
 r("globalThis.source=direct(A);globalThis.target=direct(B);activeId=source.id;screen='inbox';globalThis.post=message(source,'me','original local text');quoteMessage(source,post);globalThis.quoted=message(source,'me','local quoted post',{quote:source.quote});linked.delete(B);");
 await tick();r('forwardDialog(source,post)');
 const dest=f.dom.select('[data-to]').find(x=>x.dataset.to===DM_B);assert.ok(dest);dest.checked=true;f.dom.get('forwardNote').value='local note';
 await f.click('forwardSend');assert.equal(r('target.msgs.length'),1);assert.equal(r('target.msgs[0].pending'),true);
 const forward=plain(r('target.msgs[0]')),quoted=plain(r('quoted')),before=plain(r('source.msgs'));
 r('deletePost(source,post)');await f.click('dismiss');same(r('source.msgs'),before,'cancel single deletion unchanged');
 f.state.failSave=true;r('deletePost(source,post)');await f.click('yesDrop');same(r('source.msgs'),before,'failed save rolls back single deletion');
 r('deletePost(source,post)');assert.match(f.dom.state.modalHtml,/不撤回官网消息/);await f.click('yesDrop');
 assert.equal(r('source.msgs.includes(post)'),false);same(r('source.msgs[0]'),quoted);same(r('target.msgs[0]'),forward);
 assert.match(r('source.msgs[0].quote'),/original local text/);assert.match(r('target.msgs[0].text'),/local note[\s\S]*\[转发\] original local text/);
 same(f.trace.filter(x=>!['save'].includes(x.op)),[],'single post operations must not send/retract/open/release');
 const persisted=JSON.parse(f.state.saved);assert.equal(persisted.chats.find(c=>c.id===DM_A).msgs.length,1);assert.equal(persisted.chats.find(c=>c.id===DM_B).msgs.length,1);
 return {sourceRemaining:r('source.msgs.length'),quote:r('source.msgs[0].quote'),forward:r('target.msgs[0].text'),forwardPending:r('target.msgs[0].pending'),networkOrRetraction:0,saveFailureRollback:true};
}
function setupRetry(f){
 f.init();f.run("globalThis.c=byId(G);c.kind='only';c.draft='fresh draft must remain';globalThis.p=message(c,'me','prior group question',{id:ORIGIN,targets:[A,B,C],status:'1 条回复 · 部分成员未回复',partial:true,delivery:{[A]:'已回复',[B]:'未发送',[C]:'送达未知 · 待核对'},receipts:{[C]:{code:RC,slot:SC,at:10,outcome:'unknown'}}});message(c,A,'existing answer',{batch:p.id});");
}
function checkboxes(f){return f.dom.select('[data-retry-id]').map(x=>[x.dataset.retryId,x.checked])}
async function retryContract(src){
 const f=fixture(src);setupRetry(f);const r=f.run;
 same(r('absentReplies(c,p)'),[B,C]);assert.equal(r('retryHazard(c,p,C)'),true);assert.equal(r('retryHazard(c,p,B)'),false);
 r('retryMissing(c,p)');same(checkboxes(f),[[B,true],[C,false]],'unknown may not be pre-checked');
 await f.click('dismiss');assert.equal(f.sendTrace().length,0);
 r('retryMissing(c,p)');f.dom.select('[data-retry-id]').find(x=>x.dataset.retryId===B).checked=false;f.dom.select('[data-retry-id]').find(x=>x.dataset.retryId===C).checked=true;
 await f.click('confirmRetry');assert.equal(f.sendTrace().length,0);assert.match(f.dom.get('err').textContent,/核对/);
 // Select only known-not-sent B and let the real send pipeline (fake local
 // bridge) run. C is neither checked for read-back nor sent.
 r('retryMissing(c,p)');await f.click('confirmRetry');await f.idle();
 same(f.sendTrace().map(x=>x.args.id),[SB]);assert.equal(f.readTrace().length,0);
 same(r('p.targets'),[A,B,C]);same(r('absentReplies(c,p)'),[C]);assert.equal(r('c.draft'),'fresh draft must remain');assert.equal(r("c.msgs.filter(x=>x.id===p.id).length"),1);
 // Explicit unsafe acknowledgement followed by original reply recovery is
 // read-only: a matching existing reply means no duplicate send.
 r('retryMissing(c,p)');same(checkboxes(f),[[C,false]]);f.dom.select('[data-retry-id]')[0].checked=true;f.dom.get('retryUnknownAck').checked=true;
 f.readbacks.set(RC,{text:'verified old reply C'});await f.click('confirmRetry');await f.idle();
 same(f.sendTrace().map(x=>x.args.id),[SB]);same(f.readTrace().map(x=>({id:x.args.id,profile:x.args.profile,code:x.args.code})),[{id:SC,profile:C,code:RC}]);
 same(r('absentReplies(c,p)'),[]);assert.ok(r("c.msgs.some(x=>x.author===C&&x.turn===RC&&x.text==='verified old reply C')"));
 // Stale dialog must reject recipients who have replied between selection and click.
 const stale=fixture(src);setupRetry(stale);stale.run('retryMissing(c,p);message(c,B,"late answer",{batch:p.id})');await stale.click('confirmRetry');assert.equal(stale.sendTrace().length,0);
 // Unknown without a recovered reply can dispatch only after explicit
 // selection and warning acknowledgement; no implicit send is permitted.
 const deliberate=fixture(src);setupRetry(deliberate);deliberate.run('retryMissing(c,p)');
 deliberate.dom.select('[data-retry-id]').find(x=>x.dataset.retryId===B).checked=false;deliberate.dom.select('[data-retry-id]').find(x=>x.dataset.retryId===C).checked=true;
 deliberate.dom.get('retryUnknownAck').checked=true;await deliberate.click('confirmRetry');await deliberate.idle();
 same(deliberate.sendTrace().map(x=>x.args.id),[SC]);same(deliberate.run('p.targets'),[A,B,C]);assert.equal(deliberate.run('p.receiptHistory[C][0].code'),RC);
 // Simulate the actual dispatch losing its acknowledgement after send intent
 // was written. It waits for review, does not silently send again, and the
 // persisted interrupted state must not be replayed on migration.
 const uncertain=fixture(src);setupRetry(uncertain);uncertain.state.unknownSend=true;
 uncertain.run('retryMissing(c,p)');await uncertain.click('confirmRetry');
 for(let i=0;i<3000&&!uncertain.run('jobs.get(c.id)?.waiting&&!jobs.get(c.id).busy');i++)await new Promise(ok=>setTimeout(ok,1));
 assert.equal(uncertain.run('!!jobs.get(c.id)?.waiting'),true,'unknown send waits for user review');
 assert.equal(uncertain.run('retryHazard(c,p,B)'),true);same(uncertain.sendTrace().map(x=>x.args.id),[SB]);
 for(let i=0;i<10;i++)await tick();same(uncertain.sendTrace().map(x=>x.args.id),[SB]);
 await uncertain.run("endRun(c,'已停止')");
 uncertain.run('globalThis.restarted=migrate(JSON.parse('+JSON.stringify(uncertain.state.saved)+'));');
 assert.equal(uncertain.run('jobs.size'),0);assert.equal(uncertain.run("deliveryUnknown(restarted.chats.find(x=>x.id===G).msgs.find(x=>x.id===ORIGIN),B)"),true);
 same(uncertain.sendTrace().map(x=>x.args.id),[SB]);
 return {initialChecked:[[B,true],[C,false]],selected:f.sendTrace().map(x=>x.args.id),recoveredRead:f.readTrace().map(x=>[x.args.id,x.args.profile,x.args.code]),targets:plain(r('p.targets')),draft:r('c.draft'),explicitUnknownAfterAck:deliberate.sendTrace().map(x=>x.args.id),staleDialogSends:0,unknownSendCount:uncertain.sendTrace().length,noAutoReplay:true};
}
async function modeContract(src){
 const f=fixture(src);f.init();const r=f.run;
 r("globalThis.c=byId(G);c.host=B;c.rounds=2;c.autoSummary=true;");
 const expectations={command:[B,A,C,B],parallel:[A,B,C],review:[A,B,C,A],smart:[B,A],all:[A,B,C],free:[A,B,C,A,B,C],only:[],round:[A,B,C,A,B,C,B],lead:[B,A,B,C,B,A,B,C,B],debate:[A,B,C,A,B,C,B],vote:[A,B,C]};
 const plans={};
 for(const mode of Object.keys(expectations)){
  f.context.kind=mode;const result=plain(r("c.kind=kind;route(c,'研究数字',{})"));same(result,expectations[mode],'mode '+mode);plans[mode]=result;
 }
 same(r("c.kind='only';route(c,'@Bob 你好',{})"),[B]);same(r("route(c,'@Missing 你好',{})"),[]);
 same(r("c.kind='smart';route(c,'hello',{})"),[A]);assert.equal(f.sendTrace().length,0);
 return {modeCount:r('Object.keys(kinds).length'),plans,mention:[B],unknownMention:[]};
}
async function modelCompatibility(src){
 const f=fixture(src);
 // The audit's fixed test copies run against the target's actual modules, not
 // the target's potentially revised test assertions. They are pure models.
 for(const name of ['recovery31Compat','product32Compat','product33Compat'])vm.runInContext(fs.readFileSync(path.join(__dirname,name+'.js'),'utf8'),f.context,{filename:name+'.js'});
 await f.run('recovery31CompatChecks()');await f.run('product33CompatChecks()');
 same(f.trace.filter(x=>!['busy'].includes(x.op)),[],'model checks may not perform host effects');
 return {recovery31:true,product32:true,product33:true,scope:true,portableTemplate:true,localQueue16and32:true,historyFallback:true};
}
async function runContracts(src){
 const modules=sourceModules(src),report={account:await accountContract(src),singleDelete:await deletePostContract(src),selectiveRetry:await retryContract(src),routing:await modeContract(src),compatibility:await modelCompatibility(src)};
 const serialized=JSON.stringify(report);
 console.log('PASS '+src+' ('+modules.length+' actual JS modules)');console.log('SEMANTICS '+serialized);
 console.log('SEMANTICS_SHA256 '+crypto.createHash('sha256').update(serialized).digest('hex'));
 return report
}
(async()=>{
 const baseline=resolveSrc(process.argv[2]),candidate=process.argv[3]?resolveSrc(process.argv[3]):null;
 const expected=await runContracts(baseline);
 if(candidate){const actual=await runContracts(candidate);same(actual,expected,'baseline/candidate semantic contract');console.log('PASS baseline/candidate contract output equivalence')}
 else console.log('PASS baseline contracts; provide candidate source path for paired comparison');
})().catch(e=>{console.error(e);process.exitCode=1});