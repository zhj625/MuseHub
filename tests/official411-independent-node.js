'use strict';
// Independent synthetic test of actual production official quota queue/markup.
// No network, real browser, credential/profile file or user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A='AAAAAAAAAAAA',B='BBBBBBBBBBBB',C='CCCCCCCCCCCC',P='DDDDDDDDDDDD';
let clock=Date.UTC(2026,11,30,14),timers=0,trace=[],writes=0,rejectWrite=false,answer=null,resolvePending=null,activeReads=0,maxReads=0;
class TestDate extends Date{static now(){return clock}}
const db={accounts:[]},jobs=new Map(),slots=new Map(),preparing=new Map();
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const env=vm.createContext({Date:TestDate,console,db,jobs,slots,preparing,batch:false,closingPages:false,docked:'',mode:'--official411',screen:'official',
 document:{querySelectorAll:()=>[],addEventListener:()=>{},hidden:false},$:()=>null,esc,
 find:id=>db.accounts.find(x=>x.id===id),privateSessionBusy:()=>false,dispatch31Holding:()=>false,notice:()=>{},
 setTimeout:()=>++timers,clearTimeout:()=>{},write:async()=>{writes++;if(rejectWrite)throw Error('synthetic save failure')},
 call:async(op,args={})=>{
  trace.push({op,args:JSON.parse(JSON.stringify(args))});
  if(op==='quota343Commit')return true;
  assert.equal(op,'directQuotaRead','only sanitized direct read and local commit RPC permitted');
  activeReads++;maxReads=Math.max(maxReads,activeReads);
  try{
   if(answer==='defer')return await new Promise(ok=>{resolvePending=ok});
   return typeof answer==='function'?answer(args):answer;
  }finally{activeReads--}
 }});
const run=s=>vm.runInContext(s,env);
for(const f of ['accounts.js','official410.js'])run(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'));
const acc=id=>({id,name:'Synthetic '+id}),rec=(id,more={})=>({source:'official-subscription',account:id,kind:'usedPct',value:28,period:'week',at:clock,resetAt:clock+60000,extraTokens:null,extraUsedPct:40,extraTokenText:'剩余 15 亿个词元',extraNoExpiry:true,...more});
const result=(id,more={})=>({...rec(id),status:'ok',slot:'refresh',attempted:true,ordinal:42,...more});
const status=a=>env.official411State(a)?.status;
const reads=()=>trace.filter(x=>x.op==='directQuotaRead');
const commits=()=>trace.filter(x=>x.op==='quota343Commit');
const markup=a=>env.official411Compact(a);
const field=(markup,name)=>(markup.match(new RegExp('data-official-quota-part="'+name+'"[^>]*>([^<]*)<'))||[])[1]||'';
async function pump(){run('official411Timer=0');return env.official411Pump()}
function setup(xs,selected=A){
 db.accounts=xs;trace=[];writes=0;rejectWrite=false;answer=null;resolvePending=null;activeReads=0;maxReads=0;
 env.screen='official';env.batch=false;env.closingPages=false;env.docked='';env.document.hidden=false;jobs.clear();slots.clear();preparing.clear();
 run("official411Queue.clear();official411Seen.clear();official411Status.clear();official411LoginRetry.clear();official411Budgeted.clear();official411Attempted.clear();official411Deferred.clear();official412Due.clear();official412Permit.clear();official412DueTimer=0;official412DueAt=Infinity;official412ReadyEpoch=0;official412QueueTimerAt=Infinity;quota343Seen.clear();official411Timer=0;official411Running=false;official411AutoStarted=0;quota342RefreshLast.clear();quota342Failures.clear();quota342Pending=false;quota342QueueRunning=false;quota343Running=false;quota343Queued.clear();official410Account="+JSON.stringify(selected));
}
function assertNoCache(a,label){assert.equal(a.quota347,undefined,label+' cannot create cache');assert.notEqual(status(a),'ok',label+' cannot claim success');}
(async()=>{
 let a=acc(A),b=acc(B),c=acc(C),provider={...acc(P),provider:true};setup([a,b,c,provider]);
 let html=markup(a);assert.match(html,/额度未知/);assert.doesNotMatch(html,/接入|100%|0%/);
 a.quota347=rec(A);html=markup(a);
 assert.equal(field(html,'weekly'),'周剩余 72%');assert.match(field(html,'extra'),/15 亿个词元/);assert.match(field(html,'reset'),/周重置/);assert.doesNotMatch(html,/接入/);
 let oldClock=clock;clock+=60001;html=markup(a);
 assert.match(field(html,'weekly'),/上次周剩余 72%/);assert.match(field(html,'status'),/已过期.*待更新/);assert.doesNotMatch(field(html,'weekly'),/100%/);
 assert.match(field(html,'extra'),/15 亿个词元/,'weekly reset does not erase independently fresh extra');
 clock=oldClock+16*60000;html=markup(a);assert.match(field(html,'extra'),/上次额外.*15 亿/);assert.match(field(html,'status'),/已过期.*待更新/);clock=oldClock;
 a.quota347={...rec(B)};assert.match(markup(a),/额度未知/,'wrong account cache rejected');
 a.quota347=rec(A,{value:101});assert.match(markup(a),/额度未知/,'malformed cache rejected');
 a.quota347=undefined;a.quota341={source:'manual',kind:'remainingPct',period:'week',value:25,at:clock,resetAt:null};
 assert.match(markup(a),/手记/);delete a.quota341;
 // Automatic queue all non-provider accounts once, skip fresh verified cache.
 a=acc(A);b=acc(B);c=acc(C);b.quota347=rec(B,{resetAt:clock+999999});setup([a,b,c,provider]);
 env.official411QueueAll();env.official411QueueAll();assert.equal(run('official411Queue.size'),2);
 answer='defer';const pending=pump();assert.equal(reads().length,1);assert.equal(reads()[0].args.id,A);await pump();assert.equal(reads().length,1);assert.equal(maxReads,1);
 resolvePending(result(A,{agreement:'PRIVATE_UNEXPECTED_FIELD',rawReference:'NEVER_SAVE'}));await pending;
 assert.equal(status(a),'ok');assert.equal(run('quota343Seen.has("'+A+'")'),true,'legacy auto reader receives consumed account fence');assert.equal(a.quota347.value,28);assert.equal(a.quota347.account,A);assert.equal(a.quota347.agreement,undefined);assert.equal(a.quota347.rawReference,undefined);assert.equal(c.quota347,undefined);assert.equal(commits()[0].args.status,'committed');
 answer=args=>result(args.id,{value:41});await pump();assert.deepEqual(reads().map(x=>x.args.id),[A,C]);assert.equal(c.quota347.value,41);assert.equal(maxReads,1);assert.equal(b.quota347.value,28);
 env.official411QueueAll();assert.equal(run('official411Queue.size'),0);
 // Receipt identity and value validation, no trust in arbitrary ok status/source.
 for(const [label,reply] of [
  ['wrong account',result(B)],['wrong slot',result(A,{slot:'foreign'})],
  ['wrong source',result(A,{source:'official-page'})],['false attempted',result(A,{attempted:false})],
  ['malformed percentage',result(A,{value:101})],['future time',result(A,{at:clock+60000})],
  ['stale receipt',result(A,{at:clock-120000})],['unrecognized schema',result(A,{kind:'bogus'})]
 ]){
  a=acc(A);setup([a]);env.official411Enqueue(a);answer=reply;await pump();assertNoCache(a,label);
  assert(!commits().some(x=>x.args.status==='committed'),label+' cannot verify rejected native ordinal');
  assert.equal(run('official411Queue.size'),0,label+' cannot replay uncertain read');
 }
 // Selected account or route changes during response; no wrong cache or ordinal ack.
 for(const [label,change] of [
  ['account switch',()=>run("official410Account='"+B+"'")],
  ['group navigation',()=>{env.screen='groups'}],
  ['group active',()=>{jobs.set('group-active',{})}],
  ['removed account',()=>{db.accounts=[b]}],
  ['same-id restored/replaced account',()=>{db.accounts=[acc(A),b]}]
 ]){
  a=acc(A);b=acc(B);setup([a,b]);env.official411Enqueue(a);answer='defer';const p=pump();assert(resolvePending);
  change();resolvePending(result(A));await p;
  assert.equal(a.quota347,undefined,label+' old account unchanged');assert.equal(db.accounts.find(x=>x.id===A)?.quota347,undefined,label+' replacement unchanged');
  assert(!commits().some(x=>x.args.status==='committed'),label+' no ack for stale response');
  if(label==='same-id restored/replaced account'){env.official411QueueAll();assert(!run('official411Queue.has("'+A+'")'),'uncertain attempt is not automatically replayed for same restored id');}
 }
 // Current group or pending binding prevents queue request at all.
 for(const prepare of [()=>jobs.set('running-group',{}),()=>slots.set('bound',{binding:true}),()=>preparing.set('group-pending',{}),()=>{env.docked='relay-slot'},()=>{env.document.hidden=true}]){
  a=acc(A);setup([a]);env.official411Enqueue(a);prepare();await pump();assert.equal(reads().length,0);assert.equal(run('official411Queue.size'),1);
 }
 // Authentication failures (including no-POST), throttles and uncertainty never auto replay.
 a=acc(A);setup([a]);env.official411Enqueue(a);answer={status:'auth',account:A,slot:'refresh',attempted:false};await pump();assert.equal(status(a),'auth');env.official411QueueAll();assert.equal(run('official411Queue.size'),0);
 env.official411Ready(A);assert.equal(run('official411Queue.size'),0);await pump();env.official411Ready(A);assert.equal(run('official411Queue.size'),0);assert.equal(reads().length,1,'authentication refusal never automatically retries');
 for(const reply of [{status:'auth',attempted:true},{status:'throttled',attempted:false},{status:'timeout',attempted:true}]){
  a=acc(A);setup([a]);env.official411Enqueue(a);answer={...reply,account:A,slot:'refresh'};await pump();env.official411Ready(A);env.official411QueueAll();assert.equal(run('official411Queue.size'),0);assert.equal(reads().length,1);
 }
 // Bounded busy refusal and no automatic retry when native outcome uncertain.
 a=acc(A);setup([a]);env.official411Enqueue(a);answer={status:'busy',reason:'busy',account:A,slot:'refresh',attempted:false,retryAllowed:true};
 await pump();assert.equal(run('official411Queue.size'),0);assert.equal(run('official411Deferred.size'),1);await pump();assert.equal(reads().length,1,'busy deferred does not poll');
 for(let i=0;i<2;i++){env.official411ResumeDeferred(B);clock+=1251;await pump();assert.equal(reads().length,i+2,'valid focus event can resume all definitely-unspent deferrals');assert.equal(run('official411Queue.size'),0,'busy refusal remains event-gated, not blind poll')}
 a=acc(A);setup([a]);env.official411Enqueue(a);answer=null;await pump();assert.equal(run('official411Queue.size'),0);assert.equal(reads().length,1);
 // Cooldown and write failure keep the old real cache and no synthetic refill.
 a=acc(A);setup([a]);env.official411Enqueue(a);answer=result(A);await pump();let snapshot=JSON.stringify(a.quota347);env.official411Enqueue(a,true);await pump();assert.equal(reads().length,1);clock+=30001;answer=result(A,{value:32});rejectWrite=true;await pump();assert.equal(reads().length,2);assert.equal(JSON.stringify(a.quota347),snapshot);assert.equal(status(a),'save-failed');assert.equal(commits().at(-1).args.status,'save-failed');
 // A valid but older receipt never overwrites or commits a fresher cache.
 a=acc(A);a.quota347=rec(A,{value:33});setup([a]);env.official411Enqueue(a,true);answer=result(A,{at:clock-5000,value:2});snapshot=JSON.stringify(a.quota347);await pump();assert.equal(JSON.stringify(a.quota347),snapshot);assert(!commits().some(x=>x.args.status==='committed'));
 console.log('PASS independent official411 quota queue+markup: real source only, weekly/extra/reset/expiry, unknown/manual provenance, all eligible serial and priority/fresh skip, no wrong account/slot/source/stale/invalid receipt, delete/restore/switch/group guards, bounded auth and busy, cooldown, write rollback, no external requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
