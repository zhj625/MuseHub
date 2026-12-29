'use strict';
// Synthetic-only load test. No network, WebView, application state or account data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const read=name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
const source=read('dispatch31'),resource=read('resource33');
const fixtureAccount=(i)=>'synthetic-account-'+i,fixtureSlot=(i)=>'synthetic-slot-'+i;
const tick=()=>new Promise(resolve=>setImmediate(resolve)),delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}};
function create(){
 const ctx=vm.createContext({performance,jobs:new Map(),preparing:new Map(),checking:new Set()});
 vm.runInContext(source+'\n'+resource,ctx);
 return vm.runInContext('({dispatch31,dispatch31Stats,dispatch33Stats,cancelDispatch31,dispatch31Busy,dispatch31Holding,resource33Snapshot,resource33HostView,resource33HostHtml,resource33LocalHtml,jobs,preparing,checking})',ctx)
}
const capture=p=>p.then(value=>({ok:true,value}),error=>({ok:false,error}));
function requireNotSent(x){assert.equal(x.ok,false);assert.match(x.error.message,/^\[DISPATCH_NOT_SENT\]/)}
function invariant(api,expected){
 const d=api.dispatch33Stats(),s=api.dispatch31Stats();
 assert.equal(s.active,d.active);assert.equal(s.queued,d.queued);assert.equal(s.peak,d.peak);
 assert.ok(d.peak<=4&&d.active<=4);assert.equal(d.max,4);assert.equal(d.accountLocks,d.active);assert.equal(d.slotLocks,d.active);
 if(expected!==undefined)assert.equal(d.enqueued,expected);
 assert.equal(d.enqueued,d.queued+d.dropped+d.started);
 assert.equal(d.started,d.active+d.settledOk+d.settledFailed);
 for(const v of Object.values(d.timing)){
   assert.ok(v.samples<=d.sampleLimit);
   if(v.samples){assert.ok(v.p50Ms>=0);assert.ok(v.p95Ms>=v.p50Ms)}else{assert.equal(v.p50Ms,null);assert.equal(v.p95Ms,null)}
 }
 return d
}
async function benchmark(n,rounds=16,serviceMs=4){
 const api=create(),runs=Array.from({length:n},()=>({}));let invocations=0,observablePeak=0,active=0,violations=0;
 const started=performance.now();
 for(let round=0;round<rounds;round++){
   const heldAccounts=new Set(),heldSlots=new Set();
   const tasks=runs.map((run,i)=>api.dispatch31(fixtureAccount(i),fixtureSlot(i),run,()=>true,async()=>{
     const a=fixtureAccount(i),s=fixtureSlot(i);
     invocations++;if(++active>4||heldAccounts.has(a)||heldSlots.has(s))violations++;
     observablePeak=Math.max(observablePeak,active);heldAccounts.add(a);heldSlots.add(s);
     try{await delay(serviceMs)}finally{active--;heldAccounts.delete(a);heldSlots.delete(s)}
     return i;
   }));
   const first=invariant(api,(round+1)*n);
   assert.equal(first.active,4);assert.equal(first.queued,n-4);assert.equal(first.waiting.capacity,n-4);
   const result=await Promise.all(tasks);assert.equal(result.join(','),Array.from({length:n},(_,i)=>i).join(','));
   assert.equal(active,0);assert.equal(heldAccounts.size,0);assert.equal(heldSlots.size,0);assert.equal(invariant(api,(round+1)*n).queued,0)
 }
 const elapsed=performance.now()-started,d=invariant(api,n*rounds);
 assert.equal(invocations,n*rounds);assert.equal(d.settledOk,invocations);assert.equal(d.dropped,0);assert.equal(d.settledFailed,0);
 assert.equal(observablePeak,4);assert.equal(violations,0);
 return {accounts:n,rounds,syntheticServiceMs:serviceMs,completed:d.settledOk,peak:d.peak,violations,
   elapsedMs:Math.round(elapsed*1000)/1000,queue:d.timing.queue,localOverhead:d.timing.overhead,execution:d.timing.active,completion:d.timing.total};
}
async function races(n,rounds=100){
 let started=0,dropped=0,violations=0,afterCancel=0,duplicates=0,peak=0,preRejected=0,elapsed=performance.now();
 for(let round=0;round<rounds;round++){
   const api=create(),heldA=new Set(),heldS=new Set(),startedIds=new Set(),activeGates=[],flagged=new Set(),runs=Array.from({length:n*2},()=>({}));let active=0;
   const tasks=runs.map((run,i)=>{
     const a=fixtureAccount(i%n),s=fixtureSlot((i+Math.floor(i/n)*3+round)%n);
     return capture(api.dispatch31(a,s,run,()=>true,()=>{
       if(startedIds.has(i))duplicates++;
       if(flagged.has(i))afterCancel++;
       startedIds.add(i);started++;
       if(++active>4||heldA.has(a)||heldS.has(s))violations++;
       peak=Math.max(peak,active);heldA.add(a);heldS.add(s);
       const g=defer();activeGates.push(g);
       return g.promise.finally(()=>{active--;heldA.delete(a);heldS.delete(s)})
     }))
   });
   // Flag both not-yet-started and already active runs. Active locks must survive
   // cancellation, until their original synthetic operation actually settles.
   for(let i=0;i<runs.length;i++)if((i+round)%5===0){
     flagged.add(i);api.cancelDispatch31(runs[i]);
     const before=started;requireNotSent(await capture(api.dispatch31(fixtureAccount(i%n),fixtureSlot(i%n),runs[i],()=>true,()=>{afterCancel++;started++})));assert.equal(started,before);preRejected++;
   }
   invariant(api,n*2);
   assert.equal(api.dispatch33Stats().active,active);
   for(let pass=0;pass<n*3&&!(!api.dispatch31Busy());pass++){
     for(const g of activeGates.splice(0))g.resolve();
     await tick();invariant(api,n*2);
   }
   assert.equal(api.dispatch31Busy(),false);
   const results=await Promise.all(tasks);
   for(const r of results)if(!r.ok){requireNotSent(r);dropped++}
   const d=invariant(api,n*2);assert.equal(d.active,0);assert.equal(d.accountLocks,0);assert.equal(d.slotLocks,0);
   assert.equal(d.settledOk,startedIds.size);assert.equal(active,0);assert.equal(heldA.size,0);assert.equal(heldS.size,0)
 }
 assert.equal(violations,0);assert.equal(afterCancel,0);assert.equal(duplicates,0);assert.ok(peak<=4);
 assert.equal(started+dropped,n*2*rounds);
 return {accounts:n,rounds,submitted:n*2*rounds,started,queuedRejected:dropped,preRejected,peak,concurrencyOrLockViolations:violations,newStartsAfterCancel:afterCancel,duplicateInvocations:duplicates,elapsedMs:Math.round((performance.now()-elapsed)*1000)/1000}
}
async function privacyAndLocks(){
 const api=create(),g=defer(),r={},other={};
 const a=capture(api.dispatch31('PRIVATE_ACCOUNT','PRIVATE_SLOT',r,()=>true,()=>g.promise));
 const queued=capture(api.dispatch31('PRIVATE_ACCOUNT','another-private-slot',r,()=>true,()=>assert.fail('cancelled action executed')));
 const b=capture(api.dispatch31('other-private-account','PRIVATE_SLOT',other,()=>true,()=>true));
 api.jobs.set('SECRET_CHAT_ID',{phase:'SECRET_PROMPT_OR_ERROR',start:Date.now()-500,origin:{text:'SECRET_BODY'}});
 api.jobs.set('SECOND_PRIVATE_ID',{approval:true,phase:'another-secret'});
 api.preparing.set('PRIVATE_PREPARATION',{});api.checking.add('PRIVATE_CHECK');
 const snap=api.resource33Snapshot(),local=api.resource33LocalHtml(snap),dump=JSON.stringify(snap)+local;
 assert.ok(!/PRIVATE|SECRET|another-secret/i.test(dump));assert.equal(snap.tasks.total,2);assert.equal(snap.tasks.stages.approval,1);
 assert.equal(snap.dispatch.waiting.account,1);assert.equal(snap.dispatch.waiting.slot,1);
 const host=api.resource33HostView({webviews:2,browserProcesses:4,browserWorkingSetBytes:104857600,hostWorkingSetBytes:10485760,sampledAt:Date.now(),processCoverage:'host-only',pid:123,account:'PRIVATE_ACCOUNT'});
 assert.equal(host.browserWorkingSetBytes,null);assert.equal(host.hostWorkingSetBytes,10485760);assert.ok(!JSON.stringify(host).includes('PRIVATE_ACCOUNT')&&!Object.hasOwn(host,'pid'));
 const bad=api.resource33HostView({webviews:'PRIVATE_ACCOUNT',browserProcesses:-1,hostWorkingSetBytes:NaN,processCoverage:'<script>'});
 assert.equal(bad.webviews,null);assert.equal(bad.browserProcesses,null);assert.equal(bad.hostWorkingSetBytes,null);assert.equal(bad.processCoverage,'unknown');
 assert.ok(api.resource33HostHtml(null).includes('未知'));
 api.cancelDispatch31(r);requireNotSent(await queued);assert.ok(api.dispatch31Holding('PRIVATE_ACCOUNT','PRIVATE_SLOT'));
 assert.equal(api.dispatch33Stats().active,1);assert.equal(api.dispatch33Stats().accountLocks,1);
 g.resolve();await a;await b;assert.equal(api.dispatch31Busy(),false);assert.equal(api.dispatch33Stats().accountLocks,0);
}
async function main(){
 console.log('RESOURCE33 FIXTURE ONLY | Node '+process.version+' | '+process.platform+'/'+process.arch+' | timer workload; no WebView or network');
 await privacyAndLocks();console.log('PASS aggregate privacy, unknown host resources, cancellation and lock retention');
 for(const n of [16,32])console.log('BENCH '+JSON.stringify(await benchmark(n)));
 for(const n of [16,32])console.log('RACE '+JSON.stringify(await races(n)));
 console.log('PASS resource33 16/32 synthetic accounts; max concurrency and account/slot exclusivity preserved');
}
main().catch(e=>{console.error(e);process.exitCode=1});