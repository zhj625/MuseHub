// 3.2 user-owned result cards. No automatic save, send, inference or export.
const artifact32Object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const artifact32Id=x=>typeof x==='string'&&/^[A-F0-9]{12}$/.test(x);
const artifact32Time=x=>Number.isSafeInteger(x)&&x>=0;
const artifact32Statuses=new Set(['draft','needs_revision','accepted']);
const artifact32SourceStates=new Set(['verified','manual','unverifiable','missing','edited']);
function artifact32Assert(ok){if(!ok)throw Error('成果记录格式异常或版本不受支持，已保留原数据。')}
function artifact32Fields(o,fields){artifact32Assert(artifact32Object(o)&&Object.keys(o).every(k=>fields.includes(k)))}
const artifact32Text=(s,max)=>typeof s==='string'&&s.length<=max;
function artifact32Validate(store){
 artifact32Fields(store,['schema','items']);artifact32Assert(store.schema===1&&Array.isArray(store.items));
 const ids=new Set();
 for(const a of store.items){
  artifact32Fields(a,['id','taskId','runId','chatId','originId','epoch','createdAt','updatedAt','revision','status','acceptedAt','goal','goalEvidence','runState','planVersion','steps','contextRefs','historyRisks','conclusion','disputes','nextSteps']);
  artifact32Assert(artifact32Id(a.id)&&!ids.has(a.id)&&[a.taskId,a.runId,a.chatId,a.originId].every(artifact32Id));ids.add(a.id);
  artifact32Assert(artifact32Time(a.epoch)&&artifact32Time(a.createdAt)&&artifact32Time(a.updatedAt)&&a.updatedAt>=a.createdAt&&Number.isSafeInteger(a.revision)&&a.revision>=1&&artifact32Statuses.has(a.status));
  artifact32Assert(a.status==='accepted'?artifact32Time(a.acceptedAt)&&a.acceptedAt>=a.createdAt&&a.acceptedAt<=a.updatedAt:!('acceptedAt'in a));
  artifact32Assert(artifact32Text(a.goal,12000)&&['conclusion','disputes','nextSteps'].every(k=>artifact32Text(a[k],12000))&&artifact32Text(a.runState,40)&&Number.isSafeInteger(a.planVersion)&&a.planVersion>=1);
  const evidence=a.goalEvidence;artifact32Fields(evidence,['availability','text','truncated']);
  artifact32Assert(artifact32SourceStates.has(evidence.availability)&&artifact32Text(evidence.text,12000)&&typeof evidence.truncated==='boolean');
  artifact32Assert(Array.isArray(a.steps)&&a.steps.length>0&&Array.isArray(a.contextRefs)&&Array.isArray(a.historyRisks));
  const steps=new Set(),attempts=new Set();
  for(const s of a.steps){
   artifact32Fields(s,['stepId','accountId','order','planVersion','current','state','attempts']);
   artifact32Assert(artifact32Id(s.stepId)&&!steps.has(s.stepId)&&artifact32Id(s.accountId)&&artifact32Time(s.order)&&Number.isSafeInteger(s.planVersion)&&s.planVersion>=1&&s.planVersion<=a.planVersion&&typeof s.current==='boolean'&&artifact32Text(s.state,40)&&Array.isArray(s.attempts));steps.add(s.stepId);
   for(const q of s.attempts){
    artifact32Fields(q,['attemptId','code','state','delivery','resultId','manualResultId','outputs']);
    artifact32Assert(artifact32Id(q.attemptId)&&!attempts.has(q.attemptId)&&(q.code===null||artifact32Id(q.code))&&artifact32Text(q.state,40)&&['not_sent','unknown','received','manual'].includes(q.delivery)&&(!('resultId'in q)||artifact32Id(q.resultId))&&(!('manualResultId'in q)||artifact32Id(q.manualResultId))&&Array.isArray(q.outputs)&&q.outputs.length<=2);attempts.add(q.attemptId);
    for(const out of q.outputs){
     artifact32Fields(out,['kind','replyId','availability','text','truncated']);
     artifact32Assert(['official','manual'].includes(out.kind)&&artifact32Id(out.replyId)&&artifact32SourceStates.has(out.availability)&&artifact32Text(out.text,12000)&&typeof out.truncated==='boolean');
     artifact32Assert((out.availability==='unverifiable'&&!out.text||out.availability===(out.kind==='official'?'verified':'manual'))&&(out.kind==='official'?out.replyId===q.resultId&&q.delivery==='received':out.replyId===(q.manualResultId||q.resultId)));
    }
   }
  }
  for(const x of a.historyRisks){
   artifact32Fields(x,['runId','stepId','accountId','attemptId','code','kind']);
   artifact32Assert([x.runId,x.stepId,x.accountId].every(artifact32Id)&&(!('attemptId'in x)||artifact32Id(x.attemptId))&&(!('code'in x)||x.code===null||artifact32Id(x.code))&&['unknown','missing','unverifiable'].includes(x.kind));
  }
  for(const x of a.contextRefs){
   artifact32Fields(x,['projectId','projectVersion','itemId','version','source','recipients','at']);
   artifact32Assert([x.projectId,x.itemId].every(artifact32Id)&&Number.isSafeInteger(x.projectVersion)&&x.projectVersion>=1&&Number.isSafeInteger(x.version)&&x.version>=1&&Array.isArray(x.recipients)&&x.recipients.every(artifact32Id)&&artifact32Time(x.at));
   const source=x.source;artifact32Fields(source,['kind','chatId','epoch','messageId']);
   artifact32Assert(source.kind==='manual'?Object.keys(source).length===1:source.kind==='message'&&artifact32Id(source.chatId)&&artifact32Time(source.epoch)&&artifact32Id(source.messageId));
  }
 }
 return store;
}
function artifact32Migrate(o){
 artifact32Assert(artifact32Object(o));
 if(!Object.prototype.hasOwnProperty.call(o,'artifacts32'))o.artifacts32={schema:1,items:[]};
 artifact32Validate(o.artifacts32);return o;
}
// Equal revision with differing content is a divergent local history, not
// an update that may be silently settled by a wall-clock timestamp.
function artifact32Canonical(x){
 if(Array.isArray(x))return '['+x.map(artifact32Canonical).join(',')+']';
 if(artifact32Object(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+artifact32Canonical(x[k])).join(',')+'}';
 return JSON.stringify(x);
}
function artifact32Merge(next,current){
 const a=artifact32Migrate(structuredClone(next)).artifacts32,b=artifact32Migrate(structuredClone(current)).artifacts32;
 const items=a.items.slice(),ids=new Map(items.map((x,i)=>[x.id,i]));
 for(const x of b.items){
  if(!ids.has(x.id)){ids.set(x.id,items.length);items.push(x);continue}
  const i=ids.get(x.id),old=items[i];
  artifact32Assert(['taskId','runId','chatId','originId','epoch','createdAt','goalEvidence','runState','planVersion','steps','contextRefs','historyRisks'].every(k=>JSON.stringify(old[k])===JSON.stringify(x[k])));
  if(x.revision===old.revision)artifact32Assert(artifact32Canonical(x)===artifact32Canonical(old));
  else if(x.revision>old.revision)items[i]=x;
 }
 next.artifacts32=artifact32Validate({schema:1,items});return next;
}
// Exact chat + origin + epoch, including preserved history in the same chat.
// Never scan another chat or borrow a different topic's result.
function artifact32Scope(o,t){
 const chats=(o.chats||[]).filter(c=>c.id===t.chatId);
 if(chats.length!==1)return null;
 const c=chats[0],scopes=[c,...(Array.isArray(c.topics)?c.topics:[])],matches=[];
 for(const scope of scopes){
  if(!Array.isArray(scope.msgs))continue;
  for(const m of scope.msgs)if(m.id===t.originId&&m.author==='me'&&!m.replaced&&(m.epoch??scope.epoch)===t.epoch)matches.push({scope,origin:m});
 }
 return matches.length===1?matches[0]:null;
}
function artifact32Resolve(o,t,r){
 const tasks=(o.taskRuntime31?.tasks||[]).filter(x=>x.id===t.id&&x.chatId===t.chatId&&x.originId===t.originId&&x.epoch===t.epoch);
 if(tasks.length!==1)return null;
 const runs=tasks[0].runs.filter(x=>x.id===r.id);
 return runs.length===1?{task:tasks[0],run:runs[0]}:null;
}
function artifact32Output(scope,t,s,q,kind,replyId){
 if(!scope||!artifact32Id(replyId))return null;
 const rows=scope.scope.msgs.filter(m=>m.id===replyId&&m.author===s.accountId&&m.batch===t.originId&&(m.epoch??scope.scope.epoch)===t.epoch&&!m.replaced&&!m.edited&&typeof m.text==='string');
 if(rows.length!==1)return null;
 const m=rows[0];
 if(kind==='official')return q.delivery==='received'&&q.state==='received'&&artifact32Id(q.code)&&m.turn===q.code?m:null;
 // The audit model supplies the manual result identity; retain an explicit
 // manual marker and match a known code if the reply has one.
 return (m.manualEvidence?.code===q.code||typeof m.status==='string'&&m.status.startsWith('手动录入')&&(!m.manualEvidence||m.manualEvidence.code===q.code))?m:null;
}
function artifact32ContextRefs(scope,t,r){
 const found=[];
 for(const x of Array.isArray(scope?.origin?.project32Contexts)?scope.origin.project32Contexts:[]){
  if(x?.runId!==r.id||x.chatId!==t.chatId||x.epoch!==t.epoch||!Array.isArray(x.refs)||!Array.isArray(x.recipients)||!x.recipients.every(artifact32Id)||!artifact32Time(x.at))continue;
  for(const ref of x.refs){
   if(!ref||![ref.projectId,ref.itemId].every(artifact32Id)||!(Number.isSafeInteger(ref.projectVersion)&&ref.projectVersion>=1&&Number.isSafeInteger(ref.version)&&ref.version>=1))continue;
   const s=ref.source;let source;
   if(s?.kind==='manual')source={kind:'manual'};
   else if(s?.kind==='message'&&artifact32Id(s.chatId)&&artifact32Time(s.epoch)&&artifact32Id(s.messageId))source={kind:'message',chatId:s.chatId,epoch:s.epoch,messageId:s.messageId};
   else continue;
   found.push({projectId:ref.projectId,projectVersion:ref.projectVersion,itemId:ref.itemId,version:ref.version,source,recipients:x.recipients.slice(),at:x.at})
  }
 }
 return found;
}
function artifact32HistoryRisks(t,r,source){
 const rows=[];
 for(const old of t.runs)if(old.id!==r.id){
  const current=new Set(old.plans.at(-1).stepIds);
  for(const s of old.steps){
   const base={runId:old.id,stepId:s.id,accountId:s.accountId};
   if(current.has(s.id)&&!s.attempts.length)rows.push({...base,kind:'missing'});
   for(const q of s.attempts){
    const qref={...base,attemptId:q.id,code:q.code};
    if(q.delivery==='unknown'||['sending','waiting'].includes(q.state))rows.push({...qref,kind:'unknown'});
    else if(q.delivery==='not_sent')rows.push({...qref,kind:'missing'});
    else if(q.delivery==='received'&&!artifact32Output(source,t,s,q,'official',q.resultId))rows.push({...qref,kind:'unverifiable'});
   }
  }
 }
 return rows;
}
function artifact32Build(o,t,r){
 const resolved=artifact32Resolve(o,t,r);if(!resolved)throw Error('运行记录已变化，无法创建成果。');
 t=resolved.task;r=resolved.run;
 const source=artifact32Scope(o,t),goal=typeof source?.origin?.text==='string'?source.origin.text:'',budget={left:240000};
 const clip=text=>{const n=Math.min(text.length,12000,budget.left);budget.left-=n;return {text:text.slice(0,n),truncated:n<text.length}};
 const goalEvidence={availability:source?(source.origin.edited?'edited':'verified'):'unverifiable',...clip(goal)};
 const current=new Set(r.plans.at(-1).stepIds);
 const steps=r.steps.map(s=>({stepId:s.id,accountId:s.accountId,order:s.order,planVersion:s.planVersion,current:current.has(s.id),state:s.state,attempts:s.attempts.map(q=>{
   const outputs=[];
   function capture(kind,replyId){
    if(!artifact32Id(replyId))return;
    const msg=artifact32Output(source,t,s,q,kind,replyId);
    outputs.push({kind,replyId,availability:msg?(kind==='official'?'verified':'manual'):'unverifiable',...clip(msg?.text||'')});
   }
   if(q.delivery==='received')capture('official',q.resultId);
   if(q.manualResultId&&q.manualResultId!==q.resultId)capture('manual',q.manualResultId);
   else if(q.state==='manual_recorded')capture('manual',q.resultId);
   return {attemptId:q.id,code:q.code,state:q.state,delivery:q.delivery,...(q.resultId?{resultId:q.resultId}:{}),...(q.manualResultId?{manualResultId:q.manualResultId}:{}),outputs}
 })}));
 return {taskId:t.id,runId:r.id,chatId:t.chatId,originId:t.originId,epoch:t.epoch,goal:goalEvidence.text,goalEvidence,runState:r.state,planVersion:r.planVersion,steps,contextRefs:artifact32ContextRefs(source,t,r),historyRisks:artifact32HistoryRisks(t,r,source),conclusion:'',disputes:'',nextSteps:''};
}
// Only the caller's explicit Save/Accept button calls this data operation.
function artifact32Save(o,draft,status,at,id){
 artifact32Assert(artifact32Statuses.has(status)&&artifact32Time(at)&&artifact32Id(id));
 const store=artifact32Migrate(o).artifacts32,old=store.items.find(x=>x.id===id);
 if(old)artifact32Assert(['taskId','runId','chatId','originId','epoch','goalEvidence','runState','planVersion','steps','contextRefs','historyRisks'].every(k=>JSON.stringify(old[k])===JSON.stringify(draft[k])));
 const next=structuredClone(draft);delete next.acceptedAt;
 next.id=id;next.createdAt=old?.createdAt??at;next.updatedAt=Math.max(at,old?.updatedAt??0);next.revision=(old?.revision??0)+1;
 next.status=status==='draft'&&old?.status==='accepted'?'needs_revision':status;
 if(next.status==='accepted')next.acceptedAt=next.updatedAt;
 const items=old?store.items.map(x=>x===old?next:x):[...store.items,next];
 artifact32Validate({schema:1,items});
 o.artifacts32={schema:1,items};return next;
}
// Recheck without altering the saved snapshot. Missing/deleted/replaced source
// never turns a stored excerpt into newly verified evidence.
function artifact32Audit(o,a){
 const resolved=artifact32Resolve(o,{id:a.taskId,chatId:a.chatId,originId:a.originId,epoch:a.epoch},{id:a.runId});
 const t=resolved?.task,r=resolved?.run,scope=t&&artifact32Scope(o,t),risks=[],outputs={};
 if(!scope)risks.push('原会话或话题来源缺失、重复或不可核对。已保存文本仅为本地快照。');
 if(r&&['queued','running','paused','awaiting_approval'].includes(r.state))risks.push('运行尚未结束，成果只代表当前快照。');
 if(!r)risks.push('运行记录已缺失，不能核对原发送尝试。');
 if(r){
  const currentSteps=new Set(r.plans.at(-1).stepIds);
  const snapshot=a.steps.map(s=>[s.stepId,s.accountId,s.order,s.planVersion,s.current,s.state,s.attempts.map(q=>[q.attemptId,q.code,q.state,q.delivery,q.resultId??null,q.manualResultId??null])]);
  const live=r.steps.map(s=>[s.id,s.accountId,s.order,s.planVersion,currentSteps.has(s.id),s.state,s.attempts.map(q=>[q.id,q.code,q.state,q.delivery,q.resultId??null,q.manualResultId??null])]);
  if(r.planVersion!==a.planVersion||r.state!==a.runState||JSON.stringify(snapshot)!==JSON.stringify(live)){
   risks.push('仅为保存时快照；运行后续计划、阶段或发送记录已变化。原验收不自动适用于新结果。');
   const known=new Map(a.steps.flatMap(s=>s.attempts.map(q=>[q.attemptId,q])));
   for(const s of r.steps){
    if(currentSteps.has(s.id)&&!s.attempts.length)risks.push('当前运行步骤 '+(s.order+1)+' 尚无派发记录。');
    for(const q of s.attempts)if((q.delivery==='unknown'||['sending','waiting'].includes(q.state))&&(!known.has(q.id)||known.get(q.id).delivery!=='unknown'))risks.push('运行后续新增送达未知：步骤 '+(s.order+1)+' / 尝试 '+q.id+'。')
   }
  }
 }

 const history=[...a.historyRisks,...(r?artifact32HistoryRisks(t,r,scope):[])];
 for(const h of history)risks.push('历史运行 '+h.runId+' / 步骤 '+h.stepId+'：'+(h.kind==='unknown'?'存在送达未知，不能视为未发送。':h.kind==='missing'?'存在未完成派发。':'正式来源不可核对。'));

 if(scope&&a.goalEvidence.availability!=='unverifiable'){
  const v=String(scope.origin.text??'');if(a.goalEvidence.availability==='edited'||scope.origin.edited||(!a.goalEvidence.truncated?v!==a.goalEvidence.text:!v.startsWith(a.goalEvidence.text)))risks.push('原提问已修改或和快照不一致。')
 }
 for(const s of a.steps){
  const step=r?.steps.find(x=>x.id===s.stepId&&x.accountId===s.accountId&&x.order===s.order&&x.planVersion===s.planVersion);
  if(s.current&&!s.attempts.length)risks.push('步骤 '+(s.order+1)+' 尚无发送尝试。');
  for(const q of s.attempts){
   if(q.delivery==='unknown'||['sending','waiting'].includes(q.state))risks.push('步骤 '+(s.order+1)+' 送达未知；请先核对，不代表未发送。');
   else if(q.delivery==='not_sent')risks.push('步骤 '+(s.order+1)+' 未派发或未收到正式回复。');
   else if(q.delivery==='manual')risks.push('步骤 '+(s.order+1)+' 只有手工证据，不代表确认送达。');
   const attempt=step?.attempts.find(x=>x.id===q.attemptId&&x.code===q.code);
   if(!q.outputs.length&&q.delivery==='received')risks.push('步骤 '+(s.order+1)+' 缺少正式回复来源。');
   for(const out of q.outputs){
    const idMatches=attempt&&(out.kind==='official'?attempt.resultId===out.replyId:(attempt.manualResultId||attempt.resultId)===out.replyId);
    const msg=idMatches&&artifact32Output(scope,t,step,attempt,out.kind,out.replyId);
    const same=msg&&out.availability!=='unverifiable'&&(out.truncated?msg.text.startsWith(out.text):msg.text===out.text);
    const state=same?(out.kind==='official'?'verified':'manual'):'unverifiable';
    outputs[q.attemptId+':'+out.replyId+':'+out.kind]=state;
    if(state==='unverifiable')risks.push('步骤 '+(s.order+1)+' 的回复 '+out.replyId+' 原来源不可核对。');
    if(out.kind==='manual')risks.push('步骤 '+(s.order+1)+' 有手动录入内容，不等同正式回执。');
    if(out.truncated)risks.push('步骤 '+(s.order+1)+' 仅保存部分回复文字。');
   }
  }
 }
 if(a.contextRefs.length&&scope){
  const current=artifact32ContextRefs(scope,t,r||{id:a.runId});
  if(a.contextRefs.some(x=>!current.some(y=>JSON.stringify(x)===JSON.stringify(y))))risks.push('有项目资料引用记录已不在原来源中。')
 }
 return {risks:[...new Set(risks)],outputs,sourceAvailable:!!scope&&!!r};
}
const artifact32Words={draft:'草稿',needs_revision:'待修改',accepted:'用户已验收快照',verified:'正式回执已核对',manual:'手动证据（非送达确认）',unverifiable:'原来源不可核对',unknown:'送达未知',not_sent:'未发送',received:'已记录正式回复',manual_recorded:'手工录入',queued:'排队中',running:'进行中',paused:'已暂停',awaiting_approval:'待确认分工',completed:'完成',partial:'部分完成',failed:'失败',stopped:'已停止',needs_review:'待核对',prepared:'已准备',sending:'发送意图',waiting:'等待回复',skipped:'已跳过',not_dispatched:'未派发',superseded:'已替换'};
function artifact32Markdown(o,a){
 const v=artifact32Audit(o,a),w=x=>artifact32Words[x]||x,block=s=>String(s||'（空）').split(/\r?\n/).map(x=>'    '+x).join('\n');
 const lines=['# MuseHub 任务成果','状态：'+w(a.status||'draft')+'（仅用户验收，不代表发送全部确认）','运行：'+a.runId+' · '+w(a.runState),'来源：'+a.chatId+' / '+a.originId+' / '+a.epoch,'## 用户编辑目标'+(a.goal!==a.goalEvidence.text?'（已改写，不是原提问）':''),block(a.goal),'## 原任务提问（保存时快照）'+(a.goalEvidence.truncated?'（摘录）':''),block(a.goalEvidence.text||'原来源不可核对'),'## 分步输出'];
 for(const s of a.steps){
  lines.push('### 步骤 '+(s.order+1)+' · '+s.accountId+' · v'+s.planVersion+(s.current?'':'（历史计划）')+' · '+w(s.state));
  for(const q of s.attempts){
   lines.push('尝试 '+q.attemptId+' · '+w(q.delivery)+' · code '+(q.code||'无'));
   for(const out of q.outputs)lines.push('回复 '+out.replyId+' · '+w(v.outputs[q.attemptId+':'+out.replyId+':'+out.kind])+(out.truncated?'（摘录）':''),block(out.text));
  }
 }
 lines.push('## 未完成及来源风险',...(v.risks.length?v.risks.map(x=>'- '+x):['- 当前快照无已知来源风险（不代表独立真实性验证）。']),'## 项目资料版本引用',...a.contextRefs.map(x=>'- '+x.projectId+' v'+x.projectVersion+' / '+x.itemId+' v'+x.version+'；来源 '+x.source.kind+(x.source.messageId?' '+x.source.chatId+'/'+x.source.epoch+'/'+x.source.messageId:'')+'；获准接收范围（不代表实际派发或收到） '+x.recipients.join(', ')),'## 结论',block(a.conclusion),'## 争议或待核实',block(a.disputes),'## 下一步建议',block(a.nextSteps));
 return lines.join('\n\n')
}
function artifact32FromRun(task,run){return artifact32Editor(artifact32Build(db,task,run))}
function artifact32Editor(draft){
 const d=structuredClone(draft),review=artifact32Audit(db,d),w=x=>esc(artifact32Words[x]||x);
 const field=(id,label,value)=>'<label>'+label+'</label><textarea id="'+id+'" maxlength="12000" rows="4">'+esc(value)+'</textarea>';
 const html='<p class="hint">这是本地成果草稿或已保存快照。来源每次重新核对；旧文字不会被冒充当前回复。保存或验收才写入成果中心；验收只代表你的判断。</p><p>运行 '+esc(d.runId)+' · '+w(d.runState)+' · '+w(d.status||'draft')+'</p>'+
  field('artifact32Goal','用户编辑目标'+(d.goal!==d.goalEvidence.text?'（已改写）':''),d.goal)+'<details><summary>原任务提问（保存时快照，不等于编辑后的目标）'+(d.goalEvidence.truncated?' · 摘录':'')+'</summary><pre class="txt" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(d.goalEvidence.text||'原来源不可核对')+'</pre></details><h3>分步来源及输出</h3>'+
  d.steps.map(s=>'<details><summary>步骤 '+(s.order+1)+' · '+esc(find(s.accountId)?.name||s.accountId)+' · v'+s.planVersion+(s.current?'':'（历史计划）')+' · '+w(s.state)+'</summary>'+
   (s.attempts.map(q=>'<p>'+esc(q.attemptId)+' · '+w(q.delivery)+' · code '+esc(q.code||'无')+'</p>'+q.outputs.map(out=>'<div class="record"><small>回复 '+esc(out.replyId)+' · '+w(review.outputs[q.attemptId+':'+out.replyId+':'+out.kind])+(out.truncated?'（摘录）':'')+'</small><pre class="txt" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(out.text||'原来源不可核对')+'</pre></div>').join('')).join('')||'<small>无发送尝试</small>')+'</details>').join('')+
  '<h3>未完成及来源风险</h3>'+ (review.risks.length?review.risks.map(x=>'<p class="missingReplies">'+esc(x)+'</p>').join(''):'<p>当前快照无已知来源风险。</p>')+
  '<h3>项目资料版本引用 · '+d.contextRefs.length+'</h3>'+d.contextRefs.map(x=>'<small>'+esc(x.projectId+' v'+x.projectVersion+' / '+x.itemId+' v'+x.version+' · '+x.source.kind+' · 获准接收范围（不代表实际派发或收到）：'+x.recipients.join(', '))+'</small><br>').join('')+
  field('artifact32Conclusion','结论（由你编辑）',d.conclusion)+field('artifact32Disputes','争议或待核实',d.disputes)+field('artifact32Next','下一步建议',d.nextSteps)+
  '<button class="border" id="artifact32ExportPreview">预览明文 Markdown</button>';
 modal('任务成果',html,btn('artifact32Save','保存草稿',null,'border')+btn('artifact32Revise','待修改',null,'border')+btn('artifact32Accept','保存并验收',null,'primary'));
 const edited=()=>{
  const v={...d,goal:$('#artifact32Goal').value,conclusion:$('#artifact32Conclusion').value,disputes:$('#artifact32Disputes').value,nextSteps:$('#artifact32Next').value};
  if(d.status==='accepted'&&['goal','conclusion','disputes','nextSteps'].some(k=>v[k]!==d[k])){v.status='needs_revision';delete v.acceptedAt}
  return v;
 };
 let saving=false;
 async function persist(status){
  if(saving)return;
  const old=db.artifacts32,latest=old?.items?.find(x=>x.id===d.id);
  if(d.id&&(!latest||latest.revision!==d.revision))return error('成果已变化，请重新打开。');
  let id=d.id;if(!id)do{id=uid()}while(old?.items?.some(x=>x.id===id));
  saving=true;let next;
  try{next=artifact32Save(db,edited(),status,Date.now(),id);await write()}catch(e){if(old===undefined)delete db.artifacts32;else db.artifacts32=old;throw e}finally{saving=false}
  notice(status==='accepted'?'已保存用户验收记录':'成果已保存');return artifact32Editor(next)
 }
 act('artifact32Save',()=>persist('draft'));act('artifact32Revise',()=>persist('needs_revision'));act('artifact32Accept',()=>persist('accepted'));
 act('artifact32ExportPreview',()=>{
  const v=edited(),md=artifact32Markdown(db,v);
  modal('明文 Markdown 导出预览','<p class="hint">文件可能含任务原文、回复和来源编号。只在本机选择文件位置后保存；取消不保存成果，不发外部。</p><textarea id="artifact32PlainPreview" readonly rows="16">'+esc(md)+'</textarea>',btn('artifact32ExportBack','返回编辑',null,'border')+btn('artifact32Export','选择本机位置导出',null,'primary'));
  act('artifact32ExportBack',()=>artifact32Editor(v));act('artifact32Export',async()=>{const ok=await call('export',{text:md});notice(ok?'已导出本机 Markdown':'已取消导出')});
 });
 return d;
}
function artifact32Center(){
 const rows=(db.artifacts32?.items||[]).slice().sort((a,b)=>b.updatedAt-a.updatedAt);
 modal('成果中心','<p class="hint">这里仅保存你主动创建的成果；未保存的预览不会出现。原来源删除后，已保存快照保留但不可核对。</p>'+
 (rows.map((a,i)=>'<div class="record"><b>'+esc(a.goal.slice(0,140)||'未命名成果')+'</b><p>'+esc(artifact32Words[a.status])+' · 修订 '+a.revision+' · '+(artifact32Audit(db,a).sourceAvailable?'原来源在本机':'原来源不可核对')+'</p><button class="pale" data-artifact32-open="'+i+'">查看成果</button></div>').join('')||'<p>暂无已保存成果。请从任务运行记录手动创建。</p>')+
 '<button class="border" id="artifact32Runs">返回任务运行记录</button>');
 $$('[data-artifact32-open]').forEach(b=>b.onclick=()=>artifact32Editor(rows[+b.dataset.artifact32Open]));
 act('artifact32Runs',()=>typeof runtime31Board==='function'&&runtime31Board());
}
if(typeof module==='object'&&module.exports)module.exports={artifact32Validate,artifact32Migrate,artifact32Merge,artifact32Build,artifact32Save,artifact32Audit,artifact32Markdown,artifact32Scope};
