// Volatile dispatch only. This queue never serializes work or resumes after reload.
// An action owns both locks until its own Promise settles (not just until UI stop).
const dispatch31State={queue:[],accounts:new Set(),slots:new Set(),cancelled:new WeakSet(),active:0,peak:0,draining:false,rescan:false,wasBusy:false,
  activeEntries:new Set(),metrics:{enqueued:0,preRejected:0,dropped:0,started:0,settledOk:0,settledFailed:0,queueMs:[],overheadMs:[],activeMs:[],totalMs:[],droppedMs:[]}};
const dispatch33SampleLimit=512;
const dispatch33Now=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
function dispatch33Sample(target,ms){
  if(!Number.isFinite(ms))return;
  target.push(Math.max(0,ms));if(target.length>dispatch33SampleLimit)target.shift();
}
function dispatch33Percentiles(values){
  const sorted=values.slice().sort((a,b)=>a-b),at=p=>sorted.length?Math.round(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]*1000)/1000:null;
  return {samples:sorted.length,p50Ms:at(.5),p95Ms:at(.95)}
}
const dispatch31RunObject=run=>run!==null&&(typeof run==='object'||typeof run==='function');
function dispatch31NotSent(reason){
  return new Error('[DISPATCH_NOT_SENT] '+reason)
}
function dispatch31Blocked(run){
  const s=dispatch31State;
  if(s.cancelled.has(run)||run.stopped||run.cancelled)return '本轮已停止，未开始发送。';
  if(run.paused)return '本轮已暂停，未开始发送。';
  return ''
}
function dispatch31Drop(entry,reason){
  const s=dispatch31State;
  if(entry.state!=='queued')return false;
  entry.state='rejected';
  s.metrics.dropped++;dispatch33Sample(s.metrics.droppedMs,dispatch33Now()-entry.enqueuedAt);
  const i=s.queue.indexOf(entry);
  if(i>=0)s.queue.splice(i,1);
  entry.reject(dispatch31NotSent(reason));
  return true
}
function dispatch31Finish(entry,ok,value){
  if(entry.state!=='active')return;
  const s=dispatch31State;
  entry.state='finished';
  s.active--;s.accounts.delete(entry.accountId);s.slots.delete(entry.slotId);s.activeEntries.delete(entry);
  if(ok)s.metrics.settledOk++;else s.metrics.settledFailed++;
  const finishedAt=dispatch33Now();dispatch33Sample(s.metrics.activeMs,finishedAt-entry.startedAt);dispatch33Sample(s.metrics.totalMs,finishedAt-entry.enqueuedAt);
  // Release only after original action finishes, even if the task was stopped.
  if(ok)entry.resolve(value);else entry.reject(value);
  dispatch31Drain()
}
function dispatch31Drain(){
  const s=dispatch31State;
  if(s.draining){s.rescan=true;return}
  s.draining=true;
  try{
    do{
      s.rescan=false;
      const waitingAccounts=new Set(),waitingSlots=new Set();
      for(const entry of [...s.queue]){
        if(entry.state!=='queued')continue;
        const blocked=dispatch31Blocked(entry.run);
        if(blocked){dispatch31Drop(entry,blocked);continue}
        // Older queued entries reserve their keys in this pass. An unrelated
        // entry may bypass a blocked head, but a conflicting entry may not.
        if(s.active>=4||s.accounts.has(entry.accountId)||s.slots.has(entry.slotId)||
           waitingAccounts.has(entry.accountId)||waitingSlots.has(entry.slotId)){
          waitingAccounts.add(entry.accountId);waitingSlots.add(entry.slotId);continue
        }
        const localStart=dispatch33Now();let valid=false;
        try{valid=entry.canStart()===true}catch{}
        // A reentrant validator may stop or pause/cancel this exact run.
        if(entry.state!=='queued')continue;
        const changed=dispatch31Blocked(entry.run);
        if(changed||!valid){dispatch31Drop(entry,changed||'发送条件已变化，未开始发送。');continue}
        const index=s.queue.indexOf(entry);
        if(index<0)continue;
        s.queue.splice(index,1);entry.state='active';
        s.active++;s.peak=Math.max(s.peak,s.active);
        s.accounts.add(entry.accountId);s.slots.add(entry.slotId);s.activeEntries.add(entry);
        entry.startedAt=dispatch33Now();s.metrics.started++;
        dispatch33Sample(s.metrics.queueMs,entry.startedAt-entry.enqueuedAt);dispatch33Sample(s.metrics.overheadMs,entry.startedAt-localStart);
        // No asynchronous gap exists between final validation and invocation.
        let result;
        try{result=entry.action()}catch(e){dispatch31Finish(entry,false,e);continue}
        Promise.resolve(result).then(
          value=>dispatch31Finish(entry,true,value),
          error=>dispatch31Finish(entry,false,error))
      }
    }while(s.rescan)
  }finally{
    s.draining=false;
    // Announce true idle after active work settles and no waiting work remains.
    if(s.wasBusy&&!dispatch31Busy()){
      s.wasBusy=false;
      try{if(typeof onDispatch31Idle==='function')Promise.resolve(onDispatch31Idle()).catch(()=>{})}catch{}
    }
  }
}
function dispatch31(accountId,slotId,run,canStart,action,onQueued){
  if(typeof accountId!=='string'||!accountId||typeof slotId!=='string'||!slotId||
     !dispatch31RunObject(run)||typeof canStart!=='function'||typeof action!=='function'){
    dispatch31State.metrics.preRejected++;return Promise.reject(dispatch31NotSent('发送队列参数无效，未开始发送。'));
  }
  const stopped=dispatch31Blocked(run);
  if(stopped){dispatch31State.metrics.preRejected++;return Promise.reject(dispatch31NotSent(stopped));}
  return new Promise((resolve,reject)=>{
    const entry={accountId,slotId,run,canStart,action,resolve,reject,state:'queued',enqueuedAt:dispatch33Now(),startedAt:0};
    dispatch31State.metrics.enqueued++;dispatch31State.queue.push(entry);dispatch31State.wasBusy=true;dispatch31Drain();
    if(entry.state==='queued'&&typeof onQueued==='function'){
      try{onQueued()}catch{
        dispatch31Drop(entry,'无法更新排队状态，未开始发送。');dispatch31Drain()
      }
    }
  })
}
function cancelDispatch31(run){
  if(!dispatch31RunObject(run))return 0;
  const s=dispatch31State;s.cancelled.add(run);
  let count=0;
  for(const e of [...s.queue])if(e.run===run&&dispatch31Drop(e,'本轮已停止，未开始发送。'))count++;
  dispatch31Drain();
  return count
}
// Pause rejects only the current queued work; later explicit resume may enqueue
// fresh work on the same run. Caller must set run.paused first.
function pauseDispatch31(run){
  if(!dispatch31RunObject(run)||!run.paused)return 0;
  let count=0;
  for(const e of [...dispatch31State.queue])if(e.run===run&&dispatch31Drop(e,'本轮已暂停，未开始发送。'))count++;
  dispatch31Drain();
  return count
}
function dispatch31Stats(){
  const s=dispatch31State;
  return {queued:s.queue.length,active:s.active,peak:s.peak}
}
// Read-only aggregate diagnostics; no account, slot or task identifiers leave this function.
function dispatch33Stats(){
 const s=dispatch31State,m=s.metrics,now=dispatch33Now(),waiting={capacity:0,account:0,slot:0,predecessor:0};
 const olderAccounts=new Set(),olderSlots=new Set();
 for(const e of s.queue){
  if(s.active>=4)waiting.capacity++;
  if(s.accounts.has(e.accountId))waiting.account++;
  if(s.slots.has(e.slotId))waiting.slot++;
  if(olderAccounts.has(e.accountId)||olderSlots.has(e.slotId))waiting.predecessor++;
  olderAccounts.add(e.accountId);olderSlots.add(e.slotId);
 }
 const oldest=(entries,key)=>entries.length?Math.max(0,Math.round(now-entries.reduce((min,e)=>Math.min(min,e[key]),Infinity))):null;
 return {queued:s.queue.length,active:s.active,peak:s.peak,max:4,accountLocks:s.accounts.size,slotLocks:s.slots.size,waiting,
  oldestQueueMs:oldest(s.queue,'enqueuedAt'),oldestActiveMs:oldest([...s.activeEntries],'startedAt'),
  enqueued:m.enqueued,preRejected:m.preRejected,dropped:m.dropped,started:m.started,settledOk:m.settledOk,settledFailed:m.settledFailed,
  sampleLimit:dispatch33SampleLimit,timing:{queue:dispatch33Percentiles(m.queueMs),overhead:dispatch33Percentiles(m.overheadMs),active:dispatch33Percentiles(m.activeMs),total:dispatch33Percentiles(m.totalMs),dropped:dispatch33Percentiles(m.droppedMs)}}
}
// Read-only guards for destructive page/account operations and host busy state.
function dispatch31Busy(){
  const s=dispatch31State;return s.active>0||s.queue.length>0
}
function dispatch31Holding(accountId,slotId){
  const s=dispatch31State;
  return (typeof accountId==='string'&&s.accounts.has(accountId))||(typeof slotId==='string'&&s.slots.has(slotId))
}

