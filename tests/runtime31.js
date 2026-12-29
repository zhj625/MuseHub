// WebView2 local fixture only. No actual site, external provider or credentials.
async function runtime31Checks(){
 assert(mode==='--runtime31','runtime31 mode required');
 await recovery31CompatChecks();
 await home();
 const [a,b,d]=db.accounts.map(m=>m.id);
 assert(a&&b&&d,'three synthetic accounts');
 const dm=direct(a),g=thread(true,[a,b],'运行时样例一'),h=thread(true,[a,d],'运行时样例二');
 g.kind=h.kind='parallel';db.chats.unshift(h,g);
 async function link(c,id){
   enter(c);const k=slot(c,id);
   await openMember(c,id);
   await call('testTab',{id:k,path:'1',write:'1'});
   await call('bind',{id:k});await call('hide');
   assert(linked.has(k),'isolated fixture link');return k
 }
 async function count(k){return Number(JSON.parse(await call('batchFixture',{id:k,scene:'check'})))}
 async function until(pred,label,tries=160){
   for(let i=0;i<tries;i++){if(await pred())return;await sleep(35)}
   throw Error('runtime31 timeout: '+label)
 }
 function origin(c){return c.msgs.findLast(p=>p.author==='me')}
 function ledger(state,c,p){
   const t=state.taskRuntime31?.tasks?.find(x=>x.chatId===c.id&&x.originId===p.id&&x.epoch===p.epoch);
   assert(t?.id&&t.runs?.length,'durable task for '+c.title);
   return t.runs.at(-1)
 }
 function received(run,id){
   return run.steps.filter(s=>!id||s.accountId===id).flatMap(s=>s.attempts.filter(x=>x.delivery==='received').map(x=>({step:s,attempt:x})))
 }
 function verifyRun(c,p,expected,state=db){
   const run=ledger(state,c,p),done=received(run);
   assert(run.state==='completed'&&done.length===expected,'completed run/step count');
   assert(new Set(done.map(x=>x.step.id)).size===expected&&new Set(done.map(x=>x.attempt.id)).size===expected,'unique stable step and attempt IDs');
   assert(done.every(x=>x.attempt.code&&c.msgs.some(m=>m.id===x.attempt.resultId&&m.batch===p.id&&m.author===x.step.accountId&&m.turn===x.attempt.code)),'ledger keys match actual chat reply');
   return run
 }
 const dmSlot=await link(dm,a);
 const ga=await link(g,a),gb=await link(g,b),ha=await link(h,a),hd=await link(h,d);
 assert(new Set([dmSlot,ga,gb,ha,hd]).size===5,'distinct conversation slots');
 for(const k of [dmSlot,ga,gb,ha,hd])await call('batchFixture',{id:k,scene:'live'});
 // Three actual chats contend for account a; independent accounts may overlap.
 const started=await Promise.all([sendText(g,'并行样例一'),sendText(h,'并行样例二'),sendText(dm,'私聊样例')]);
 assert(started.every(Boolean),'three accepted chats');
 await until(()=>dispatch31Stats().queued>0&&dispatch31Stats().active>=2,'same-account queue and independent work');
 assert(dispatch31Stats().active<=4,'global concurrency upper bound');
 await Promise.all([idle(g),idle(h),idle(dm)]);
 assert(dispatch31Stats().active===0&&dispatch31Stats().queued===0&&dispatch31Stats().peak>=2&&dispatch31Stats().peak<=4,'scheduler drained; measured peak bounded');
 for(const k of [dmSlot,ga,gb,ha,hd])assert(await count(k)===1,'precisely one actual fixture submission per slot');
 for(const [c,n] of [[g,2],[h,2],[dm,1]]){
   const p=origin(c);
   assert(c.msgs.filter(m=>m.batch===p.id).length===n,'correct reply destination');
   verifyRun(c,p,n);
 }
 await write();
 const persisted=JSON.parse(await call('load'));
 for(const [c,n] of [[g,2],[h,2],[dm,1]])verifyRun(c,origin(c),n,persisted);

 // Deterministic hold: account and slot locks are shared. Actual UI send is
 // queued behind them and is stopped before either native page action runs.
 const holder={},slotWait={},otherSlotWait={};let release,called=0;
 const held=dispatch31(a,dmSlot,holder,()=>true,()=>new Promise(resolve=>{release=resolve}));
 assert(typeof release==='function','synthetic grant holds account and slot');
 const locked1=dispatch31(d,dmSlot,slotWait,()=>true,()=>{called++}).catch(e=>e);
 const locked2=dispatch31(a,ga,otherSlotWait,()=>true,()=>{called++}).catch(e=>e);
 try{
   assert(dispatch31Stats().queued===2,'same slot and same account independently blocked');
   assert(cancelDispatch31(slotWait)===1&&cancelDispatch31(otherSlotWait)===1,'queued scheduler cancellations');
   assert((await locked1) instanceof Error&&(await locked2) instanceof Error&&called===0,'no synthetic action entered');
   const n=await count(dmSlot);
   enter(dm);assert(await sendText(dm,'排队后停止'),'actual UI enqueue');
   const p=origin(dm);
   await until(()=>dispatch31Stats().queued===1,'actual UI queue');
   assert(await count(dmSlot)===n,'waiting not submitted');
   await $('#stop').onclick();
   await until(()=>dispatch31Stats().queued===0,'cancel removes waiting task');
   const stopped=ledger(db,dm,p);
   assert(!received(stopped).length&&stopped.steps.every(s=>s.state==='not_dispatched'&&s.attempts.every(t=>t.delivery==='not_sent')),'durable cancelled before dispatch');
   assert(await count(dmSlot)===n,'cancel left actual fixture count unchanged');
 }finally{release();await held}
 await until(()=>dispatch31Stats().active===0,'release hold');

 // Real commander UI: leader appears twice, receives distinct step IDs and
 // receipts, while original message compatibility remains intact.
 enter(g);g.kind='command';g.host=a;
 assert(await sendText(g,'指挥官样例'),'commander accepted');
 const commander=origin(g);
 await until(()=>!!$('#goPlan'),'commander waits for explicit approval',220);
 assert(jobs.get(g.id)?.approval,'approval gate');
 $('[data-task-id="'+b+'"]').value='合成验证任务';
 await $('#goPlan').onclick();await idle(g);
 const commanderRun=verifyRun(g,commander,3);
 const twice=received(commanderRun,a);
 assert(twice.length===2&&twice[0].step.id!==twice[1].step.id&&twice[0].attempt.code!==twice[1].attempt.code,'distinct leader plan and summary steps');
 assert(g.msgs.some(m=>m.batch===commander.id&&m.summary&&m.author===a),'visible summary retained');
 assert(commander.receiptHistory?.[a]?.some(q=>q.code===twice[0].attempt.code&&q.done),'old compatible receipt retained');

 // Actual dispatched fixture reply arrives after a local stop. The durable
 // pre-stop snapshot is passed to migrate to model a restart, not to claim a
 // process restart. No resend is authorized by migration or read-only recovery.
 enter(dm);await call('batchFixture',{id:dmSlot,scene:'live'});
 const before=await count(dmSlot),restorePoint=await makeBackup();
 // Hold the actual local fixture send RPC after the native action has
 // completed, before the transport receives its acknowledgement. That
 // deterministically separates the UI stop from the transport settlement.
 const nativeCall=call;let unblock,heldSend=false,late;
 const sendGate=new Promise(resolve=>{unblock=resolve});
 call=async function(op,args={}){
   const value=await nativeCall(op,args);
   if(op==='page'&&args.id===dmSlot&&args.action==='send'){
     heldSend=true;await sendGate
   }
   return value
 };
 try{
   assert(await sendText(dm,'迟到回复样例'),'late fixture accepted');
   late=origin(dm);
   await until(()=>heldSend,'actual local fixture send RPC held');
   assert(await count(dmSlot)===before+1,'exact native fixture send observed');
   const inFlight=JSON.parse(await call('load'));
   const restarting=migrate(inFlight),pendingRun=ledger(restarting,dm,late);
   assert(pendingRun.state==='needs_review'&&pendingRun.steps.some(s=>s.attempts.some(t=>t.state==='needs_review'&&t.delivery==='unknown')),'serialized in-flight restart is unknown and review-only');
   await $('#stop').onclick();
   assert(!jobs.has(dm.id)&&dispatch31Busy()&&dispatch31Stats().active>0,'UI stop leaves transport active until actual settlement');
   const pages=[...opens];
   await releaseAll(false);
   assert(pages.every(k=>opens.has(k))&&opens.size===pages.length,'close pages blocked while stopped transport still active');
   assert(restoreBusy(),'restore blocked while stopped transport still active');
   await previewBackup(restorePoint);
   assert(!$('#popup').open,'no restore confirmation while transport active');
 }finally{call=nativeCall;unblock()}
 await until(()=>dispatch31Stats().active===0,'stopped local action settles');
 assert(!dispatch31Busy()&&!restoreBusy(),'actual settlement clears busy gate');
 // Wait for this exact native fixture receipt, not an assumed timer order.
 const lateReceipt=late.receipts[a];
 assert(lateReceipt?.slot===dmSlot&&/^[A-F0-9]{12}$/.test(lateReceipt.code),'late fixture receipt identity');
 const markerDeadline=Date.now()+8000;let markerTimer;
 try{
   const markerReady=await Promise.race([
     (async()=>{
       while(Date.now()<markerDeadline){
         const r=await call('checkReply',{id:lateReceipt.slot,profile:a,code:lateReceipt.code});
         if(r?.text)return true;
         await sleep(35);
       }
       return false
     })(),
     new Promise(resolve=>{markerTimer=setTimeout(()=>resolve(false),8000)})
   ]);
   assert(markerReady,'late fixture complete marker not observed within 8s (before recovery)');
 }finally{clearTimeout(markerTimer)}
 assert(await findReplies(dm,late)===1,'late reply recovery failed after complete fixture marker');
 assert(await findReplies(dm,late)===0&&await count(dmSlot)===before+1,'read-only recovery does not resend');
 assert(dm.msgs.filter(m=>m.batch===late.id).length===1,'late reply deduplicated');
 const lateRun=ledger(db,dm,late);
 assert(received(lateRun).length===1&&dm.msgs.some(m=>m.id===received(lateRun)[0].attempt.resultId&&m.batch===late.id),'late ledger receipt joins actual chat reply');
 await write();
 const finalState=JSON.parse(await call('load'));
 assert(received(ledger(finalState,dm,late)).length===1,'late receipt persisted');
 verifyRun(g,commander,3,finalState);
 assert(dispatch31Stats().active===0&&dispatch31Stats().queued===0,'no residual dispatch');
 endTest('PASS runtime31 local WebView2 fixture: concurrent groups and DM, account and slot exclusion, queued cancellation, active-stop close/restore guard, commander repeat, persisted ledger and late recovery; restart modeled via serialize/migrate; compatibility checks');
}