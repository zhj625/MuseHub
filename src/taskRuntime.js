// 3.1 audit model. Metadata only; caller owns the existing durable write boundary.
const runtime31Live=new WeakMap();
// Store identity changes on load/restore. Only the validated live store is indexed.
const runtime31Indexes=new WeakMap();
const runtime31RunStates=new Set(['queued','running','paused','awaiting_approval','completed','partial','failed','stopped','needs_review']);
const runtime31StepStates=new Set(['queued','prepared','sending','waiting','received','manual_recorded','failed','skipped','not_dispatched','superseded','needs_review']);
const runtime31AttemptStates=new Set([...runtime31StepStates].filter(s=>s!=='queued'&&s!=='superseded'));
const runtime31Deliveries=new Set(['not_sent','unknown','received','manual']);
const runtime31Reasons=new Set(['completed','stopped','time_limit','failed','interrupted','review']);
const runtime31Kinds=new Set(['command','parallel','review','smart','all','free','only','round','lead','debate','vote']);
const runtime31Active=new Set(['queued','running','paused','awaiting_approval']);
const runtime31StepActive=new Set(['queued','prepared','sending','waiting']);
const runtime31Id=x=>typeof x==='string'&&/^[A-F0-9]{12}$/.test(x);
const runtime31Time=x=>Number.isSafeInteger(x)&&x>=0;
const runtime31Object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function runtime31Assert(ok){if(!ok)throw Error('任务运行记录格式异常或版本不受支持，已保留原数据。')}
function runtime31Fields(x,names){runtime31Assert(runtime31Object(x)&&Object.keys(x).every(k=>names.includes(k)))}
function runtime31Identity(t,c,p){return t.chatId===c.id&&t.originId===p.id&&t.epoch===(p.epoch??c.epoch??0)}
const runtime31Key=(c,p)=>[c.id,p.id,p.epoch??c.epoch??0].join(':');
function runtime31Validate(store){
 runtime31Fields(store,['schema','tasks']);runtime31Assert(store.schema===1&&Array.isArray(store.tasks));
 const made=new Set(),origins=new Set();
 const identity=id=>{runtime31Assert(runtime31Id(id)&&!made.has(id));made.add(id)};
 for(const t of store.tasks){
  runtime31Fields(t,['id','chatId','originId','epoch','createdAt','runs']);identity(t.id);
  runtime31Assert(runtime31Id(t.chatId)&&runtime31Id(t.originId)&&runtime31Time(t.epoch)&&runtime31Time(t.createdAt)&&Array.isArray(t.runs)&&t.runs.length>0);
  const origin=[t.chatId,t.originId,t.epoch].join(':');runtime31Assert(!origins.has(origin));origins.add(origin);
  const codes=new Set();
  for(const r of t.runs){
   runtime31Fields(r,['id','kind','createdAt','updatedAt','state','endedAt','reason','planVersion','plans','steps']);identity(r.id);
   runtime31Assert(runtime31Kinds.has(r.kind)&&runtime31Time(r.createdAt)&&runtime31Time(r.updatedAt)&&runtime31RunStates.has(r.state)&&(!('endedAt'in r)||runtime31Time(r.endedAt))&&(!('reason'in r)||runtime31Reasons.has(r.reason))&&Array.isArray(r.plans)&&r.plans.length>0&&r.planVersion===r.plans.length&&Array.isArray(r.steps));
   const ids=new Map();
   for(const s of r.steps){
    runtime31Fields(s,['id','accountId','order','planVersion','createdAt','updatedAt','state','attempts']);identity(s.id);
    runtime31Assert(runtime31Id(s.accountId)&&runtime31Time(s.order)&&Number.isInteger(s.planVersion)&&s.planVersion>=1&&s.planVersion<=r.planVersion&&runtime31Time(s.createdAt)&&runtime31Time(s.updatedAt)&&runtime31StepStates.has(s.state)&&Array.isArray(s.attempts));ids.set(s.id,s);
    for(const a of s.attempts){
     runtime31Fields(a,['id','code','createdAt','updatedAt','state','delivery','resultId','manual','manualResultId']);identity(a.id);
     runtime31Assert((a.code===null||runtime31Id(a.code))&&runtime31Time(a.createdAt)&&runtime31Time(a.updatedAt)&&runtime31AttemptStates.has(a.state)&&runtime31Deliveries.has(a.delivery)&&(!('resultId'in a)||runtime31Id(a.resultId))&&(!('manual'in a)||typeof a.manual==='boolean')&&(!('manualResultId'in a)||runtime31Id(a.manualResultId)));
     if(a.code!==null){runtime31Assert(!codes.has(a.code));codes.add(a.code)}
     if(a.state==='received')runtime31Assert(a.delivery==='received'&&runtime31Id(a.resultId));
     if(a.state==='manual_recorded')runtime31Assert(a.manual===true&&runtime31Id(a.resultId));
     if(a.delivery==='received')runtime31Assert(a.state==='received');
    }
   }
   const used=new Set();
   for(let i=0;i<r.plans.length;i++){
    const v=r.plans[i];runtime31Fields(v,['version','at','stepIds','approved','approvedAt']);
    runtime31Assert(!('approved'in v)&&!('approvedAt'in v)||v.approved===true&&runtime31Time(v.approvedAt));
    runtime31Assert(v.version===i+1&&runtime31Time(v.at)&&Array.isArray(v.stepIds)&&v.stepIds.length>0&&new Set(v.stepIds).size===v.stepIds.length);
    for(let n=0;n<v.stepIds.length;n++){const s=ids.get(v.stepIds[n]);runtime31Assert(s&&s.order===n&&s.planVersion<=v.version);used.add(s.id)}
   }
   for(const s of r.steps)runtime31Assert(used.has(s.id)&&r.plans[s.planVersion-1].stepIds[s.order]===s.id);
  }
 }
 return store;
}
function runtime31Index(store){
 let index=runtime31Indexes.get(store);if(index)return index;
 index={origins:new Map(),ids:new Set(),codes:new Map()};
 for(const t of store.tasks){index.origins.set([t.chatId,t.originId,t.epoch].join(':'),t);index.ids.add(t.id);const codes=new Set();index.codes.set(t.id,codes);
  for(const r of t.runs){index.ids.add(r.id);for(const s of r.steps){index.ids.add(s.id);for(const a of s.attempts){index.ids.add(a.id);if(a.code!==null)codes.add(a.code)}}}
 }runtime31Indexes.set(store,index);return index;
}
function runtime31Store(o,live=false){
 if(!Object.prototype.hasOwnProperty.call(o,'taskRuntime31'))o.taskRuntime31={schema:1,tasks:[]};
 const store=o.taskRuntime31;
 if(!live||!runtime31Indexes.has(store)){runtime31Validate(store);runtime31Indexes.delete(store);runtime31Index(store)}
 return store;
}
function runtime31FreshId(){const index=runtime31Index(db.taskRuntime31);let id;do{id=uid()}while(index.ids.has(id));index.ids.add(id);return id}
function runtime31Bump(r,s,a){const now=Date.now();r.updatedAt=now;if(s)s.updatedAt=now;if(a)a.updatedAt=now}
function runtime31CloseStep(r,s,unfinished='not_dispatched'){
 for(const a of s.attempts){
  if(runtime31StepActive.has(a.state)){
   a.state=a.delivery==='unknown'?'needs_review':'not_dispatched';runtime31Bump(r,s,a)
  }
 }
 if(runtime31StepActive.has(s.state)||s.state==='needs_review'){
  const uncertain=s.attempts.some(a=>a.delivery==='unknown');
  const answered=s.attempts.some(a=>a.state==='received'||a.state==='manual_recorded');
  s.state=answered?(s.attempts.some(a=>a.state==='received')?'received':'manual_recorded'):uncertain?'needs_review':unfinished;runtime31Bump(r,s);
 }
}
function runtime31Migrate(o){
 const store=runtime31Store(o);
 for(const t of store.tasks)for(const r of t.runs){
  const live=runtime31Active.has(r.state);
  for(const s of r.steps)if(runtime31StepActive.has(s.state)||s.attempts.some(a=>runtime31StepActive.has(a.state)))runtime31CloseStep(r,s);
  if(live){r.state='needs_review';r.reason='interrupted';r.endedAt=Date.now();runtime31Bump(r)}
 }
 return o;
}
function runtime31CurrentSteps(r){const index=new Map(r.steps.map(s=>[s.id,s]));return r.plans.at(-1).stepIds.map(id=>index.get(id))}
function runtime31NewStep(r,id,order,version){
 const now=Date.now(),s={id:runtime31FreshId(),accountId:id,order,planVersion:version,createdAt:now,updatedAt:now,state:'queued',attempts:[]};r.steps.push(s);return s
}
function runtime31SyncPlan(r,plan,force=false){
 runtime31Assert(Array.isArray(plan)&&plan.length>0&&plan.every(runtime31Id));
 const old=r.plans.length?runtime31CurrentSteps(r):[],same=old.length===plan.length&&plan.every((id,i)=>old[i].accountId===id);
 if(same&&!force)return;
 const version=r.plans.length+1,steps=[],now=Date.now();
 let prefix=true;
 for(let i=0;i<plan.length;i++){
  if(prefix&&old[i]?.accountId===plan[i])steps.push(old[i]);else{prefix=false;steps.push(runtime31NewStep(r,plan[i],i,version))}
 }
 const kept=new Set(steps.map(s=>s.id));
 for(const s of old)if(!kept.has(s.id))runtime31CloseStep(r,s,'superseded');
 r.planVersion=version;r.plans.push({version,at:now,stepIds:steps.map(s=>s.id),...(force?{approved:true,approvedAt:now}:{})});runtime31Bump(r);
}
function runtime31Start(c,j){
 if(!c||!j?.origin||!Array.isArray(j.plan)||!j.plan.length)return;
 const store=runtime31Store(db,true),index=runtime31Index(store);
 if(runtime31Live.get(j)?.store===store)return runtime31Live.get(j).run;
 const epoch=j.origin.epoch??c.epoch??0;
 runtime31Assert(runtime31Id(c.id)&&runtime31Id(j.origin.id)&&runtime31Time(epoch)&&j.plan.every(runtime31Id));
 const key=runtime31Key(c,j.origin);let task=index.origins.get(key);
 const now=Date.now();
 if(!task){task={id:runtime31FreshId(),chatId:c.id,originId:j.origin.id,epoch,createdAt:now,runs:[]};store.tasks.push(task);index.origins.set(key,task);index.codes.set(task.id,new Set())}
 const run={id:runtime31FreshId(),kind:runtime31Kinds.has(j.kind)?j.kind:'only',createdAt:now,updatedAt:now,state:'queued',planVersion:0,plans:[],steps:[]};
 task.runs.push(run);runtime31SyncPlan(run,j.plan);runtime31Live.set(j,{store,task,run});return run;
}
function runtime31Lookup(c,j){
 const ref=j&&runtime31Live.get(j);
 return ref&&ref.store===db.taskRuntime31&&runtime31Identity(ref.task,c,j.origin)?ref.run:null
}
function runtime31ByCode(r,id,code){
 if(!runtime31Id(code))return null;
 for(const s of r.steps)if(s.accountId===id){const a=s.attempts.find(a=>a.code===code);if(a)return {s,a}}
 return null;
}
function runtime31Prepare(c,j,id,code,order){
 const r=runtime31Lookup(c,j);if(!r)return;
 runtime31Assert(runtime31Id(code)&&Number.isInteger(order)&&order>=0&&j.plan[order]===id);
 runtime31SyncPlan(r,j.plan);
 const s=runtime31CurrentSteps(r)[order],old=runtime31ByCode(r,id,code);
 if(old){runtime31Assert(old.s===s);return old.a}
 const ref=runtime31Live.get(j),codes=runtime31Index(ref.store).codes.get(ref.task.id);
 runtime31Assert(!codes.has(code));codes.add(code);
 const now=Date.now(),a={id:runtime31FreshId(),code,createdAt:now,updatedAt:now,state:'prepared',delivery:'not_sent'};
 s.attempts.push(a);s.state='prepared';r.state='running';runtime31Bump(r,s,a);return a
}
function runtime31Phase(c,j,id,code,phase){
 const r=runtime31Lookup(c,j);if(!r)return;
 const hit=runtime31ByCode(r,id,code);
 if(!hit){if(phase==='正在发送')throw Error('缺少本轮运行记录，已阻止发送。');return}
 const {s,a}=hit;
 if(phase==='正在发送'){
  if(a.state!=='prepared'||a.delivery!=='not_sent')throw Error('本次发送尝试已使用或待核对，已阻止重复派发。');
  a.state='sending';a.delivery='unknown';s.state='sending'
 }else if(phase==='等待回复'||phase==='生成中'){
  if(!runtime31StepActive.has(a.state))return;
  if(a.delivery!=='unknown')return;
  if(a.state==='waiting')return;
  a.state='waiting';s.state='waiting'
 }else return;
 runtime31Bump(r,s,a);
}
function runtime31Fail(c,j,id,code,failure){
 const r=runtime31Lookup(c,j);if(!r)return;
 const hit=runtime31ByCode(r,id,code);if(!hit)return;
 const {s,a}=hit;
 if(a.state==='received'||a.state==='manual_recorded'||a.state==='skipped')return;
 if(failure?.notSent===true)a.delivery='not_sent';
 else if(failure?.unknown===true||a.delivery==='unknown')a.delivery='unknown';
 else a.delivery='not_sent';
 a.state=s.state=a.delivery==='unknown'?'needs_review':'failed';runtime31Bump(r,s,a)
}
function runtime31Receive(c,j,id,code,replyId,manual=false){
 const r=runtime31Lookup(c,j);if(!r)return;
 runtime31Assert(runtime31Id(replyId));
 let hit=runtime31ByCode(r,id,code);
 if(!hit&&manual){
  runtime31SyncPlan(r,j.plan);
  const s=runtime31CurrentSteps(r)[j.pos];
  if(!s||s.accountId!==id)return;
  const now=Date.now(),a={id:runtime31FreshId(),code:null,createdAt:now,updatedAt:now,state:'prepared',delivery:'not_sent'};
  s.attempts.push(a);hit={s,a}
 }
 if(!hit)return;
 const {s,a}=hit;
 if(a.resultId){runtime31Assert(a.resultId===replyId);return}
 a.resultId=replyId;a.manual=!!manual;
 if(manual){a.state='manual_recorded';if(a.delivery!=='unknown')a.delivery='manual'}
 else {a.state='received';a.delivery='received'}
 s.state=a.state;runtime31Bump(r,s,a);
 if(j.kind==='command'&&j.pos===0)r.state='awaiting_approval';
}
function runtime31Outcome(r,reason){
 const steps=runtime31CurrentSteps(r),ok=s=>s.state==='received'||s.state==='manual_recorded',answers=steps.filter(ok).length;
 if(answers===steps.length)return 'completed';
 if(answers)return 'partial';
 if(steps.some(s=>s.state==='needs_review')||r.steps.some(s=>s.attempts.some(a=>a.delivery==='unknown')))return 'needs_review';
 return reason==='stopped'||reason==='time_limit'?'stopped':'failed';
}
function runtime31Recovered(c,p,id,code,replyId){
 if(!runtime31Id(code)||!runtime31Id(replyId)||!db.taskRuntime31)return;
 const task=runtime31Index(runtime31Store(db,true)).origins.get(runtime31Key(c,p));if(!task)return;
 for(const r of task.runs){
  const hit=runtime31ByCode(r,id,code);if(!hit)continue;
  const {s,a}=hit;
  if(a.resultId&&a.state==='received'){runtime31Assert(a.resultId===replyId);return}
  if(a.state==='manual_recorded'&&a.resultId){a.manualResultId=a.resultId;}
  else if(a.resultId)runtime31Assert(a.resultId===replyId);
  a.resultId=replyId;a.manual=!!a.manualResultId;a.state='received';a.delivery='received';s.state='received';runtime31Bump(r,s,a);
  if(!runtime31Active.has(r.state))r.state=runtime31Outcome(r,r.reason);
  return;
 }
}
// Used before an explicit retry: audit evidence outlives the restored/deleted message history.
function runtime31Hazard(c,p,accountId){
 if(!c||!p||!db.taskRuntime31)return false;
 const task=runtime31Index(runtime31Store(db,true)).origins.get(runtime31Key(c,p));if(!task)return false;
 const epoch=p.epoch??c.epoch??0;
 for(const r of task.runs)for(const s of r.steps)if(s.accountId===accountId)for(const a of s.attempts){
  if(a.delivery==='unknown'||['sending','waiting'].includes(a.state))return true;
  if(a.delivery==='received'&&!(c.msgs||[]).some(m=>m.id===a.resultId&&m.author===accountId&&m.batch===p.id&&(m.epoch??c.epoch??0)===epoch&&m.turn===a.code))return true;
 }
 return false;
}
function runtime31Approve(c,j,plan,tasks){
 const r=runtime31Lookup(c,j);if(!r)return;
 runtime31SyncPlan(r,plan,true);r.state='running';runtime31Bump(r);
}
function runtime31Pause(c,j,paused){
 const r=runtime31Lookup(c,j);if(!r)return;
 r.state=paused?'paused':'running';runtime31Bump(r)
}
function runtime31Skip(c,j,id,order){
 const r=runtime31Lookup(c,j);if(!r)return;
 runtime31SyncPlan(r,j.plan);
 const s=runtime31CurrentSteps(r)[order];if(!s||s.accountId!==id)return;
 runtime31CloseStep(r,s,'skipped');
 if(s.state!=='received'&&s.state!=='manual_recorded'&&s.state!=='needs_review')s.state='skipped';
 runtime31Bump(r,s)
}
function runtime31End(c,j,reason){
 const r=runtime31Lookup(c,j);if(!r)return;
 if(j.plan?.length)runtime31SyncPlan(r,j.plan);
 const why=reason==='已完成'?'completed':/停止|中止/.test(reason||'')?'stopped':/时间上限/.test(reason||'')?'time_limit':/核对|中断/.test(reason||'')?'review':'failed';
 for(const s of r.steps)runtime31CloseStep(r,s);
 r.reason=why;r.state=runtime31Outcome(r,why);r.endedAt=Date.now();runtime31Bump(r);return r
}
// Restoring older local history must never discard a newer audit receipt. It never creates/live-dispatches a job.
function runtime31MergeHistory(next,current){
 // Validate persisted timestamps before restart reconciliation; migration itself changes update times.
 const incoming=runtime31Store(structuredClone(next));
 const latest=runtime31Store(structuredClone(current));
 const immutable=(a,b,keys)=>{for(const k of keys)runtime31Assert(JSON.stringify(a[k])===JSON.stringify(b[k]))};
 const union=(a,b,merge)=>{
  const rows=a.slice(),by=new Map(rows.map(x=>[x.id,x]));
  for(const x of b){if(by.has(x.id)){const old=by.get(x.id),v=merge(old,x);rows[rows.indexOf(old)]=v;by.set(x.id,v)}else{rows.push(x);by.set(x.id,x)}}
  return rows;
 };
 const strongest=a=>a.delivery==='received'?5:a.state==='manual_recorded'?4:a.delivery==='unknown'?3:a.state==='failed'?2:1;
 const mergeAttempt=(a,b)=>{
  immutable(a,b,['id','code','createdAt']);
  const preferred=strongest(a)>strongest(b)?a:strongest(b)>strongest(a)?b:b.updatedAt>=a.updatedAt?b:a,other=preferred===a?b:a;
  if(a.resultId&&b.resultId&&a.resultId!==b.resultId)runtime31Assert(preferred.state==='received'&&other.state==='manual_recorded');
  const manualIds=[a.manualResultId,b.manualResultId,a.state==='manual_recorded'?a.resultId:null,b.state==='manual_recorded'?b.resultId:null].filter(Boolean);
  runtime31Assert(new Set(manualIds).size<=1);
  return preferred.state==='received'&&manualIds.length?{...preferred,manual:true,manualResultId:manualIds[0]}:preferred;
 };
 const mergeStep=(a,b)=>{
  immutable(a,b,['id','accountId','order','planVersion','createdAt']);
  const s={...(b.updatedAt>=a.updatedAt?b:a),attempts:union(a.attempts,b.attempts,mergeAttempt)};
  if(s.attempts.some(a=>a.state==='received'))s.state='received';
  else if(s.attempts.some(a=>a.state==='manual_recorded'))s.state='manual_recorded';
  else if(s.attempts.some(a=>a.delivery==='unknown'))s.state='needs_review';
  return s;
 };
 const mergeRun=(a,b)=>{
  immutable(a,b,['id','createdAt','kind']);
  const plans=a.plans.length>=b.plans.length?a.plans:b.plans,other=plans===a.plans?b.plans:a.plans;
  for(let i=0;i<other.length;i++)immutable(plans[i],other[i],['version','at','stepIds','approved','approvedAt']);
  const r={...(b.updatedAt>=a.updatedAt?b:a),plans,planVersion:plans.length,steps:union(a.steps,b.steps,mergeStep)};
  const outcome=runtime31Outcome(r,r.reason);
  if(outcome==='completed'){r.state='completed';r.reason='completed';r.endedAt=r.endedAt??r.updatedAt;}
  else if(!runtime31Active.has(r.state)&&r.state!=='needs_review')r.state=outcome;
  return r;
 };
 const mergeTask=(a,b)=>{immutable(a,b,['id','chatId','originId','epoch','createdAt']);return {...b,runs:union(a.runs,b.runs,mergeRun)}};
 const merged={schema:1,tasks:union(incoming.tasks,latest.tasks,mergeTask)};
 runtime31Validate(merged);
 const reconciled=runtime31Migrate({taskRuntime31:merged});next.taskRuntime31=reconciled.taskRuntime31;return next;
}
function runtime31Board(){
 const rows=[];
 for(const t of db.taskRuntime31?.tasks||[])for(const r of t.runs)rows.push({t,r});
 rows.sort((a,b)=>b.r.createdAt-a.r.createdAt);
 const words={queued:'排队中',running:'进行中',paused:'已暂停',awaiting_approval:'待确认分工',completed:'已完成',partial:'部分完成',failed:'失败',stopped:'已停止',needs_review:'待核对',prepared:'已准备',sending:'发送意图已记录',waiting:'等待回复',received:'已记录回复',manual_recorded:'手动录入',skipped:'已跳过',not_dispatched:'未派发',superseded:'计划已替换',not_sent:'未发送',unknown:'送达未知',manual:'手动核对'};
 const fmt=x=>esc(words[x]||x),hasOrigin=t=>{const c=byId(t.chatId);return c&&c.epoch===t.epoch&&c.msgs.some(p=>p.id===t.originId&&(p.epoch??c.epoch)===t.epoch)?c:null};
 const pageSize=20;
 const paint=(page=0)=>{
  const first=page*pageSize,shown=rows.slice(first,first+pageSize);
  modal('任务运行记录','<p class="hint">只查看本地运行元数据，不会发送、重试或调度任何消息。送达未知请先核对原对话。</p><div class="row"><b class="fill">全部 '+rows.length+' 次运行 · 第 '+(page+1)+' / '+Math.max(1,Math.ceil(rows.length/pageSize))+' 页</b><button class="border" id="artifact32Center">成果中心</button></div>'+
  (shown.map(({t,r},i)=>{
   const c=hasOrigin(t),status=fmt(r.state),countUnknown=run=>run.steps.reduce((n,s)=>n+s.attempts.filter(a=>a.delivery==='unknown'||['sending','waiting'].includes(a.state)).length,0),unknown=countUnknown(r),historyUnknown=t.runs.reduce((n,run)=>n+countUnknown(run),0);
   return '<div class="record taskCard"><div class="row"><b class="fill">'+esc(c?nameOf(c):'原会话不可核对')+'</b><small>'+esc(stamp(r.createdAt))+'</small></div><p>运行 '+esc(r.id)+' · '+status+' · 计划 v'+r.planVersion+'</p>'+(historyUnknown?'<p class="missingReplies"><b>待核对：此任务全部历史发送尝试 '+historyUnknown+' 次送达未知（本次运行 '+unknown+' 次）。</b> 即使本轮已记录回复，也不能确认这些发送结果。</p>':'')+
    r.steps.map(s=>'<details><summary>'+esc(find(s.accountId)?.name||'原成员 '+s.accountId)+' · 第 '+(s.order+1)+' 步 · v'+s.planVersion+' · '+fmt(s.state)+'</summary>'+
      (s.attempts.map(a=>'<small>'+esc(a.id)+' · '+fmt(a.state)+' · '+fmt(a.delivery)+(a.resultId?' · 回复 '+esc(a.resultId):'')+(a.manualResultId&&a.manualResultId!==a.resultId?' · 手工记录 '+esc(a.manualResultId):'')+'</small><br>').join('')||'<small>未创建发送尝试</small>')+'</details>').join('')+
    (c?'<button class="pale" data-run-origin="'+i+'">查看原会话</button>':'')+'<button class="border" data-artifact32-run="'+i+'">创建成果</button></div>'
  }).join('')||'<p>暂无 3.1 运行记录。旧聊天记录未回填为已执行任务。</p>')+
  '<div class="flex">'+(page>0?btn('runtimePrev','上一页',null,'border'):'')+((page+1)*pageSize<rows.length?btn('runtimeNext','下一页',null,'border'):'')+btn('runtimeReload','刷新',null,'border')+'</div>');
  act('runtimePrev',()=>paint(page-1));act('runtimeNext',()=>paint(page+1));act('runtimeReload',runtime31Board);
  act('artifact32Center',()=>typeof artifact32Center==='function'?artifact32Center():notice('成果中心暂不可用。'));
  $$('[data-artifact32-run]').forEach(b=>b.onclick=()=>{const {t,r}=shown[+b.dataset.artifact32Run];if(typeof artifact32FromRun==='function')artifact32FromRun(t,r)});
  $$('[data-run-origin]').forEach(b=>b.onclick=()=>{const {t}=shown[+b.dataset.runOrigin],c=hasOrigin(t);if(c){closePop();enter(c,t.originId)}});
 };
 paint();
}
