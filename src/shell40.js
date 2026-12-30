// Unified navigation: the official browser is the normal private chat, and
// explicit legacy local conversation creation remains available separately.
function shell40EligibleAccounts(state){
 return (state?.accounts||[]).filter(a=>a&&a.id&&!a.provider)
}
function shell40OpenNew(){
 if(typeof privateSessionBusy==='function'&&privateSessionBusy())return notice('已有独立会话正在新建，请先完成或取消。');
 modal('新建',`<div class="shell40-new-menu">
 <button id="shell40NewOfficial" type="button" class="shell40-new-choice">${icon('chat')}<span><b>打开 Muse 官网</b><small>直接使用官网新建和切换对话，无需接入</small></span>${icon('right')}</button>
 <button id="shell40NewPrivate" type="button" class="shell40-new-choice">${icon('clock')}<span><b>新建本地独立对话（旧版）</b><small>仅用于旧版 MuseHub 本地对话记录</small></span>${icon('right')}</button>
 <button id="shell40NewGroup" type="button" class="shell40-new-choice">${icon('users')}<span><b>新建群聊</b><small>选择参与协作的成员</small></span>${icon('right')}</button>
 <button id="shell40NewAccount" type="button" class="shell40-new-choice">${icon('plus')}<span><b>添加账号</b><small>添加独立的 Muse 登录位置</small></span>${icon('right')}</button>
 </div>`);
 act('shell40NewOfficial',official410Pick);
 act('shell40NewPrivate',shell40PickPrivate);
 act('shell40NewGroup',()=>groupEditor());
 act('shell40NewAccount',()=>editAccount());
 $('#shell40NewOfficial')?.focus({preventScroll:true});
}
function shell40PickPrivate(){
 if(typeof privateSessionBusy==='function'&&privateSessionBusy())return error('已有独立会话正在新建，请先完成或取消。');
 const accounts=shell40EligibleAccounts(db).filter(a=>!!direct(a.id));
 if(!accounts.length){
  modal('新建独立对话','<div class="shell40-empty"><p>先添加一个 Muse 账号，再创建独立对话。</p></div>',btn('shell40AddFirst','添加账号','plus','primary'));
  act('shell40AddFirst',()=>editAccount());return;
 }
 const active=current(),selected=active&&!active.group&&accounts.some(a=>a.id===active.ids[0])?active.ids[0]:accounts[0].id;
 modal('新建独立对话',`<p class="hint">只会新建独立的官网对话，你原来的主聊天、历史和草稿不受影响。</p><label for="shell40PrivateAccount">选择 Muse 账号</label><select id="shell40PrivateAccount">${accounts.map(a=>`<option value="${esc(a.id)}"${a.id===selected?' selected':''}>${esc(a.name)}</option>`).join('')}</select>`,btn('shell40CreatePrivate','新建并接入',null,'primary'));
 act('shell40CreatePrivate',async()=>{
  const id=$('#shell40PrivateAccount')?.value,account=find(id),main=direct(id);
  if(!account||account.provider||!main||!shell40EligibleAccounts(db).some(a=>a.id===id))return error('账号已变化，请重新选择。');
  if(typeof private402Requested==='function'&&private402Requested())return error('已有独立会话正在准备或创建。');
  // Keep the selected origin if possible; otherwise navigate locally only.
  const origin=current(),chosen=origin&&!origin.group&&origin.ids[0]===id?origin:main;
  closePop();enter(chosen,null,{keepPane:true,skipWake:true});
  if(screen!=='inbox'||current()!==chosen)return;
  const created=await startPrivateSession(id);
  if(created&&current()===created&&screen==='inbox'&&!$('#popup')?.open)$('#draft')?.focus({preventScroll:true});
 });
 $('#shell40PrivateAccount')?.focus({preventScroll:true})
}
let shell40ShortcutsInstalled=false;
function shell40InstallShortcuts(){
 if(shell40ShortcutsInstalled||typeof document==='undefined'||typeof document.addEventListener!=='function')return;
 shell40ShortcutsInstalled=true;
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat||$('#popup')?.open||!e.ctrlKey||e.altKey||e.metaKey)return;
  const key=String(e.key||'').toLowerCase();
  if(key==='k'&&!e.shiftKey){
    // Search is explicit navigation. Never dispatch a message.
    let query=$('#query');
    if(!query){navigate('official');query=$('#query')}
    if(studioDrawerNarrow())studioDrawerOpen();
    if(query){e.preventDefault();query.focus();query.select?.()}
  }else if(key==='n'&&e.shiftKey){
    e.preventDefault();shell40OpenNew();
  }else if(key==='a'&&e.shiftKey){
    const active=document.activeElement;
    if(active?.matches?.('input,textarea,[contenteditable="true"]'))return;
    e.preventDefault();navigate('accounts');if(studioDrawerNarrow())studioDrawerOpen();
    const query=$('#query');if(query){query.focus();query.select?.()}
  }
 });
}
