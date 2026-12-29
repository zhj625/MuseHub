'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const src=fs.readFileSync(path.join(__dirname,'..','src','dispatch31.js'),'utf8');
function create(onIdle){
 const ctx=vm.createContext({onDispatch31Idle:onIdle});
 vm.runInContext(src,ctx);
 return vm.runInContext('({dispatch31,cancelDispatch31,pauseDispatch31,dispatch31Stats,dispatch31Busy,dispatch31Holding})',ctx)
}
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const capture=p=>p.then(value=>({ok:true,value}),error=>({ok:false,error}));
const notSent=r=>assert.ok(!r.ok&&/^\[DISPATCH_NOT_SENT\]/.test(r.error.message));
const equal=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
async function main(){
 const a=create(),{dispatch31:d,cancelDispatch31:cancel,pauseDispatch31:pause,dispatch31Stats:stats}=a;
 const go=()=>true,run={},order=[],gates=Array.from({length:8},deferred),jobs=[];
 for(let i=0;i<8;i++)jobs.push(d('a'+i,'s'+i,run,go,()=>{order.push(i);return gates[i].promise}));
 equal(order,[0,1,2,3]);equal(stats(),{queued:4,active:4,peak:4});
 gates[1].resolve(1);await tick();equal(order,[0,1,2,3,4]);
 for(let i=0;i<8;i++)gates[i].resolve(i);await Promise.all(jobs);
 equal(order,[0,1,2,3,4,5,6,7]);assert.equal(stats().active,0);
 // Same account across slots, and same slot across accounts, are both exclusive.
 const x=deferred(),y=deferred(),z=deferred(),independent=deferred();const seen=[];
 const first=d('same','slot1',{},go,()=>{seen.push('first');return x.promise});
 const second=d('same','slot2',{},go,()=>{seen.push('same-account');return y.promise});
 const third=d('other','slot1',{},go,()=>{seen.push('same-slot');return z.promise});
 const fourth=d('free','slot3',{},go,()=>{seen.push('independent');return independent.promise});
 equal(seen,['first','independent']);assert.equal(stats().queued,2);
 independent.resolve();x.resolve();await tick();equal(seen,['first','independent','same-account','same-slot']);
 y.resolve();z.resolve();await Promise.all([first,second,third,fourth]);
 // If an older entry waits on a slot, a newer same-account entry cannot leapfrog.
 const lock=deferred(),old=deferred(),later=deferred();const fairness=[];
 const f0=d('holder','shared',{},go,()=>lock.promise);
 const f1=d('waiter','shared',{},go,()=>{fairness.push('older');return old.promise});
 const f2=d('waiter','different',{},go,()=>{fairness.push('later');return later.promise});
 const f3=d('unrelated','free',{},go,()=>{fairness.push('unrelated')});
 await f3;equal(fairness,['unrelated']);lock.resolve();await tick();equal(fairness,['unrelated','older']);
 old.resolve();await tick();equal(fairness,['unrelated','older','later']);later.resolve();await Promise.all([f0,f1,f2]);
 // Cancellation removes queued only, never releases an active lock early, and
 // permanently rejects subsequent work belonging to the cancelled run.
 const activeRun={},cancelGate=deferred();let started=0,queuedNotice=0;
 const live=capture(d('cancel-account','live-slot',activeRun,go,()=>{started++;return cancelGate.promise}));
 const pending=capture(d('cancel-account','waiting-slot',activeRun,go,()=>{started++},()=>queuedNotice++));
 let otherStarted=false;const other=capture(d('cancel-account','other-slot',{},go,()=>{otherStarted=true}));
 assert.equal(queuedNotice,1);assert.equal(cancel(activeRun),1);notSent(await pending);
 notSent(await capture(d('new-account','new-slot',activeRun,go,()=>{started++})));
 assert.equal(started,1);assert.equal(otherStarted,false);assert.equal(stats().active,1);
 cancelGate.resolve('already-active');assert.equal((await live).value,'already-active');assert.ok((await other).ok);assert.equal(otherStarted,true);
 // Paused, invalidated before acquisition, thrown validators, failures and explicit resume.
 const blocker=deferred(),blocked=d('pause','p1',{},go,()=>blocker.promise);
 const pauseRun={};let pauseStarted=0,valid=true;
 const paused=capture(d('pause','p2',pauseRun,go,()=>pauseStarted++));
 pauseRun.paused=true;assert.equal(pause(pauseRun),1);notSent(await paused);
 const stale=capture(d('pause','p3',{},()=>valid,()=>pauseStarted++));valid=false;
 const stoppedRun={};const stopped=capture(d('pause','p4',stoppedRun,go,()=>pauseStarted++));stoppedRun.stopped=true;
 blocker.resolve();await blocked;notSent(await stale);notSent(await stopped);
 pauseRun.paused=false;await d('pause','p2',pauseRun,go,()=>pauseStarted++);assert.equal(pauseStarted,1);
 notSent(await capture(d('a','s',{},()=>{throw Error('validation')},()=>assert.fail('invalid executed'))));
 notSent(await capture(d('x','s',{},()=>Promise.resolve(true),()=>assert.fail('async validator executed'))));
 // A validator can cancel its own run before invoking action.
 const reentrant={};notSent(await capture(d('re','slot',reentrant,()=>{cancel(reentrant);return true},()=>assert.fail('reentered'))));
 const original=new Error('original action error');
 assert.equal((await capture(d('error','slot',{},go,()=>{throw original}))).error,original);
 assert.equal((await capture(d('error','slot',{},go,()=>Promise.reject(original)))).error,original);
 await d('error','slot',{},go,()=>true);assert.equal(stats().active,0);
 // Idle/holding guards remain true after UI stop until the active action settles.
 let idleCalls=0,idleBad=false,guard;
 guard=create(()=>{idleCalls++;if(guard.dispatch31Busy())idleBad=true});
 const stopRun={},stopGate=deferred(),nextGate=deferred();
 const firstGuard=capture(guard.dispatch31('ga','gs',stopRun,go,()=>stopGate.promise));
 const waitingGuard=capture(guard.dispatch31('ga','later',stopRun,go,()=>assert.fail('cancelled started')));
 const nextGuard=capture(guard.dispatch31('ga','next',{},go,()=>nextGate.promise));
 assert.equal(guard.dispatch31Busy(),true);assert.equal(guard.dispatch31Holding('ga',null),true);
 assert.equal(guard.dispatch31Holding(null,'gs'),true);assert.equal(guard.dispatch31Holding(null,'later'),false);
 stopRun.stopped=true;guard.cancelDispatch31(stopRun);notSent(await waitingGuard);
 assert.equal(guard.dispatch31Busy(),true);assert.equal(guard.dispatch31Holding(null,'gs'),true);assert.equal(idleCalls,0);
 stopGate.resolve();await firstGuard;await tick();
 assert.equal(guard.dispatch31Busy(),true);assert.equal(guard.dispatch31Holding(null,'gs'),false);
 assert.equal(guard.dispatch31Holding('ga','next'),true);assert.equal(idleCalls,0);
 nextGate.resolve();await nextGuard;await tick();
 assert.equal(guard.dispatch31Busy(),false);assert.equal(guard.dispatch31Holding('ga','next'),false);
 assert.equal(idleCalls,1);assert.equal(idleBad,false);
 await guard.dispatch31('ga','gs',{},go,()=>true);assert.equal(idleCalls,2);
 console.log('PASS dispatch31 busy/holding and exact idle transition after stopped active action settles');
 // Repeated races: all action invocations track their own real concurrency and
 // disallow any new start after cancellation. All randomness is deterministic.
 let violations=0,newAfterCancel=0,totalStarts=0,max=0,cancelledJobs=0;
 const begin=performance.now();
 for(let round=0;round<100;round++){
   const api=create(),runs=Array.from({length:20},()=>({})),heldAccounts=new Set(),heldSlots=new Set(),activeJobs=[];
   const flagged=new Set();let inFlight=0;
   const tasks=runs.map((r,i)=>{
     const account='a'+(i%7),slot='s'+((i*3+round)%11),gate=deferred();
     const p=capture(api.dispatch31(account,slot,r,()=>true,()=>{
       totalStarts++;if(flagged.has(r))newAfterCancel++;
       if(++inFlight>4||heldAccounts.has(account)||heldSlots.has(slot))violations++;
       max=Math.max(max,inFlight);heldAccounts.add(account);heldSlots.add(slot);
       activeJobs.push(gate);
       return gate.promise.finally(()=>{inFlight--;heldAccounts.delete(account);heldSlots.delete(slot)})
     }));
     if((i+round)%5===0){flagged.add(r);api.cancelDispatch31(r)}
     return p
   });
   for(let i=0;i<runs.length;i++)if((i+round)%7===0){flagged.add(runs[i]);api.cancelDispatch31(runs[i])}
   for(let step=0;step<40&&(api.dispatch31Stats().active||api.dispatch31Stats().queued);step++){
     const gates=activeJobs.splice(0);for(const g of gates)g.resolve();
     await tick();
   }
   const outcomes=await Promise.all(tasks);
   for(const result of outcomes)if(!result.ok){notSent(result);cancelledJobs++}
   assert.equal(inFlight,0);
   equal(api.dispatch31Stats(),{queued:0,active:0,peak:4})
 }
 assert.equal(violations,0);assert.equal(newAfterCancel,0);
 console.log('PASS dispatch31: FIFO runnable order and conflict reservation, account/slot isolation, max=4, cancel/pause/validation, active lock held, error release and resume');
 console.log('PASS 100 deterministic races: '+totalStarts+' actions started; '+cancelledJobs+' queued actions rejected; peak='+max+'; concurrent/lock violations='+violations+'; cancelled-after-start violations='+newAfterCancel+'; elapsed='+Math.round(performance.now()-begin)+' ms');
}
main().catch(e=>{console.error(e);process.exitCode=1});
