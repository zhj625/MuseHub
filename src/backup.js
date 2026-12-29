function settingsList(){
 $('#list').innerHTML=`<button id="preferences" class="item">${icon('cog')}聊天与存储</button><button id="manual" class="item">${icon('help')}使用说明</button>`;
 act('manual',guide);act('preferences',()=>{document.body.classList.remove('drawer');settings()})
}
function settings(){
 panel('设置',`${startupSettings()}<div class="record"><h3>聊天偏好</h3>${readingPrefs()}<div class="split"><div><label>发送快捷键</label>
 <select id="enterMode">${opt(1,'Enter 发送',+db.prefs.enter)}${opt(0,'Ctrl + Enter 发送',+db.prefs.enter)}</select></div>
 <div><label>空闲网页休眠</label><select id="idleTime">${[0,10,20,30,60,120].map(n=>opt(n,n?n+' 分钟':'不自动休眠',db.prefs.idle)).join('')}</select></div></div>
 <p class="hint">Shift + Enter 换行。仅休眠已接入、没有输入草稿的后台空闲网页。唤醒后请核对网页并重新接入。</p></div>
 <div class="record"><div class="row"><h3 class="fill">本机加密备份</h3>${btn('createBackup','立即备份',null,'primary')}</div>
 <p class="hint">保存在项目的 data\\backups，含会话、联系人、资料和附件副本。仅当前 Windows 用户可在本机恢复。备份不会复制网页登录凭据，恢复不会删除账号。</p>
 <div id="snapshots"></div></div><div class="row"><small class="fill">MuseHub 3.0.1 · Windows</small>${btn('guide','使用说明','help','plain')}</div>`);
 bindStartupSettings();
 for(const k of ['dark','large','alerts'])$('#'+k).onchange=e=>{db.prefs[k]=e.target.checked;appearance();saveSoon()};
 $('#enterMode').onchange=e=>{db.prefs.enter=!!+e.target.value;saveSoon()};
 $('#idleTime').onchange=e=>{db.prefs.idle=+e.target.value;saveSoon()};
 act('guide',guide);act('createBackup',async()=>{
   const b=$('#createBackup');b.disabled=true;
   try{await makeBackup();await listBackups();notice('加密备份已保存')}finally{b.disabled=false}
 });
 listBackups().catch(e=>error(e.message))
}
async function makeBackup(){await write();return call('backupCreate')}
const backupLabel=k=>{const old=k.replace(/-m1$/,'');return old.slice(0,4)+'-'+old.slice(4,6)+'-'+old.slice(6,8)+' '+old.slice(9,11)+':'+old.slice(11,13)+':'+old.slice(13,15)+' · '+old.slice(-4)};
const backupIntegrity=p=>p.manifest?'已通过加密清单与附件校验':'旧版备份 · 无校验清单，已检查本机解密及附件引用';
function backupSummary(data,p){
 const count=data.chats.reduce((s,c)=>s+c.msgs.length,0);
 return '<p>'+data.accounts.length+' 个联系人 · '+data.chats.filter(c=>c.group).length+' 个群聊 · '+count+' 条记录 · '+p.attachments+' 个附件副本</p><p class="hint">'+esc(backupIntegrity(p))+'</p>';
}
async function listBackups(){
 const div=$('#snapshots');if(!div)return;
 const keys=await call('backupList');
 div.innerHTML=keys.map(k=>'<div class="row"><span class="fill">'+esc(backupLabel(k))+'<br><small>'+(k.endsWith('-m1')?'含完整性清单':'旧版备份')+'</small></span>'+btn('r'+k,'预览与恢复',null,'border')+'</div>').join('')||'<small>还没有备份</small>';
 keys.forEach(k=>act('r'+k,()=>previewBackup(k)))
}
async function previewBackup(key){
 if(batch||closingPages)return notice('批量操作结束后再恢复。');
 if(jobs.size)return notice('请等任务完成或先停止，再恢复。');
 const preview=await call('backupPreview',{key});
 const data=migrate(JSON.parse(preview.json));
 const added=db.accounts.filter(a=>!data.accounts.some(m=>m.id===a.id));
 modal('恢复本机备份','<div class="box">'+esc(backupLabel(key))+'</div>'+backupSummary(data,preview)+
 '<p>将会话、设置和资料还原到此时。现有内容会先自动备份，之后添加的 '+added.length+' 个联系人及其私聊会保留。已打开的网页需重新接入，登录目录不变。</p>',btn('restoreNow','先备份再恢复',null,'primary'));
 act('restoreNow',async()=>{
   if(jobs.size||batch||closingPages)throw Error('请先停止所有任务和网页批量操作。');
   const b=$('#restoreNow');b.disabled=true;$('#dismiss').disabled=true;
   try{
     const next=structuredClone(data);
     // Re-evaluate additions in case the model changed while the preview was open.
     for(const m of db.accounts.filter(a=>!data.accounts.some(x=>x.id===a.id))){
       next.accounts.push(m);next.chats.push(direct(m.id));next.stats[m.id]=db.stats[m.id]||0;
     }
     const active=new Set(next.accounts.map(x=>x.id));
     const bins=new Map([...next.removed,...db.removed].filter(x=>!active.has(x.account.id)).map(x=>[x.account.id,x]));
     next.removed=[...bins.values()];ensureDirect(next);
     await write();
     await call('backupRestore',{key,json:JSON.stringify(next),stamp:preview.stamp});
     linked.clear();for(const s of slots.values())s.status='需重新接入';
     db=next;await loadProviders();appearance();activeId=firstVisible();
     if(docked)await call('hide');
     closePop();navigate('inbox');notice('恢复完成 · 已自动保留恢复前的版本')
   }finally{b.disabled=false;if($('#dismiss'))$('#dismiss').disabled=false}
 })
}
async function showStartupRecovery(failure){
 // No normal navigation, account loading, or automatic send occurs in this screen.
 $('nav').hidden=true;$('#left').hidden=true;
 const main=$('#main');
 main.innerHTML='<section class="cnt"><h1>本地记录暂时无法打开</h1><p class="hint">已阻止初始化覆盖，原记录和网页登录目录未被删除。请先核对错误，再选择恢复。不要手动删除 data 目录。</p><div class="record" id="startupError"></div><div class="record"><h2>从本机备份恢复</h2><p class="hint">恢复只还原会话、联系人显示资料和附件；登录目录保持原样。当前状态不可读时，备份之后新增的联系人或记录可能无法自动合并。原状态文件会单独归档，以便后续人工恢复。</p><div id="startupBackups">正在检查…</div></div></section>';
 $('#startupError').textContent=failure?.message||'无法读取本地记录';
 const list=$('#startupBackups');
 try{
   const keys=await call('backupList');
   list.innerHTML=keys.map(k=>'<div class="row"><span class="fill">'+esc(backupLabel(k))+'</span>'+btn('recover'+k,'检查并预览',null,'border')+'</div>').join('')||'<p>没有可供恢复的本机备份。请退出 MuseHub，保留整个 data 目录并联系支持。不会创建新账号配置。</p>';
   for(const key of keys)act('recover'+key,async()=>{
     const p=await call('backupPreview',{key}),data=migrate(JSON.parse(p.json));
     modal('恢复本机备份','<div class="box">'+esc(backupLabel(key))+'</div>'+backupSummary(data,p)+
       '<p>确认后先归档原状态，再恢复已验证的备份。登录配置不会删除或重建。备份之后新增的记录可能需人工恢复；成功后请手动退出并重新启动。</p>',btn('recoverConfirm','归档原状态并恢复',null,'primary'));
     act('recoverConfirm',async()=>{
       const b=$('#recoverConfirm'),cancel=$('#dismiss');b.disabled=cancel.disabled=true;
       const popup=$('#popup'),prevent=e=>e.preventDefault();popup.addEventListener('cancel',prevent);
       try{
         await call('backupRestore',{key,recovery:'1',stamp:p.stamp});closePop();
         main.innerHTML='<section class="cnt"><h1>备份已恢复</h1><p class="hint">请退出 MuseHub 并手动重启，确认联系人与会话。原有状态文件（如存在）已归档，未自动打开网页或发送消息。</p></section>';
       }finally{popup.removeEventListener('cancel',prevent);b.disabled=cancel.disabled=false}
     })
   })
 }catch(e){list.textContent='暂时无法读取备份列表：'+e.message+'。请退出并保留 data 目录。'}
}