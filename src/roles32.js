// Reusable role declarations are local metadata only; never credentials or sessions.
const roles32Id=id=>typeof id==='string'&&/^[A-F0-9]{12}$/.test(id);
const roles32Obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const roles32Text=(v,n,required=false)=>typeof v==='string'&&v.length<=n&&(!required||!!v.trim());
function roles32Assert(ok){if(!ok)throw Error('角色模板格式异常或版本不受支持，已保留原数据。')}
function roles32Validate(s){
 roles32Assert(roles32Obj(s)&&Object.keys(s).every(k=>['schema','templates'].includes(k))&&s.schema===1&&Array.isArray(s.templates));
 const ids=new Set();
 for(const t of s.templates){
   roles32Assert(roles32Obj(t)&&Object.keys(t).every(k=>['id','name','role','brief','updatedAt','deleted'].includes(k))&&roles32Id(t.id)&&
     !ids.has(t.id)&&roles32Text(t.name,40,true)&&roles32Text(t.role,24,true)&&roles32Text(t.brief,400)&&
     Number.isSafeInteger(t.updatedAt)&&t.updatedAt>=0&&typeof t.deleted==='boolean');
   ids.add(t.id)
 }
 return s
}
function roles32Migrate(o){
 if(!Object.prototype.hasOwnProperty.call(o,'roles32'))o.roles32={schema:1,templates:[]};
 roles32Validate(o.roles32);return o
}
function mergeLocalTemplates(next,current,key,migrate,validate){
 const a=migrate(structuredClone(next))[key],b=migrate(structuredClone(current))[key];
 const map=new Map(a.templates.map(t=>[t.id,t]));
 for(const t of b.templates){const p=map.get(t.id);if(!p||t.updatedAt>=p.updatedAt)map.set(t.id,t)}
 next[key]=validate({schema:1,templates:[...map.values()]});return next
}
function roles32Merge(next,current){return mergeLocalTemplates(next,current,'roles32',roles32Migrate,roles32Validate)}
function roles32GroupReady(c){
 if(!c?.group||byId(c.id)!==c||c.ids.length<2||!c.ids.every(id=>find(id)))return false;
 if(jobs.has(c.id)||preparing.has(c.id)||checking.has(c.id))return false;
 if(typeof chatDispatchHeld==='function'&&chatDispatchHeld(c))return false;
 return !(typeof dispatch31Holding==='function'&&Object.values(c.slots||{}).some(k=>dispatch31Holding(null,k)))
}
function roles32NewTemplate(store,name,role,brief){
 roles32Validate(store);
 const t={id:uid(),name:String(name??'').trim(),role:String(role??'').trim(),brief:String(brief??'').trim(),updatedAt:Date.now(),deleted:false};
 roles32Validate({schema:1,templates:[...store.templates,t]});return t
}
function roles32RoleMap(c,template,ids,confirmed){
 if(confirmed!==true)throw Error('请明确确认要应用角色的群成员。');
 if(!roles32GroupReady(c))throw Error('群会话已变化、任务仍在执行或网页尚未释放。');
 roles32Validate({schema:1,templates:[template]});
 if(template.deleted||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!c.ids.includes(id)||!find(id)))throw Error('请选择当前群内的成员。');
 const next=structuredClone(c.roles||{});
 for(const id of ids)next[id]={...next[id],role:template.role,brief:template.brief};
 return next
}
async function roles32Apply(c,t,ids,confirmed){
 const next=roles32RoleMap(c,t,ids,confirmed),old=c.roles;c.roles=next;
 try{await write()}catch(e){c.roles=old;throw e}
 return true
}
// Only metadata already supplied by the local configuration is read; never probe.
function roles32Capability(a,meta){
 if(a?.provider){
   const host=typeof meta?.host==='string'&&/^[a-z0-9.-]{1,253}$/i.test(meta.host)?meta.host:'';
   const model=typeof meta?.model==='string'&&/^[A-Za-z0-9._/:-]{1,128}$/.test(meta.model)?meta.model:'';
   return {source:'外部文字接口',configuration:host&&model?'已配置（未验证在线）':'未配置或需核对',
     model:model||'未确认',host,text:'仅文字请求（服务可能计费）',attachment:'不支持附件',authorization:'每次外部请求需用户确认；已配置不代表送达或可用'}
 }
 return {source:'Muse 网页独立账号',configuration:'使用本机独立网页登录配置',model:'官方网页模型未知',host:'',
   text:'可尝试文字聊天，需网页登录和接入',attachment:'可尝试网页附件，实际能力由当前网站决定',authorization:'只使用你有权使用的账号；网页授予权限由服务管理'}
}
function roles32Panel(c){
 if(!c?.group||byId(c.id)!==c)return notice('请选择当前群聊。');
 const store=roles32Migrate(db).roles32,tpls=store.templates.filter(t=>!t.deleted),editable=roles32GroupReady(c);
 const cards=c.ids.map(id=>{
   const a=find(id);if(!a)return '';
   const m=member(c,id),info=roles32Capability(a,a.provider?configured.get(id):null);
   const key=c.slots?.[id],status=a.provider?info.configuration:linked.has(key)?'群聊页已接入（未验证送达）':'群聊页未接入';
   return '<div class="record"><div class="row">'+face(a)+'<div class="fill"><b>'+esc(a.name)+'</b><small> · 本机账号 ID '+esc(id)+'</small></div><label><input type="checkbox" data-role-member="'+esc(id)+'" '+(editable?'':'disabled')+'>应用</label></div>'+
     '<p>角色 '+esc(m.role||'未定义')+' · '+esc(m.brief||'无职责')+'</p><p>'+esc(info.source)+' · '+esc(status)+' · 模型 '+esc(info.model)+(info.host?' · '+esc(info.host):'')+'</p>'+
     '<small>'+esc(info.text)+' · '+esc(info.attachment)+' · '+esc(info.authorization)+'</small></div>'
 }).join('');
 modal('成员角色与能力','<p class="hint">账号 ID 对应不同的本机网页登录配置或外部成员。角色是提示词，不是独立模型、真实人或更高权限；多个成员也可能使用相同模型。这里不测试接口、不改变账号登录、不发送消息。组内角色与职责只会在以后实际发送时作为提示词使用。</p>'+
   (editable?'':'<p class="box">当前群还在执行或网页未释放，只可查看。</p>')+cards+
   '<h3>复用角色模板</h3><label>模板</label><select id="role32Pick"><option value="">请选择</option>'+tpls.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+' · '+esc(t.role)+'</option>').join('')+'</select>'+
   '<button id="role32Preview" class="primary" '+(editable?'':'disabled')+'>预览并应用选中成员</button><button id="role32Delete" class="warn border">删除所选模板</button>'+
   '<h3>创建角色模板</h3><label>模板名</label><input id="role32Name" maxlength="40"><label>角色</label><input id="role32Role" maxlength="24"><label>职责</label><textarea id="role32Brief" maxlength="400" rows="3"></textarea>'+
   '<button class="border" id="role32Create">保存模板（不应用）</button><button class="plain" id="role32Advanced">高级群设置</button>');
 const chosen=()=>store.templates.find(t=>!t.deleted&&t.id===$('#role32Pick').value);
 act('role32Create',async()=>{
   const t=roles32NewTemplate(store,$('#role32Name').value,$('#role32Role').value,$('#role32Brief').value);
   store.templates.push(t);try{await write()}catch(e){store.templates=store.templates.filter(x=>x!==t);throw e}roles32Panel(c)
 });
 act('role32Delete',async()=>{
   const t=chosen();if(!t)return error('请先选择要删除的模板。');
   modal('删除角色模板？','<p>删除 '+esc(t.name)+'，已经应用的群内角色不会改变。</p>',btn('role32DeleteConfirm','确认删除模板',null,'warn border'));
   act('role32DeleteConfirm',async()=>{if(t.deleted)return;const old={...t};t.deleted=true;t.updatedAt=Math.max(Date.now(),t.updatedAt+1);try{await write()}catch(e){Object.assign(t,old);throw e}roles32Panel(c)})
 });
 act('role32Preview',()=>{
   const t=chosen(),ids=$$('[data-role-member]:checked').map(b=>b.dataset.roleMember);
   if(!t)return error('请选择一个角色模板。');
   roles32RoleMap(c,t,ids,true);
   modal('确认应用角色模板','<p>将「'+esc(t.name)+'」应用到当前群的 '+ids.map(id=>esc(find(id)?.name)).join('、')+'。</p><p>'+esc(t.role)+' · '+esc(t.brief)+'</p><small>只修改这些成员在本群的角色和职责，不改登录、全局角色、群成员、历史或草稿。</small>',btn('role32Apply','确认应用（不发消息）',null,'primary'));
   act('role32Apply',async()=>{await roles32Apply(c,t,ids,true);roles32Panel(c);notice('群内角色已应用，未发送消息。')})
 });
 act('role32Advanced',()=>groupEditor(c));
}
