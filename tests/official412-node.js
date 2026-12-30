'use strict';
// Independent deterministic-clock QA of production historical markup and renewal/recovery queue.
// No browser, real account data, credential files or network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='AAAAAAAAAAAA',B='BBBBBBBBBBBB',C='CCCCCCCCCCCC';let clock=Date.UTC(2026,11,30,16),timerId=0,trace=[],answer=null,commitOK=true,writeOK=true,ordinal=1,active=0,peak=0;
const timers=new Map(),db={accounts:[]},jobs=new Map(),slots=new Map(),preparing=new Map();
class FakeDate extends Date{static now(){return clock}}
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const env=vm.createContext({console,Date:FakeDate,db,jobs,slots,preparing,batch:false,closingPages:false,docked:'',mode:'--official412',screen:'official',
 document:{querySelectorAll:()=>[],addEventListener:()=>{},hidden:false},$:()=>null,esc,find:id=>db.accounts.find(a=>a.id===id),privateSessionBusy:()=>false,dispatch31Holding:()=>false,notice:()=>{},
 setTimeout:(fn,delay=0)=>{let id=++timerId;timers.set(id,{fn,at:clock+Math.max(0,Number(delay)||0)});return id},clearTimeout:id=>timers.delete(id),
 write:async()=>{if(!writeOK)throw Error('synthetic save failure')},
 call:async(op,args)=>{
  trace.push({op,args:JSON.parse(JSON.stringify(args||{})),at:clock});
  if(op==='quota343Commit')return commitOK;
  assert.equal(op,'directQuotaRead','only established read-only quota and local commit on automatic production path');
  active++;peak=Math.max(peak,active);
  try{return typeof answer==='function'?await answer(args):answer}finally{active--}
 }});
const run=x=>vm.runInContext(x,env);
for(const f of ['accounts.js','official410.js'])run(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'));
const account=id=>({id,name:'Synthetic '+id});
const rec=(id,more={})=>({source:'official-subscription',account:id,kind:'usedPct',value:28,period:'week',at:clock,resetAt:clock+7200000,extraTokens:null,extraUsedPct:40,extraTokenText:'剩余 15 亿个词元',extraNoExpiry:true,...more});
const success=(id,more={})=>({...rec(id),status:'ok',slot:'refresh',attempted:true,ordinal:ordinal++,...more});
const failure=(id,status,reason,attempted,retryAllowed=false)=>({account:id,slot:'refresh',status,reason,attempted,retryAllowed});
const readTrace=()=>trace.filter(x=>x.op==='directQuotaRead');
const state=a=>env.official411State(a)?.status;
const field=(h,n)=>(h.match(new RegExp('data-official-quota-part="'+n+'"[^>]*>([^<]*)<'))||[])[1]||'';
function setup(accounts,selected=A){
 db.accounts=accounts;trace=[];answer=null;commitOK=true;writeOK=true;active=peak=0;timers.clear();clock+=1000;
 env.screen='official';env.batch=false;env.closingPages=false;env.docked='';env.document.hidden=false;jobs.clear();slots.clear();preparing.clear();
 run("for(const m of [official411Queue,official411Seen,official411Status,official411LoginRetry,official411Budgeted,official411Attempted,official411Deferred,quota343Seen,quota342RefreshLast,quota342Failures,quota343Queued])m.clear();official412Due.clear();official412Permit.clear();official412DueTimer=0;official412DueAt=Infinity;official412ReadyEpoch=0;official412QueueTimerAt=Infinity;official411Timer=0;official411Running=false;official411AutoStarted=0;quota342Pending=false;quota342QueueRunning=false;quota343Running=false;quota341Timer=0;quota341Next=Infinity;official410Account="+JSON.stringify(selected));
}
async function pump(){run('if(official411Timer){clearTimeout(official411Timer);official411Timer=0}');await env.official411Pump()}
async function advance(ms){
 const target=clock+ms;let count=0;
 while(true){
  const due=[...timers.entries()].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];
  if(!due)break;
  if(++count>80)throw Error('timer loop: blind polling');
  clock=Math.max(clock,due[1].at);timers.delete(due[0]);due[1].fn();await new Promise(ok=>setImmediate(ok));
 }
 clock=target;await new Promise(ok=>setImmediate(ok));
}
(async()=>{
 // Stale verified values are historical, including independent extra freshness,
 // exact source/time, no inferred refill and no leakage into legacy/group live model.
 let a=account(A),b=account(B),c=account(C);setup([a,b,c]);
 a.quota347=rec(A,{resetAt:clock+1000});let h=env.official411Compact(a);
 assert.equal(field(h,'weekly'),'周剩余 72%');assert.match(field(h,'extra'),/15 亿/);assert.match(field(h,'reset'),/周重置/);
 clock+=1001;h=env.official411Compact(a);assert.match(field(h,'weekly'),/上次周剩余 72%/);assert.match(field(h,'status'),/过期|待更新/);assert.match(field(h,'extra'),/^额外 .*15 亿/);
 assert.equal(env.quota3412ChatView(a).weekly.remainingPct,null,'legacy/group live model remains stale-blank');
 clock+=16*60000;h=env.official411Compact(a);assert.match(field(h,'extra'),/上次额外.*15 亿/);assert.match(field(h,'status'),/已过期/);assert.match(env.official411Detail(a),/上次快照.*不代表当前额度/);
 assert.equal(env.quota3412ChatView(a).extra.tokenText,null,'legacy/group extra live model remains stale-blank');
 assert.doesNotMatch(h,/接入/);assert.doesNotMatch(field(h,'weekly'),/100%/);assert.match(env.official411Compact(b),/额度未知/);assert.doesNotMatch(env.official411Compact(b),/0%|100%/);
 a.quota347=rec(B);assert.match(env.official411Compact(a),/额度未知/,'wrong owner rejected even for history');
 a.quota347=rec(A,{value:101});assert.match(env.official411Compact(a),/额度未知/,'malformed history not shown');
 a.quota347=rec(A,{at:clock-16*60000,resetAt:null,resetDateLabel:'1月4日'});h=env.official411Compact(a);assert.match(field(h,'weekly'),/上次周剩余 72%/);assert(!field(h,'reset'),'stale date-only reset not presented as upcoming or guessed timestamp');
 // A previously saved startup snapshot is due normally, not a process renewal.
 a=account(A);setup([a]);a.quota347=rec(A,{at:clock-10*60000});env.official411QueueAll();await pump();assert.equal(readTrace().length,0,'fresh snapshot skipped at startup');
 answer=args=>success(args.id,{value:25});await advance(20*60000-1);assert.equal(readTrace().length,0,'no automatic query before 30min since last success');
 await advance(2);await advance(1500);assert.equal(readTrace().length,1,'scheduled initial read at due age');assert(!readTrace()[0].args.renew,'startup due has no native same-process renewal permit');assert.equal(a.quota347.value,25);
 // Exact native cache commit plus per-account successful timestamps: independent clocks, no duplicate.
 a=account(A);b=account(B);setup([a,b]);let start=clock;answer=args=>success(args.id,{value:args.id===A?32:42});env.official411QueueAll();await pump();
 assert.equal(readTrace().length,1);assert.equal(readTrace()[0].args.id,A);clock+=10000;await pump();assert.equal(readTrace().length,2);assert.equal(a.quota347.value,32);assert.equal(b.quota347.value,42);assert.equal(peak,1);
 await advance(start+30*60000-clock-1);assert.equal(readTrace().length,2,'no early renewal of either account');
 answer=args=>success(args.id,{value:args.id===A?33:43});await advance(2);await advance(1500);assert.equal(readTrace().length,3,'first account due separately');assert.equal(readTrace()[2].args.id,A);assert.equal(readTrace()[2].args.renew,true);assert.equal(a.quota347.value,33);assert.equal(b.quota347.value,42);
 await advance(start+30*60000+10000-clock+2);await advance(1500);assert.equal(readTrace().length,4,'second account independent due');assert.equal(readTrace()[3].args.id,B);assert.equal(readTrace()[3].args.renew,true);assert.equal(b.quota347.value,43);assert.equal(peak,1);
 assert(run('quota343Seen.has("'+A+'")&&quota343Seen.has("'+B+'")'),'legacy auto account fences retained after direct renewal');
 // Valid receipt that cannot be committed never grants periodic auto repeat.
 a=account(A);setup([a]);commitOK=false;answer=args=>success(args.id);env.official411QueueAll();await pump();assert.equal(readTrace().length,1);assert.equal(a.quota347.value,28,'local save remains truthful');
 await advance(31*60000);await advance(1500);env.official411QueueAll();await pump();assert.equal(readTrace().length,1,'native commit failure no renewal');
 a=account(A);setup([a]);writeOK=false;answer=args=>success(args.id);env.official411QueueAll();await pump();assert.equal(a.quota347,undefined);await advance(31*60000);await advance(1500);env.official411QueueAll();await pump();assert.equal(readTrace().length,1,'write failure no renewal');
 // Explicit zero-POST resource change only one delayed stable full read.
 for(const succeed of [true,false]){
  a=account(A);setup([a]);answer=failure(A,'cancelled','resource-changed',false,true);env.official411QueueAll();await pump();assert.equal(readTrace().length,1);
  await advance(29000);assert.equal(readTrace().length,1,'no resource retry before native cooldown');
  if(succeed)answer=args=>success(args.id,{value:11});await advance(2000);await advance(1500);assert.equal(readTrace().length,2,'one and only bounded stable recheck');
  if(succeed)assert.equal(a.quota347?.value,11);else{assert.equal(a.quota347,undefined);env.official411Ready(A);env.official411ResumeDeferred(B);await advance(120000);env.official411QueueAll();await pump();assert.equal(readTrace().length,2,'second unstable resource proof terminal, no third attempt');}
 }
 // Real/unknown request, auth and throttling are never auto replayed, even readiness.
 for(const r of [failure(A,'cancelled','resource-changed',true),failure(A,'auth','login-visible',false),failure(A,'auth','auth',true),failure(A,'throttled','throttled',true),failure(A,'unrecognized','unrecognized-fields',true),null]){
  a=account(A);setup([a]);answer=r;env.official411QueueAll();await pump();env.official411Ready(A);env.official411ResumeDeferred(B);await advance(31*60000);await advance(1500);env.official411QueueAll();await pump();assert.equal(readTrace().length,1,'terminal actual/unknown/auth/429 not replayed');assert.equal(a.quota347,undefined);
 }
 // All explicitly unspent deferred account work resumes after valid focus event; no blind loop.
 a=account(A);b=account(B);c=account(C);setup([a,b,c]);answer=args=>failure(args.id,'busy','busy',false,true);env.official411QueueAll();await pump();await pump();await pump();
 assert.equal(readTrace().length,3);assert.equal(run('official411Deferred.size'),3);await advance(10000);assert.equal(readTrace().length,3,'no network poll while focus/other work');
 answer=args=>success(args.id,{value:args.id===A?51:args.id===B?52:53});env.official411ResumeDeferred(A);await advance(2000);await pump();await pump();await pump();
 assert.deepEqual(readTrace().slice(3).map(x=>x.args.id).sort(),[A,B,C].sort());assert.equal(peak,1);assert.equal(a.quota347.value,51);assert.equal(b.quota347.value,52);assert.equal(c.quota347.value,53);
 // A failed real renewal must not discard previous truth or ever schedule another cycle.
 a=account(A);setup([a]);answer=args=>success(args.id,{value:20});env.official411QueueAll();await pump();const saved=JSON.stringify(a.quota347);
 answer=failure(A,'throttled','throttled',true);await advance(30*60000+2000);await advance(1500);assert.equal(readTrace().length,2);assert(readTrace()[1].args.renew);
 assert.equal(JSON.stringify(a.quota347),saved,'previous exact cache survives failed renewal');assert.match(field(env.official411Compact(a),'weekly'),/上次周剩余 80%/);
 env.official411Ready(A);env.official411ResumeDeferred(A);await advance(31*60000);await advance(1500);env.official411QueueAll();await pump();assert.equal(readTrace().length,2,'failed real renewal has no later auto replay');
 console.log('PASS official412 independent deterministic-clock: stale truthful historical values and independent extra expiry, legacy live unchanged; initial and committed per-account 30min renewal, no renewal absent commit/write; one stable zero-POST retry after cooldown; auth/429/uncertain/actual never replay; all deferred resume, serial, exact old cache.');
})().catch(e=>{console.error(e);process.exitCode=1});
