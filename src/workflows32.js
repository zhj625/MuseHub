// Templates contain explicit roster IDs and presentation settings only, no prompts,
// group knowledge, draft, files, chat data, provider settings or login state.
const workflows32Modes=new Set(['command','parallel','review','smart','all','free','only','round','lead','debate','vote']);
const workflows32Core=[
 ['parallel','独立意见','选中的成员独立回答，最多四个全局活跃请求，不传递本轮其他成员的回答。'],
 ['review','交叉评审','第一位给初稿，其余成员依次评审，再由第一位定稿；前序失败不自动补发。'],
 ['command','指挥官','主持人先提出分工，经你核对确认才派发，最后汇总实际返回的成果。']
];
function workflows32Assert(ok){if(!ok)throw Error('协作模板格式异常或版本不受支持，已保留原数据。')}
function workflows32Validate(s){
 workflows32Assert(roles32Obj(s)&&Object.keys(s).every(k=>['schema','templates'].includes(k))&&s.schema===1&&Array.isArray(s.templates));
 const ids=new Set();
 for(const t of s.templates){
   workflows32Assert(roles32Obj(t)&&Object.keys(t).every(k=>['id','name','mode','rounds','host','members','assignments','updatedAt','deleted'].includes(k))&&
     roles32Id(t.id)&&!ids.has(t.id)&&roles32Text(t.name,40,true)&&workflows32Modes.has(t.mode)&&Number.isInteger(t.rounds)&&t.rounds>=1&&t.rounds<=6&&
     Array.isArray(t.members)&&t.members.length>=2&&t.members.every(roles32Id)&&new Set(t.members).size===t.members.length&&
     (t.host===''||t.members.includes(t.host))&&Array.isArray(t.assignments)&&t.assignments.length===t.members.length&&Number.isSafeInteger(t.updatedAt)&&t.updatedAt>=0&&typeof t.deleted==='boolean');
   for(let i=0;i<t.assignments.length;i++){
     const v=t.assignments[i];workflows32Assert(roles32Obj(v)&&Object.keys(v).every(k=>['accountId','role','brief'].includes(k))&&v.accountId===t.members[i]&&roles32Text(v.role,24,true)&&roles32Text(v.brief,400))
   }
   ids.add(t.id)
 }
 return s
}
function workflows32Migrate(o){
 if(!Object.prototype.hasOwnProperty.call(o,'workflows32'))o.workflows32={schema:1,templates:[]};
 workflows32Validate(o.workflows32);return o
}
function workflows32Merge(next,current){
 const a=workflows32Migrate(structuredClone(next)).workflows32,b=workflows32Migrate(structuredClone(current)).workflows32;
 const map=new Map(a.templates.map(t=>[t.id,t]));
 for(const t of b.templates){const p=map.get(t.id);if(!p||t.updatedAt>=p.updatedAt)map.set(t.id,t)}
 next.workflows32=workflows32Validate({schema:1,templates:[...map.values()]});return next
}
function workflows32Capture(c,name){
 if(!roles32GroupReady(c))throw Error('群已变化或当前任务尚未结束。');
 const t={id:uid(),name:String(name??'').trim(),mode:c.kind,rounds:c.rounds,host:c.host||'',members:c.ids.slice(),
   assignments:c.ids.map(id=>{const m=member(c,id);return {accountId:id,role:m.role||'助手',brief:m.brief||''}}),updatedAt:Date.now(),deleted:false};
 workflows32Validate({schema:1,templates:[t]});return t
}
function workflows32Compatible(c,t){
 return !t.deleted&&c?.group&&c.ids.length===t.members.length&&c.ids.every((id,i)=>id===t.members[i]&&!!find(id))
}
function workflows32Plan(c,t,confirmed){
 if(confirmed!==true)throw Error('请先核对协作模板和成员分配。');
 if(!roles32GroupReady(c))throw Error('群已变化、任务仍在执行或网页尚未释放。');
 workflows32Validate({schema:1,templates:[t]});
 if(!workflows32Compatible(c,t))throw Error('模板的成员账号或顺序与本群不同，未应用。请在本群另存模板。');
 const nextRoles=structuredClone(c.roles||{});
 for(const v of t.assignments)nextRoles[v.accountId]={...nextRoles[v.accountId],role:v.role,brief:v.brief};
 return {kind:t.mode,rounds:t.rounds,host:t.host,roles:nextRoles}
}
async function workflows32Apply(c,t,confirmed){
 const delta=workflows32Plan(c,t,confirmed),old={kind:c.kind,rounds:c.rounds,host:c.host,roles:c.roles};
 Object.assign(c,delta);try{await write()}catch(e){Object.assign(c,old);throw e}return true
}
async function workflows32SetCore(c,mode,confirmed){
 if(confirmed!==true||!workflows32Core.some(x=>x[0]===mode)||!roles32GroupReady(c))throw Error('请选择可编辑的群，并确认核心协作模式。');
 const old=c.kind;c.kind=mode;
 try{await write()}catch(e){c.kind=old;throw e}return true
}
function workflow32Menu(c){
 if(!c?.group||byId(c.id)!==c)return notice('请选择当前群聊。');
 const store=workflows32Migrate(db).workflows32,editable=roles32GroupReady(c);
 const templates=store.templates.filter(t=>!t.deleted);
 modal('协作方式与模板','<p class="hint">当前群：'+esc(nameOf(c))+' · '+esc(kinds[c.kind])+'。选择只是保存工作方式，不会发消息。高级设置仍保留全部 11 种模式、角色与群成员设置。'+(c.manual?'当前为手动接力，保存模式不会开启自动发送。':'')+'</p>'+
   (editable?'':'<p class="box">当前群仍在执行或网页未释放，只能查看。</p>')+
   workflows32Core.map(([mode,title,tip])=>'<div class="record"><b>'+esc(title)+(c.kind===mode?' · 当前':'')+'</b><p>'+esc(tip)+'</p><button class="primary" data-workflow32-mode="'+mode+'" '+(editable?'':'disabled')+'>保存此模式</button></div>').join('')+
   '<h3>轻量模板</h3><p class="hint">仅保存模式、轮数、主持人和现有成员的组内角色分配。不会保存资料、提示正文、历史或加入新成员。仅可用于账号及顺序完全相同的群。</p>'+
   templates.map(t=>'<div class="record"><b>'+esc(t.name)+'</b><p>'+esc(kinds[t.mode])+' · '+t.rounds+' 轮 · '+t.members.length+' 位 · '+(workflows32Compatible(c,t)?'账号和顺序匹配':'账号或顺序不匹配')+'</p><button class="border" data-workflow32-apply="'+esc(t.id)+'" '+(editable&&workflows32Compatible(c,t)?'':'disabled')+'>预览并应用</button> <button class="border" data-template33-export="'+esc(t.id)+'">导出可移植版</button> <button class="plain warn" data-workflow32-delete="'+esc(t.id)+'">删除模板</button></div>').join('')+
   '<label>保存当前群设置为模板（名称）</label><input id="workflow32Name" maxlength="40"><button id="workflow32Save" class="border" '+(editable?'':'disabled')+'>保存模板（不发送）</button><h3>可移植工作流</h3><p class="hint">默认仅导出结构，不带本机账号与私有内容。导入须手动映射并确认。</p><button id="template33ExportCurrent" class="border" '+(editable?'':'disabled')+'>导出当前群结构</button> <button id="template33Import" class="border" '+(editable?'':'disabled')+'>导入可移植模板</button><br><button id="workflow32Advanced" class="plain">高级群设置（全部模式）</button><button id="workflow32Roles" class="plain">成员角色与能力</button>');
 function updated(){closePop();if(current()===c&&screen==='inbox')showChat();else refresh(c);notice('群设置已保存，未发送消息。')}
 $$('[data-workflow32-mode]').forEach(b=>b.onclick=async()=>{try{await workflows32SetCore(c,b.dataset.workflow32Mode,true);updated()}catch(e){error(e.message)}});
 act('workflow32Save',async()=>{
   const t=workflows32Capture(c,$('#workflow32Name').value);
   workflows32Validate({schema:1,templates:[...store.templates,t]});store.templates.push(t);
   try{await write()}catch(e){store.templates=store.templates.filter(x=>x!==t);throw e}workflow32Menu(c)
 });
 $$('[data-workflow32-apply]').forEach(b=>b.onclick=()=>{
   const t=templates.find(x=>x.id===b.dataset.workflow32Apply);if(!t)return;
   try{workflows32Plan(c,t,true)}catch(e){error(e.message);return}
   modal('确认应用协作模板','<p>'+esc(t.name)+' · '+esc(kinds[t.mode])+' · '+t.rounds+' 轮 · 主持人 '+esc(t.host?find(t.host)?.name:'默认')+'</p>'+
    t.assignments.map(v=>'<p>'+esc(find(v.accountId)?.name)+' · '+esc(v.role)+'：'+esc(v.brief)+'</p>').join('')+
    '<small>仅改变当前群工作模式和列出的角色，不改变成员、账号、登录、群知识、资料、草稿或消息。</small>',btn('workflow32Apply','确认应用（不发消息）',null,'primary'));
   act('workflow32Apply',async()=>{await workflows32Apply(c,t,true);updated()})
 });
 $$('[data-workflow32-delete]').forEach(b=>b.onclick=()=>{
   const t=templates.find(x=>x.id===b.dataset.workflow32Delete);if(!t)return;
   modal('删除协作模板？','<p>删除 '+esc(t.name)+'，已应用的群设置不会改变。</p>',btn('workflow32Delete','确认删除模板',null,'warn border'));
   act('workflow32Delete',async()=>{if(t.deleted)return;const old={...t};t.deleted=true;t.updatedAt=Math.max(Date.now(),t.updatedAt+1);try{await write()}catch(e){Object.assign(t,old);throw e}workflow32Menu(c)})
 });
 $$('[data-template33-export]').forEach(b=>b.onclick=()=>{const t=templates.find(x=>x.id===b.dataset.template33Export&&!x.deleted);if(t&&typeof template33ExportDialog==='function')template33ExportDialog(t)});
 act('template33ExportCurrent',()=>typeof template33ExportCurrent==='function'&&template33ExportCurrent(c));
 act('template33Import',()=>typeof template33Import==='function'&&template33Import(c));
 act('workflow32Advanced',()=>groupEditor(c));act('workflow32Roles',()=>roles32Panel(c));
}
function workflows32Menu(c){return workflow32Menu(c)}
