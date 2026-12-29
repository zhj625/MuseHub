// Each member gets a separate page and turn ID. A failed branch never retries on its own.
function shortAck(s){return /^(收到|好的?|明白了?|知道了|了解|继续|ok|谢谢|没问题|同意)[，。！!.\s]*$/i.test(s.trim())}
function stageTip(c,j,m){
 if(j.kind==='command')return j.summary?'请汇总已经收到的执行结果，注明缺失项，不能将分工计划当作成果。':'你是指挥官。请把用户目标拆给其他成员，每行严格输出「成员序号|明确任务」，不要给自己派单。';
 if(j.kind==='review')return j.pos===0?'请提交第一版方案。':j.pos===j.plan.length-1?'根据上一轮交叉评审，写出修订后的定稿和修改依据。':'对本轮初稿及已有意见进行交叉评审，指出具体问题和建议。';
 if(j.kind==='parallel')return '请独立作答。';
 return ''
}
async function branchWork(c,j,ids){
 const queue=ids.map((id,index)=>({id,order:j.kind==='command'?index+1:index})),results=[];
 async function worker(){
  while(isLive(c,j)&&queue.length){
   const {id,order}=queue.shift(),k=slot(c,id),m=member(c,id),code=uid();
   if(typeof runtime31Prepare==='function')runtime31Prepare(c,j,id,code,order);
   try{
    if(!linked.has(k))throw Error('尚未接入');
    const part={...j,plan:[id],pos:0,kind:'parallel',summary:false};
    const prompt=promptFor(c,part,code);
    await write();
    const text=await dispatchTurn31(c,j,id,k,async(valid)=>{
      if(j.origin.attachment)await attachToPage(c,j,k);
      if(!valid())throw Error('[DISPATCH_NOT_SENT] 附件准备后会话已停止、暂停或未接入。');
      return transmit(j,k,prompt,code,(s,v)=>reportTurn(c,j,id,code,s,v))
    },()=>{if(isLive(c,j))setPhase(c,j,'排队等待全局许可')});
    if(!isLive(c,j))return;
    const reply=message(c,id,text,{name:m.name,role:m.role,batch:j.origin.id,turn:markReceived(j.origin,id,code),...(typeof project32ReplyMeta==='function'?project32ReplyMeta(c,j.origin,code):{})});
    if(typeof runtime31Receive==='function')runtime31Receive(c,j,id,code,reply.id,false);
    db.stats[id]=(db.stats[id]||0)+1;results.push(reply);
    if(slots.has(k))slots.get(k).used=Date.now()
   }catch(e){
    if(!isLive(c,j))return;
    j.skipped=true;const failure=deliveryFailure(j.origin,id,code,e);j.origin.delivery[id]=failure.label;
    if(typeof runtime31Fail==='function')runtime31Fail(c,j,id,code,failure);
   }
   j.pos++;refresh(c);await write()
  }
 }
 await Promise.all(Array.from({length:Math.min(4,ids.length)},worker));return results
}
async function parallelRun(c,j){
 j.busy=true;j.parallel=true;setPhase(c,j,'独立回答');
 try{await branchWork(c,j,j.plan);if(isLive(c,j))await endRun(c,'已完成')}
 catch(e){if(isLive(c,j))await endRun(c,'保存异常，请核对网页');error(e.message)}
 finally{j.busy=false}
}
function commanderPlan(c){
 const leader=c.host||c.ids[0];
 return [leader,...c.ids.filter(id=>id!==leader),leader]
}
function suggestTasks(c,text){
 const tasks={};
 for(const line of text.split('\n')){
   const m=line.match(/^\s*(\d{1,2})\s*[|｜]\s*(.{1,360})$/);
   if(!m)continue;
   const id=c.ids[Number(m[1])-1];
   if(id&&id!==(c.host||c.ids[0])&&!tasks[id])tasks[id]=m[2].trim()
 }
 return tasks
}
function approvePlan(c,j){
 if(!isLive(c,j)||!j.approval||j.busy)return;
 const workers=j.plan.slice(1,-1);
 modal('确认本轮分工','<p class="hint">核对每项任务。清空分工可排除该成员，确认后才会并行派发。回答将交给主持人汇总。</p>'+
 workers.map(id=>'<label>'+esc(find(id).name)+'</label><textarea rows="2" maxlength="360" data-task-id="'+id+'">'+esc(j.origin.tasks[id]||'')+'</textarea>').join(''),
 btn('goPlan','确认并分派',null,'primary'));
 act('goPlan',async()=>{
   if(!isLive(c,j)||!j.approval||j.busy)return error('任务已变化。');
   const todo={};
   for(const el of $$('[data-task-id]'))if(workers.includes(el.dataset.taskId)&&el.value.trim())todo[el.dataset.taskId]=el.value.trim();
   const ids=workers.filter(id=>todo[id]);
   if(!ids.length)return error('请至少填写一位成员的分工。');
   const leader=j.plan[0];
   closePop();j.origin.tasks=todo;j.plan=[leader,...ids,leader];j.origin.targets=[leader,...ids];
   if(typeof runtime31Approve==='function')runtime31Approve(c,j,j.plan,todo);
   j.approval=false;j.busy=true;j.parallel=true;j.origin.status='等待回复';setPhase(c,j,'执行分工');
   try{
    await write();
    const done=await branchWork(c,j,ids);
    if(!isLive(c,j))return;
    if(!done.length)return endRun(c,'分工未完成，未汇总');
    j.parallel=false;j.busy=false;j.summary=true;j.attempt=false;
    await pump(c,j)
   }catch(e){if(isLive(c,j))await endRun(c,'分派中断，待核对');throw e}
 })
}
function taskBoard(){
 let rows=typeof history33TopTasks==='function'?history33TopTasks(db.chats,jobs):null;
 if(!rows){
 rows=[];
 for(const c of db.chats){
  for(const p of c.msgs)if(p.author==='me'&&p.targets?.length&&p.epoch===c.epoch){
   const j=jobs.get(c.id);
   rows.push({c,p,j:j?.origin===p?j:null})
  }
 }
 rows.sort((a,b)=>Number(!!b.j)-Number(!!a.j)||b.p.at-a.p.at);
 }
 modal('任务看板','<div class="row"><b class="fill">进行中 '+jobs.size+' · 最近 50 项</b><button id="runRecord31" class="border">运行记录</button><button id="reloadBoard" class="border">刷新</button></div>'+
  (rows.slice(0,50).map(({c,p,j},i)=>'<div class="record taskCard"><div class="row"><b class="fill cut">'+esc(nameOf(c))+'</b><small>'+esc(stamp(p.at))+'</small></div><p>'+esc(p.text.slice(0,140))+'</p>'+
   p.targets.map(id=>'<div class="turnLine"><b>'+esc(find(id)?.name||'原成员')+'</b><span>'+esc(p.delivery?.[id]||'无状态')+'</span></div>'+(p.tasks?.[id]?'<small>'+esc(p.tasks[id])+'</small>':'')).join('')+
   '<div class="row"><span class="fill">'+esc(j?j.phase:messageState(p))+'</span><button class="pale" data-return="'+i+'">查看</button>'+(j?'<button data-end="'+i+'" class="warn">停止</button>':'')+'</div></div>').join('')||'<p>暂无任务。发送消息后可在此查看进度。</p>'));
 act('reloadBoard',taskBoard);
 act('runRecord31',()=>typeof runtime31Board==='function'?runtime31Board():notice('运行记录暂不可用。'));
 $$('[data-return]').forEach(b=>b.onclick=()=>{const {c,p}=rows[+b.dataset.return];closePop();enter(c,p.id)});
 $$('[data-end]').forEach(b=>b.onclick=async()=>{const {c,j}=rows[+b.dataset.end];if(isLive(c,j))await endRun(c,'已停止');taskBoard()})
}
