// Local conversation organization. Never changes native slot IDs, canonical child titles, context, or transport.
const v4SessionFolded=new Set();
let v4SessionView='active',v4SessionEditBusy=false;
const v4SessionOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj||{},key);
function v4SessionIdentity(c){
 if(!c||typeof c.id!=='string'||!/^[A-F0-9]{12}$/.test(c.id)||!Array.isArray(c.ids))return null;
 if(c.group)return {kind:'group',owner:''};
 if(c.ids.length!==1||!/^[A-F0-9]{12}$/.test(c.ids[0]))return null;
 return {kind:c.privateSession===true?'child':'main',owner:c.ids[0]}
}
function v4SessionRecords(state){
 return [...(Array.isArray(state?.chats)?state.chats:[]),...(Array.isArray(state?.removed)?state.removed:[]).flatMap(r=>[r.dm,...(Array.isArray(r.privateSessions)?r.privateSessions:[])])].filter(Boolean)
}
function v4SessionValidAlias(alias){
 return typeof alias==='string'&&alias===alias.trim()&&alias.length<=48&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(alias)
}
function v4SessionEntry(state,c){
 const identity=v4SessionIdentity(c),box=state?.prefs?.sessionV4;
 if(!identity||box?.version!==1||!v4SessionOwn(box.entries,c.id))return null;
 const e=box.entries[c.id];
 return e&&typeof e==='object'&&!Array.isArray(e)&&e.kind===identity.kind&&e.owner===identity.owner&&v4SessionValidAlias(e.alias)&&typeof e.archived==='boolean'?{...identity,alias:e.alias,archived:e.archived}:null
}
function v4SessionArchived(c,state=db){return v4SessionEntry(state,c)?.archived===true}
function v4SessionAlias(c,state=db){return v4SessionEntry(state,c)?.alias||''}
function v4SessionDisplayName(c,state=db){
 const alias=v4SessionAlias(c,state);
 if(c.group)return alias||c.title;
 const account=state.accounts?.find(a=>a.id===c.ids[0])?.name||'联系人';
 if(c.privateSession===true)return account+' · '+(alias||c.title);
 return alias?account+' · '+alias:account
}
function v4SessionVisibleRows(rows,query,state=db,view=v4SessionView){
 const needle=String(query||'').trim().toLowerCase(),match=x=>String(x??'').toLowerCase().includes(needle);
 // Archived records are reversible view metadata; legacy hidden records must never reappear as archived.
 return rows.filter(c=>!c.hidden&&v4SessionArchived(c,state)===(view==='archived')&&(!needle||
  match(v4SessionDisplayName(c,state))||match(c.title)||(!c.group&&match(c.privateSession===true?'独立会话 新对话':'主聊天'))||
  (!c.group&&(()=>{const a=state.accounts.find(a=>a.id===c.ids[0]);return !!a&&match([a.group,a.role,a.note].join(' '))})())||
  (c.msgs||[]).some(m=>match(m.text))))
}
function v4SessionGrouped(rows,state=db){
 const groups=new Map();
 for(const c of rows){
  const account=!c.group?state.accounts.find(a=>a.id===c.ids[0]):null;
  const key=account?'account:'+account.id:'thread:'+c.id;
  if(!groups.has(key))groups.set(key,{key,account,rows:[],pinned:false,when:0,unread:0});
  const g=groups.get(key);g.rows.push(c);g.pinned=g.pinned||!!c.pinned;g.when=Math.max(g.when,Number(c.when)||0);g.unread+=Number(c.unread)||0
 }
 const sortRows=(a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||Number(a.privateSession===true)-Number(b.privateSession===true)||(Number(b.when)||0)-(Number(a.when)||0);
 const sorted=[...groups.values()];
 for(const g of sorted)g.rows.sort(sortRows);
 return sorted.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.when-a.when)
}
function v4SessionExpanded(group,query){return !!query||!v4SessionFolded.has(group.key)}
function v4SessionToggleFold(key){if(v4SessionFolded.has(key))v4SessionFolded.delete(key);else v4SessionFolded.add(key)}
function v4SessionReveal(c){if(!c)return;v4SessionView=v4SessionArchived(c)?'archived':'active';if(!c.group)v4SessionFolded.delete('account:'+c.ids[0])}
function v4SessionFocusAction(c){if(typeof document==='undefined')return;const nodes=document.querySelectorAll('[data-v4-session-menu]');const el=[...nodes].find(x=>x.dataset.v4SessionMenu===c.id);if(el)el.focus({preventScroll:true});else document.querySelector('[data-v4-session-scope][aria-pressed="true"]')?.focus({preventScroll:true})}

function v4SessionMigrate(state){
 const box=state.prefs?.sessionV4;
 if(box===undefined)return state;
 // Unknown format is not silently normalized or overwritten. Neither aliases nor archive state change data format v4.
 if(!box||typeof box!=='object'||Array.isArray(box)||box.version!==1||!box.entries||typeof box.entries!=='object'||Array.isArray(box.entries))
  throw Error('会话整理数据版本不兼容，已保留原文件。');
 const entries={};
 for(const c of v4SessionRecords(state)){
  if(!v4SessionOwn(box.entries,c.id))continue;
  const e=v4SessionEntry(state,c);
  if(!e||v4SessionOwn(entries,c.id))throw Error('会话整理数据归属异常，已保留原文件。');
  entries[c.id]=e
 }
 // Only identities actually present (including removed-account backups) can own metadata.
 state.prefs.sessionV4={version:1,entries};return state
}
function v4SessionMerge(next,current){
 if(!next.prefs?.sessionV4&&!current.prefs?.sessionV4)return next;
 const entries={},currentRecords=new Map();
 for(const c of v4SessionRecords(current))currentRecords.set(c.id,(currentRecords.get(c.id)||0)+1);
 for(const c of v4SessionRecords(next)){
  // Current metadata wins only with a real, unique current record matching this identity.
  // Keep empty alias/false archive tombstones, but never reattach orphan metadata on ID reuse.
  const e=(currentRecords.get(c.id)===1?v4SessionEntry(current,c):null)||v4SessionEntry(next,c);
  if(e){if(v4SessionOwn(entries,c.id))throw Error('会话整理数据归属异常，已保留原文件。');entries[c.id]=e}
 }
 next.prefs.sessionV4={version:1,entries};return next
}
function v4SessionPut(state,c,patch){
 const identity=v4SessionIdentity(c);
 if(!identity||!state.chats.includes(c)||c.hidden||v4SessionRecords(state).filter(x=>x.id===c.id).length!==1)throw Error('会话已变更，请重新选择。');
 const previous=v4SessionEntry(state,c)||{...identity,alias:'',archived:false};
 const next={...previous};
 if(v4SessionOwn(patch,'alias')){
  if(typeof patch.alias!=='string'||!v4SessionValidAlias(patch.alias.trim()))throw Error('名称须为 0–48 个字符，不能包含控制字符。');
  next.alias=patch.alias.trim()
 }
 if(v4SessionOwn(patch,'archived')){
  if(typeof patch.archived!=='boolean')throw Error('无效的归档状态。');
  next.archived=patch.archived
 }
 const box=state.prefs.sessionV4;
 if(box&&(box.version!==1||!box.entries||typeof box.entries!=='object'||Array.isArray(box.entries)))throw Error('会话整理格式异常，已保留原数据。');
 state.prefs.sessionV4={version:1,entries:{...(box?.entries||{}),[c.id]:next}};
 return next
}
function v4SessionCanArchive(c){
 return !jobs.has(c.id)&&!(typeof preparing!=='undefined'&&preparing.has(c.id))&&!(typeof checking!=='undefined'&&checking.has(c.id))&&
  !(typeof chatDispatchHeld==='function'&&chatDispatchHeld(c))&&!(typeof privateSessionBusy==='function'&&privateSessionBusy())
}
async function v4SessionChange(c,patch){
 if(v4SessionEditBusy||!c||byId(c.id)!==c||c.hidden)throw Error('会话状态已变化，请重试。');
 if(v4SessionOwn(patch,'archived')&&patch.archived&&!v4SessionCanArchive(c))throw Error('请先结束本会话正在进行的任务，再归档。');
 const state=db,old=state.prefs.sessionV4,had=v4SessionOwn(state.prefs,'sessionV4'),pinned=c.pinned;
 v4SessionEditBusy=true;
 let updated,persisted=false;
 try{
  if(v4SessionOwn(patch,'pinned')){
   if(typeof patch.pinned!=='boolean')throw Error('无效的置顶状态。');
   c.pinned=patch.pinned
  }
  if(v4SessionOwn(patch,'alias')||v4SessionOwn(patch,'archived'))v4SessionPut(state,c,patch);
  updated=state.prefs.sessionV4;
  await write();persisted=true;
  if(db!==state||byId(c.id)!==c)return false;
  if(v4SessionOwn(patch,'archived'))v4SessionView=patch.archived?'archived':'active';
  if(typeof update==='function')update();
  if(v4SessionOwn(patch,'alias')&&typeof document!=='undefined'&&typeof current==='function'&&current()===c&&typeof studioPrivateTitle==='function'){
   const title=document.querySelector('#main header .title h2');if(title)title.textContent=studioPrivateTitle(c)
  }
  return true
 }catch(e){
  if(!persisted&&db===state){
   if(state.prefs.sessionV4===updated){if(had)state.prefs.sessionV4=old;else delete state.prefs.sessionV4}
   if(byId(c.id)===c&&v4SessionOwn(patch,'pinned')&&c.pinned===patch.pinned)c.pinned=pinned
  }
  throw e
 }finally{v4SessionEditBusy=false}
}
function v4SessionRename(c){
 const currentAlias=v4SessionAlias(c);
 modal('重命名会话',`<label for="v4SessionName">本地显示名称</label><input id="v4SessionName" maxlength="48" value="${esc(currentAlias)}" placeholder="留空恢复原名称"><p class="hint">仅更改 MuseHub 中的显示名称，不修改官网对话或联系人名称。</p>`,btn('v4SessionRenameSave','保存',null,'primary'));
 const input=$('#v4SessionName');input?.focus();input?.select();
 act('v4SessionRenameSave',async()=>{
  if(await v4SessionChange(c,{alias:input.value})){closePop();v4SessionFocusAction(c);notice('会话名称已更新。')}
 })
}
function v4SessionMenu(c){
 if(!c||byId(c.id)!==c)return;
 if(c.hidden)return threadMenu(c);
 const archived=v4SessionArchived(c),pin=c.pinned?'取消置顶':'置顶会话';
 modal(v4SessionDisplayName(c),`<div class="menu">${btn('v4SessionRename','重命名','edit','border')}${btn('v4SessionPin',pin,'pin','border')}${btn('v4SessionArchive',archived?'恢复到消息列表':'归档会话','folder','border')}${btn('v4SessionLegacy','其他会话操作','cog','border')}</div><p class="hint">归档只隐藏消息列表入口，保留全部消息、草稿、附件、接入和权限。可从已归档列表恢复。</p>`);
 act('v4SessionRename',()=>v4SessionRename(c));
 act('v4SessionPin',async()=>{if(await v4SessionChange(c,{pinned:!c.pinned})){closePop();v4SessionFocusAction(c);notice(c.pinned?'已置顶。':'已取消置顶。')}});
 act('v4SessionArchive',async()=>{if(await v4SessionChange(c,{archived:!archived})){closePop();v4SessionFocusAction(c);notice(archived?'已恢复到消息列表。':'已归档，可随时恢复。')}});
 // Keep the existing explicit destructive controls (which retain their independent confirmations) accessible.
 act('v4SessionLegacy',()=>threadMenu(c))
}
