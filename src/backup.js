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
 <div id="snapshots"></div></div><div class="row"><small class="fill">MuseHub 3.0.0 · Windows</small>${btn('guide','使用说明','help','plain')}</div>`);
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
const backupLabel=k=>`${k.slice(0,4)}-${k.slice(4,6)}-${k.slice(6,8)} ${k.slice(9,11)}:${k.slice(11,13)}:${k.slice(13,15)} · ${k.slice(-4)}`;
async function listBackups(){
 const div=$('#snapshots');if(!div)return;
 const keys=await call('backupList');
 div.innerHTML=keys.map(k=>`<div class="row"><span class="fill">${esc(backupLabel(k))}</span>${btn('r'+k,'预览与恢复',null,'border')}</div>`).join('')||'<small>还没有备份</small>';
 keys.forEach(k=>act('r'+k,()=>previewBackup(k)))
}
async function previewBackup(key){
 if(batch||closingPages)return notice('批量操作结束后再恢复。');
 if(jobs.size)return notice('请等任务完成或先停止，再恢复。');
 const data=migrate(JSON.parse(await call('backupRead',{key})));
 const added=db.accounts.filter(a=>!data.accounts.some(m=>m.id===a.id));
 const count=data.chats.reduce((s,c)=>s+c.msgs.length,0);
 modal('恢复本机备份',`<div class="box">${esc(backupLabel(key))}</div>
 <p>${data.accounts.length} 个联系人 · ${data.chats.filter(c=>c.group).length} 个群聊 · ${count} 条记录</p>
 <p>将会话、设置和资料还原到此时。现有内容会先自动备份，之后添加的 ${added.length} 个联系人及其私聊会保留。已打开的网页需重新接入，登录目录不变。</p>`,btn('restoreNow','先备份再恢复',null,'primary'));
 act('restoreNow',async()=>{
   if(jobs.size)throw Error('请先停止所有任务。');
   const b=$('#restoreNow');b.disabled=true;$('#dismiss').disabled=true;
   try{
     const next=structuredClone(data);
     for(const m of added){
       next.accounts.push(m);next.chats.push(direct(m.id));next.stats[m.id]=db.stats[m.id]||0;
     }
     const active=new Set(next.accounts.map(x=>x.id));
     const bins=new Map([...next.removed,...db.removed].filter(x=>!active.has(x.account.id)).map(x=>[x.account.id,x]));
     next.removed=[...bins.values()];
     ensureDirect(next);
     await makeBackup();
     await call('backupFiles',{key});await call('detach');linked.clear();
     for(const s of slots.values())s.status='需重新接入';
     await call('save',{json:JSON.stringify(next)});
     db=next;await loadProviders();appearance();activeId=firstVisible();
     if(docked)await call('hide');
     closePop();navigate('inbox');notice('恢复完成 · 已自动保留恢复前的版本')
   }finally{b.disabled=false;if($('#dismiss'))$('#dismiss').disabled=false}
 })
}
