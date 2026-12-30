function settingsList(){
 $('#list').innerHTML=`<button id="preferences" class="item">${icon('cog')}设置中心</button><button id="manual" class="item">${icon('help')}使用说明</button>`;
 act('manual',guide);act('preferences',()=>{if(typeof studioDrawerClose==='function')studioDrawerClose();else document.body.classList.remove('drawer');settings()})
}
// Visual navigation only: all original preference inputs remain mounted, with their original save handlers.
function v4SettingsActivate(key){
 const pane=$('[data-v4-settings-pane="'+key+'"]');if(!pane)return;
 $$('[data-v4-settings-pane]').forEach(el=>el.hidden=el!==pane);
 $$('[data-v4-settings]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v4Settings===key)));
}
function settings(){
 panel('设置',`<div class="v4-settings"><div class="v4-settings-header"><p>管理你的聊天体验、网页资源和本机数据。</p>
 <div class="v4-settings-nav" role="group" aria-label="设置分类">
 <button type="button" class="plain" data-v4-settings="chat" aria-controls="v4SettingsChat" aria-pressed="true">聊天与通知</button>
 <button type="button" class="plain" data-v4-settings="advanced" aria-controls="v4SettingsAdvanced" aria-pressed="false">高级 · 网页与启动</button>
 <button type="button" class="plain" data-v4-settings="storage" aria-controls="v4SettingsStorage" aria-pressed="false">数据与备份</button></div></div>
 <section data-v4-settings-pane="chat" id="v4SettingsChat" aria-label="聊天与通知"><div class="record"><h3>聊天体验</h3>${readingPrefs()}
 <label for="enterMode">发送快捷键</label><select id="enterMode">${opt(1,'Enter 发送',+db.prefs.enter)}${opt(0,'Ctrl + Enter 发送',+db.prefs.enter)}</select>
 <p class="hint">Shift + Enter 换行。</p></div></section>
 <section data-v4-settings-pane="advanced" id="v4SettingsAdvanced" aria-label="高级 · 网页与启动" hidden>${startupSettings()}
 <div class="record"><h3>网页资源</h3><label for="idleTime">空闲网页休眠</label><select id="idleTime">${[0,10,20,30,60,120].map(n=>opt(n,n?n+' 分钟':'不自动休眠',db.prefs.idle)).join('')}</select>
 <p class="hint">仅休眠已接入、没有输入草稿的后台空闲网页。唤醒后请核对网页并重新接入。</p></div></section>
 <section data-v4-settings-pane="storage" id="v4SettingsStorage" aria-label="数据与备份" hidden><div class="record"><div class="row"><h3 class="fill">本机加密备份</h3>${btn('createBackup','立即备份',null,'primary')}</div>
 <p class="hint">保存在项目的 data\\backups，含会话、联系人、资料、附件副本、任务运行历史、项目空间、角色配置、协作模板和明确保存的成果。仅当前 Windows 用户可在本机恢复。备份保存 MuseHub 本地记录，不复制官网对话或网页登录凭据；官网私聊由 Muse 官方管理。恢复不会删除账号。</p>
 <div id="snapshots"></div></div></section>
 <div class="row v4-settings-footer"><small class="fill">MuseHub 4.1.1 · Windows</small>${btn('guide','使用说明','help','plain')}</div></div>`);
 $$('[data-v4-settings]').forEach(b=>b.onclick=()=>v4SettingsActivate(b.dataset.v4Settings));
 bindStartupSettings();
 for(const k of ['dark','large','alerts'])$('#'+k).onchange=e=>{db.prefs[k]=e.target.checked;appearance();saveSoon()};
 $('#enterMode').onchange=e=>{db.prefs.enter=!!+e.target.value;saveSoon()};
 $('#idleTime').onchange=e=>{db.prefs.idle=+e.target.value;saveSoon()};
 act('guide',guide);act('createBackup',async()=>{
   const b=$('#createBackup');b.disabled=true;
   try{await makeBackup();await listBackups();notice('加密备份已保存')}finally{b.disabled=false}
 });
 listBackups().catch(e=>error(e.message))
}async function makeBackup(){await write();return call('backupCreate')}
const backupLabel=k=>{const old=k.replace(/-m1$/,'');return old.slice(0,4)+'-'+old.slice(4,6)+'-'+old.slice(6,8)+' '+old.slice(9,11)+':'+old.slice(11,13)+':'+old.slice(13,15)+' · '+old.slice(-4)};
const backupIntegrity=p=>p.manifest?'已通过加密清单与附件校验':'旧版备份 · 无校验清单，已检查本机解密及附件引用';
function backupSummary(data,p){
 const count=data.chats.reduce((s,c)=>s+c.msgs.length,0);
 const runtimeCount=data.taskRuntime31?.tasks?.reduce((n,t)=>n+t.runs.length,0)||0;
 const products=[['项目',(data.projects32?.projects||[]).length],['角色模板',(data.roles32?.templates||[]).filter(x=>!x.deleted).length],['协作模板',(data.workflows32?.templates||[]).filter(x=>!x.deleted).length],['已保存成果',(data.artifacts32?.items||[]).length]];
 return '<p>'+data.accounts.length+' 个联系人 · '+data.chats.filter(c=>c.group).length+' 个群聊 · '+count+' 条记录 · '+p.attachments+' 个附件副本 · '+runtimeCount+' 次任务运行</p><p>'+products.map(([label,n])=>n+' 个'+label).join(' · ')+'</p><p class="hint">'+esc(backupIntegrity(p))+'</p>';
}
async function listBackups(){
 const div=$('#snapshots');if(!div)return;
 const keys=await call('backupList');
 div.innerHTML=keys.map(k=>'<div class="row"><span class="fill">'+esc(backupLabel(k))+'<br><small>'+(k.endsWith('-m1')?'含完整性清单':'旧版备份')+'</small></span>'+btn('r'+k,'预览与恢复',null,'border')+'</div>').join('')||'<small>还没有备份</small>';
 keys.forEach(k=>act('r'+k,()=>previewBackup(k)))
}
// Independent private sessions remain separate even when restoring older backups.
// Compare records canonically; divergent records of the same identity are never guessed/overwritten.
function backupPrivateCanonical(x){
 if(Array.isArray(x))return '['+x.map(backupPrivateCanonical).join(',')+']';
 if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+backupPrivateCanonical(x[k])).join(',')+'}';
 return JSON.stringify(x)??'null'
}
function backupPrivateMap(state){
 const out=new Map();
 const add=c=>{
  if(!c||c.privateSession!==true)return;
  if(c.group||!Array.isArray(c.ids)||c.ids.length!==1||typeof c.id!=='string'||out.has(c.id))
    throw Error('独立私聊备份编号异常，已保留原数据。');
  out.set(c.id,structuredClone(c))
 };
 for(const c of state.chats||[])add(c);
 for(const r of state.removed||[])for(const c of r.privateSessions||[]){
  if(c?.ids?.[0]!==r.account?.id)throw Error('已删除账号的独立私聊归属冲突，已保留原数据。');
  add(c)
 }
 return out
}
function backupPrivateOtherIds(state){
 const ids=new Set();
 const add=c=>{
  if(!c||c.privateSession===true)return;
  if(c.id)ids.add(c.id);
  for(const k of Object.values(c.slots||{}))if(typeof k==='string')ids.add(k);
  for(const t of c.topics||[])for(const k of Object.values(t.slots||{}))if(typeof k==='string')ids.add(k)
 };
 for(const a of state.accounts||[])ids.add(a.id);
 for(const c of state.chats||[])add(c);
 for(const r of state.removed||[]){ids.add(r.account.id);add(r.dm)}
 return ids
}
function backupPrivateMerge(incoming,current){
 const out=backupPrivateMap(incoming);
 for(const [id,c] of backupPrivateMap(current)){
  const prior=out.get(id);
  if(prior&&(prior.ids[0]!==c.ids[0]||backupPrivateCanonical(prior)!==backupPrivateCanonical(c)))
    throw Error('同一独立私聊的内容或归属发生冲突，已取消恢复并保留原数据。');
  out.set(id,c)
 }
 const occupied=new Set([...backupPrivateOtherIds(incoming),...backupPrivateOtherIds(current)]);
 for(const id of out.keys())if(occupied.has(id))throw Error('备份独立私聊编号与其他会话或网页冲突，已保留原数据。');
 return out
}
// Build the normal restore model without changing the live database. Runtime
// records are retained as read-only audit history, never re-queued by restore.
function prepareBackupRestore(data,current){
 const next=migrate(data);
 // Once privacy-aware state has been used, an older backup cannot downgrade
 // the format marker and reopen automatic history with an older executable.
 const extraPrivate=backupPrivateMerge(next,current);
 next.v=Math.max(next.v||2,current.v||2,extraPrivate.size?4:2);
 next.chats=next.chats.filter(c=>c.privateSession!==true);
 // Preserve original persisted timestamps for the audit merge. A preview may
 // normalize an interrupted run, but must not manufacture newer evidence.
 if(Object.prototype.hasOwnProperty.call(data,'taskRuntime31'))next.taskRuntime31=structuredClone(data.taskRuntime31);
 for(const m of current.accounts.filter(a=>!next.accounts.some(x=>x.id===a.id))){
   next.accounts.push(structuredClone(m));
   const dm=typeof privateMain==='function'?privateMain(current,m.id):current.chats.find(c=>!c.group&&c.privateSession!==true&&c.ids[0]===m.id);
   if(dm){
     if(next.chats.some(c=>c.id===dm.id))throw Error('恢复后的会话编号冲突，已保留原数据。');
     next.chats.push(structuredClone(dm));
   }
   next.stats[m.id]=current.stats[m.id]||0;
 }
 const active=new Set(next.accounts.map(x=>x.id));
 const bins=new Map([...next.removed,...current.removed].filter(x=>!active.has(x.account.id)).map(x=>[x.account.id,structuredClone(x)]));
 for(const r of bins.values())delete r.privateSessions;
 // Preserve children whether their owner's account is active or in the recovery bin.
 // Never attach a child to another owner's main/group or silently reuse its ID.
 const occupied=new Set([...next.chats.map(c=>c.id),...[...bins.values()].map(r=>r.dm?.id)]);
 for(const [id,c] of extraPrivate){
  if(occupied.has(id))throw Error('独立私聊与其他会话编号冲突，已保留原数据。');
  occupied.add(id);
  const owner=c.ids[0];
  if(active.has(owner))next.chats.push(c);
  else{
   const bin=bins.get(owner);
   if(!bin)throw Error('独立私聊的所属账号不在备份中，已保留原数据。');
   (bin.privateSessions??=[]).push(c)
  }
 }
 next.removed=[...bins.values()];ensureDirect(next);
 if(typeof v4SessionMerge==='function')v4SessionMerge(next,current);
 if(typeof runtime31MergeHistory==='function')runtime31MergeHistory(next,current);
 else if(current.taskRuntime31||data.taskRuntime31)throw Error('任务历史恢复模块未加载，已保留原数据。');
 // Keep explicitly saved product records across backups; model validators
 // enforce version and identity conflicts. Missing modules fail closed.
 if(typeof project32Merge==='function')project32Merge(next,current);
 else if(current.projects32||data.projects32||current.project32||data.project32)throw Error('项目空间恢复模块未加载，已保留原数据。');
 if(typeof roles32Merge==='function')roles32Merge(next,current);
 else if(current.roles32||data.roles32||current.roleTemplates32||data.roleTemplates32)throw Error('角色恢复模块未加载，已保留原数据。');
 if(typeof workflows32Merge==='function')workflows32Merge(next,current);
 else if(current.workflows32||data.workflows32||current.workflowTemplates32||data.workflowTemplates32)throw Error('协作模板恢复模块未加载，已保留原数据。');
 if(typeof artifact32Merge==='function')artifact32Merge(next,current);
 else if(current.artifacts32||data.artifacts32)throw Error('成果恢复模块未加载，已保留原数据。');
 return migrate(next)
}
function restoreBusy(){
 return !!((typeof privateSessionBusy==='function'&&privateSessionBusy())||jobs.size||batch||closingPages||(typeof preparing!=='undefined'&&preparing.size)||(typeof checking!=='undefined'&&checking.size)||(typeof dispatch31Busy==='function'&&dispatch31Busy()))
}
async function previewBackup(key){
 if(restoreBusy())return notice('请等任务、接入、核对和网页批量操作结束，再恢复。');
 const preview=await call('backupPreview',{key});
 if(restoreBusy())return notice('请等当前任务和网页操作结束，再恢复。');
 const incoming=JSON.parse(preview.json),data=migrate(incoming);
 const added=db.accounts.filter(a=>!data.accounts.some(m=>m.id===a.id));
 modal('恢复本机备份','<div class="box">'+esc(backupLabel(key))+'</div>'+backupSummary(data,preview)+
 '<p>将会话、设置、群内角色分配和旧会话资料还原到此时。现有内容会先自动备份，之后添加的 '+added.length+' 个联系人及其私聊会保留。独立私聊按账号与会话编号核对保留（含已删除账号）；旧备份缺少的新会话不会被移除，同一会话内容冲突时取消恢复，不覆盖现有草稿或记录。现有任务运行历史、项目空间、可复用角色模板、协作模板及明确保存的成果会按身份和版本合并保留。若发现内容冲突，将阻止恢复并保留原数据。临时项目引用会清空；恢复不会安排任务、重发消息或自动导出成果。将关闭已打开的官网私聊窗口，未发送的官网草稿请先自行保存；官网对话及网页登录目录不变。本地旧记录与群聊网页仍需重新接入。</p>',btn('restoreNow','先备份再恢复',null,'primary'));
 act('restoreNow',async()=>{
   if(restoreBusy())throw Error('请先停止所有任务、接入、核对及网页批量操作。');
   const b=$('#restoreNow');b.disabled=true;$('#dismiss').disabled=true;
   try{
     // Re-evaluate additions and audit history if the live data changed while preview was open.
     const next=prepareBackupRestore(incoming,db);
     if(restoreBusy())throw Error('恢复前发现新的任务或网页操作，已取消恢复。');
     await write();
     if(restoreBusy())throw Error('恢复前发现新的任务或网页操作，已取消恢复。');
     await call('backupRestore',{key,json:JSON.stringify(next),stamp:preview.stamp});
     linked.clear();for(const s of slots.values())s.status='需重新接入';
     db=next;if(typeof project32ClearAll==='function')project32ClearAll();
     await loadProviders();appearance();activeId=firstVisible();
     if(docked)await call('hide');
     closePop();navigate('inbox');notice('恢复完成 · 已自动保留恢复前的版本')
   }finally{b.disabled=false;if($('#dismiss'))$('#dismiss').disabled=false}
 })
}
async function showStartupRecovery(failure){
 // No normal navigation, account loading, or automatic send occurs in this screen.
 $('nav').hidden=true;$('#left').hidden=true;
 const main=$('#main');
 main.innerHTML='<section class="cnt"><h1>本地记录暂时无法打开</h1><p class="hint">已阻止初始化覆盖，原记录和网页登录目录未被删除。请先核对错误，再选择恢复。不要手动删除 data 目录。</p><div class="record" id="startupError"></div><div class="record"><h2>从本机备份恢复</h2><p class="hint">恢复只还原备份内的会话、联系人显示资料、附件、任务历史、项目、角色、协作模板及明确保存的成果；登录目录保持原样。当前状态不可读时，备份之后新增的联系人、记录、任务历史或产品资料可能无法自动合并。恢复不会自动安排任务或发送消息。原状态文件会单独归档，以便后续人工恢复。</p><div id="startupBackups">正在检查…</div></div></section>';
 $('#startupError').textContent=failure?.message||'无法读取本地记录';
 const list=$('#startupBackups');
 try{
   const keys=await call('backupList');
   list.innerHTML=keys.map(k=>'<div class="row"><span class="fill">'+esc(backupLabel(k))+'</span>'+btn('recover'+k,'检查并预览',null,'border')+'</div>').join('')||'<p>没有可供恢复的本机备份。请退出 MuseHub，保留整个 data 目录并联系支持。不会创建新账号配置。</p>';
   for(const key of keys)act('recover'+key,async()=>{
     if(restoreBusy())throw Error('仍有未结束的任务或网页操作，不能恢复。');
      const p=await call('backupPreview',{key}),data=migrate(JSON.parse(p.json));
      if(restoreBusy())throw Error('仍有未结束的任务或网页操作，不能恢复。');
     modal('恢复本机备份','<div class="box">'+esc(backupLabel(key))+'</div>'+backupSummary(data,p)+
       '<p>确认后先归档原状态，再恢复已验证的备份。登录配置不会删除或重建。备份之后新增的记录、任务历史、项目、角色、模板及成果可能需人工恢复，不会自动重发或导出；成功后请手动退出并重新启动。</p>',btn('recoverConfirm','归档原状态并恢复',null,'primary'));
     act('recoverConfirm',async()=>{
       const b=$('#recoverConfirm'),cancel=$('#dismiss');b.disabled=cancel.disabled=true;
       const popup=$('#popup'),prevent=e=>e.preventDefault();popup.addEventListener('cancel',prevent);
       try{
         if(restoreBusy())throw Error('仍有未结束的任务或网页操作，不能恢复。');
          await call('backupRestore',{key,recovery:'1',stamp:p.stamp});closePop();
         main.innerHTML='<section class="cnt"><h1>备份已恢复</h1><p class="hint">请退出 MuseHub 并手动重启，确认联系人与会话。原有状态文件（如存在）已归档，未自动打开网页或发送消息。</p></section>';
       }finally{popup.removeEventListener('cancel',prevent);b.disabled=cancel.disabled=false}
     })
   })
 }catch(e){list.textContent='暂时无法读取备份列表：'+e.message+'。请退出并保留 data 目录。'}
}