// Pure synthetic migration and backup model checks. No host RPC or account page.
async function recovery31CompatChecks(){
 const checkBlocked=(fn,label)=>{let blocked=false;try{fn()}catch{blocked=true}assert(blocked,label)};
 const jobCount=jobs.size,slotCount=slots.size,openCount=opens.size;
 const a=makeAccount(0),b=makeAccount(1);
 const dm=thread(false,[a.id]),dm2=thread(false,[b.id]);
 dm.draft='旧版私聊草稿';dm2.draft='另一条草稿';
 const oldMsg={id:uid(),author:'me',text:'旧版问题',at:10,epoch:0,status:'等待回复'};
 dm.msgs.push(oldMsg);
 const secondOrigin={id:uid(),author:'me',text:'另一段合成问题',at:11,epoch:0,status:'等待回复'};
 dm2.msgs.push(secondOrigin);
 const raw={v:2,accounts:[a,b],chats:[dm,dm2],library:[{text:'旧版资料'}],history:[{topic:'旧讨论'}],prefs:{enter:true}};
 const before=JSON.stringify(raw),legacy=migrate(raw);
 assert(JSON.stringify(raw)===before,'legacy migration non-mutating');
 assert(legacy.accounts.map(x=>x.id).join()===a.id+','+b.id&&legacy.chats[0].id===dm.id,'legacy account and chat IDs retained');
 assert(legacy.chats[0].draft===dm.draft&&legacy.chats[1].draft===dm2.draft&&legacy.chats[0].msgs[0].status==='已中断，未重发','legacy drafts and interrupted message retained');
 assert(legacy.taskRuntime31.schema===1&&legacy.taskRuntime31.tasks.length===0,'old state gains empty runtime');
 assert(JSON.stringify(migrate(legacy))===JSON.stringify(legacy),'migration idempotent');
 checkBlocked(()=>migrate({...raw,v:99}),'future state schema rejected');
 checkBlocked(()=>migrate({...raw,taskRuntime31:{schema:999,tasks:[]}}),'future task schema rejected');
 checkBlocked(()=>decodeStartupState('null'),'null is not first-run sentinel');

 // Current group did not exist in the old backup: retained task metadata must
 // not be relinked to some other chat, even if restoring removes this group.
 const current=structuredClone(legacy),group=thread(true,[a.id,b.id],'仅新版存在');
 const origin={id:uid(),author:'me',text:'新版合成任务',at:100,epoch:0,status:'等待回复'};
 group.msgs.push(origin);current.chats.push(group);
 function fixtureTask(chat,post,state){
   const stepId=uid(),attemptId=uid(),isDone=state==='completed',stamp=100;
   const step={id:stepId,accountId:chat.ids[0],order:0,planVersion:1,createdAt:stamp,updatedAt:stamp,
     state:isDone?'received':'waiting',attempts:[{id:attemptId,code:uid(),createdAt:stamp,updatedAt:stamp,state:isDone?'received':'waiting',delivery:isDone?'received':'unknown'}]};
   if(isDone)step.attempts[0].resultId=uid();
   const run={id:uid(),kind:'parallel',createdAt:stamp,updatedAt:stamp,state,
     planVersion:1,plans:[{version:1,at:stamp,stepIds:[stepId]}],steps:[step]};
   if(isDone)run.endedAt=stamp;
   return {id:uid(),chatId:chat.id,originId:post.id,epoch:chat.epoch,createdAt:stamp,runs:[run]}
 }
 const completed=fixtureTask(group,origin,'completed'),interrupted=fixtureTask(dm,oldMsg,'running');
 const confirmed=fixtureTask(dm2,secondOrigin,'completed'),proof=confirmed.runs[0].steps[0].attempts[0];
 // This received message exists in the current state but not in the old backup.
 current.chats.find(c=>c.id===dm2.id).msgs.push({id:proof.resultId,author:b.id,batch:secondOrigin.id,epoch:0,turn:proof.code,text:'合成回复',at:102});
 current.taskRuntime31.tasks=[completed,interrupted,confirmed];
 const currentBefore=JSON.stringify(current),normalized=migrate(current);
 const getRun=(model,id)=>model.taskRuntime31.tasks.find(t=>t.id===id)?.runs[0];
 assert(getRun(normalized,completed.id).state==='completed'&&getRun(normalized,interrupted.id).state==='needs_review','restart keeps terminal run and stops uncertain run');
 assert(JSON.stringify(current)===currentBefore,'runtime migration non-mutating');
 assert(getRun(normalized,interrupted.id).steps[0].attempts[0].delivery==='unknown','uncertain delivery evidence retained');

 // Restoring a pre-runtime backup preserves the audit records of current tasks.
 const legacyBefore=JSON.stringify(legacy),newBefore=JSON.stringify(normalized);
 const restored=prepareBackupRestore(legacy,normalized);
 assert(JSON.stringify(legacy)===legacyBefore&&JSON.stringify(normalized)===newBefore,'restore model non-mutating');
 assert(restored.accounts.map(x=>x.id).join()===a.id+','+b.id&&restored.chats.find(c=>c.id===dm.id).draft===dm.draft,'restore IDs and old draft retained');
 assert(getRun(restored,completed.id).state==='completed'&&getRun(restored,interrupted.id).state==='needs_review','old backup preserves current audit history without rescheduling');
 const orphan=restored.taskRuntime31.tasks.find(t=>t.id===completed.id);
 assert(orphan.chatId===group.id&&orphan.originId===origin.id&&!restored.chats.some(c=>c.id===orphan.chatId),'orphan audit remains associated only with original IDs');
 const liveDb=db;
 try{
   db=normalized;
   const withProof=normalized.chats.find(c=>c.id===dm2.id);
   assert(!runtime31Hazard(withProof,withProof.msgs[0],b.id),'existing exact received proof does not require extra check');
   db=restored;
   const uncertain=restored.chats.find(c=>c.id===dm.id),withoutProof=restored.chats.find(c=>c.id===dm2.id);
   assert(runtime31Hazard(uncertain,uncertain.msgs[0],a.id),'unknown retained attempt blocks unsafe automatic retry after restore');
   assert(runtime31Hazard(withoutProof,withoutProof.msgs[0],b.id),'received audit without restored formal reply remains hazardous');
 }finally{db=liveDb}
 // New backup contains task history; repeated restore must not duplicate it.
 const saved=JSON.parse(JSON.stringify(restored)),again=prepareBackupRestore(migrate(saved),normalized);
 assert(again.taskRuntime31.tasks.filter(t=>t.id===completed.id).length===1&&again.taskRuntime31.tasks.filter(t=>t.id===interrupted.id).length===1,'new backup restore deduplicates history');
 assert(getRun(again,completed.id).state==='completed'&&getRun(again,interrupted.id).state==='needs_review','new backup terminal and unknown states preserved');
 // Same audit IDs in an older backup must not overwrite newer received evidence.
 const stale=structuredClone(restored),staleRun=getRun(stale,completed.id);
 staleRun.state='running';delete staleRun.endedAt;staleRun.steps[0].state='waiting';
 const staleAttempt=staleRun.steps[0].attempts[0];
 staleAttempt.state='waiting';staleAttempt.delivery='unknown';delete staleAttempt.resultId;
 const freshest=prepareBackupRestore(stale,normalized),kept=getRun(freshest,completed.id);
 assert(kept.state==='completed'&&kept.steps[0].attempts[0].delivery==='received'&&kept.steps[0].attempts[0].resultId===completed.runs[0].steps[0].attempts[0].resultId,'same-ID older backup cannot erase stronger delivery evidence');
 const conflict=structuredClone(restored),conflictRun=getRun(conflict,completed.id);
 conflictRun.plans[0].at++;
 checkBlocked(()=>prepareBackupRestore(conflict,normalized),'conflicting immutable plan data rejected');
 assert(jobs.size===jobCount&&slots.size===slotCount&&opens.size===openCount,'model migration and restore do not schedule or connect');
}