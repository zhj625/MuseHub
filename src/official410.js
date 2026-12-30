// The official private workspace is an independent native browser surface.
// It owns no relay slot, never attaches a local conversation, and does not
// inspect or mirror the website DOM. Legacy local records remain accessible.
let official410Account='',official410Requested='',official410Visible='',official410Epoch=0,official410Frame=0,official410Observer=null,official410Installed=false,official410Failed='',official410LastRect='',official410LegacyOverlay=false,official410QueryPending=false;
const official410Choices=()=>db.accounts.filter(a=>a?.id&&!a.provider);
function official410Remember(id){
 official410Account=id;
 // This is a presentation preference only; it is not a conversation binding.
 try{if(!mode)localStorage.setItem('MuseHub.official410.account',id)}catch{}
}
function official410Choose(){
 const choices=official410Choices(),valid=id=>choices.some(a=>a.id===id);
 let stored='';try{if(!mode)stored=localStorage.getItem('MuseHub.official410.account')||''}catch{}
 return valid(official410Account)?official410Account:valid(stored)?stored:valid(current()?.ids?.[0])&&!current()?.group?current().ids[0]:choices[0]?.id||'';
}
function official410Enabled(){return screen==='official'}
function official410Suspend(){
 // Invalidate every in-flight show before posting a hide. Native also guards
 // stale completions; neither operation releases a website's drafts.
 if(!official410Requested&&!official410Visible)return;
 ++official410Epoch;
 official410Requested=official410Visible=official410LastRect='';
 call('directHide').catch(()=>{});
}
function official410Schedule(){
 if(official410Frame)return;
 official410Frame=requestAnimationFrame(()=>{official410Frame=0;official410Sync()});
}
function official410Rectangle(el){
 const r=el.getBoundingClientRect();
 if(r.width<1||r.height<1)return null;
 // CSS pixels, native maps to its own client pixels using viewport ratios.
 return {x:r.left,y:r.top,w:r.width,h:r.height,viewportW:innerWidth,viewportH:innerHeight};
}
function official410Blocked(){
 return !official410Enabled()||!official410Account||official410LegacyOverlay||official410QueryPending||!!$('#popup')?.open||document.body.classList.contains('drawer')||!!document.hidden;
}
function official410SetStatus(message,failed=false){
 const status=$('#official410Status'),retry=$('#official410Retry');
 if(status){status.textContent=message;status.hidden=!message}
 if(retry)retry.hidden=!failed;
}
async function official410Sync(){
 const region=$('#official410Viewport'),a=official410Choices().find(x=>x.id===official410Account);
 if(!region||!a||official410Blocked()){official410Suspend();return}
 if(official410Failed===a.id)return;
 const rect=official410Rectangle(region);
 if(!rect){official410Suspend();return}
 const key=JSON.stringify(rect);
 if(official410Requested===a.id){
   if(official410LastRect!==key){
     official410LastRect=key;
     call('directLayout',{id:a.id,...rect}).catch(()=>{});
   }
   return
 }
 // Native accepts latest intent; queue a hide before changing from one view
 // to another. It never closes the prior WebView or switches its history.
 official410Suspend();
 const epoch=++official410Epoch;
 official410Requested=a.id;official410LastRect=key;official410SetStatus('正在打开 Muse 官网…');
 try{
   const result=await call('directShow',{id:a.id,name:a.name,...rect});
   if(epoch!==official410Epoch||official410Requested!==a.id)return;
   if(result?.visible!==true){official410Requested='';official410Visible='';official410Failed=a.id;official410SetStatus('官网尚未打开，请重试。',true);return}
   official410Visible=a.id;official410SetStatus('');
   // Region may have moved while controller was preparing; send latest bounds.
   const latest=official410Rectangle(region);
   if(latest&&JSON.stringify(latest)!==key){official410LastRect=JSON.stringify(latest);call('directLayout',{id:a.id,...latest}).catch(()=>{})}
 }catch(e){
   if(epoch!==official410Epoch||official410Requested!==a.id)return;
   official410Requested=official410Visible='';official410Failed=a.id;
   official410SetStatus('无法打开 Muse 官网：'+String(e?.message||'请重试'),true)
 }
}
function official410Install(){
 if(official410Installed)return;official410Installed=true;
 const changed=()=>{if(official410Blocked())official410Suspend();else official410Schedule()};
 const resized=()=>{official410LastRect='';changed()};
 window.addEventListener('resize',resized);window.visualViewport?.addEventListener('resize',resized);document.addEventListener('visibilitychange',changed);
 // Modal and narrow-drawer paint must never sit behind an overlapping native
 // child window. Explicit pre-open hooks hide it; observer covers all callers
 // and resumes the existing view after dismissing an overlay.
 new MutationObserver(changed).observe(document.body,{attributes:true,attributeFilter:['class']});
 const popup=$('#popup');if(popup)new MutationObserver(changed).observe(popup,{attributes:true,attributeFilter:['open']});
 official410Observer=new ResizeObserver(()=>{if(official410Enabled())official410Schedule()});
}
function official410Select(id){
 if(!official410Choices().some(a=>a.id===id))return;
 if(official410Account!==id){
   official410Suspend();official410Remember(id);official410Failed='';
 }
 if(!official410Enabled()){navigate('official');return}
 studioDrawerClose(false);official410List();official410Footer();official410Mount()
}
function official410List(){
 const list=$('#list');if(!list)return;
 const focused=document.activeElement?.dataset?.officialAccount;
 const rows=official410Choices().filter(a=>!filter||[a.name,a.group,a.role,a.note].some(s=>String(s||'').toLowerCase().includes(filter)));
 list.innerHTML=rows.map(a=>`<button type="button" class="official410-account item ${a.id===official410Account?'active':''}" data-official-account="${esc(a.id)}" aria-current="${a.id===official410Account?'page':'false'}" title="${esc(a.name)}">${face(a)}<span class="mid"><b class="cut">${esc(a.name)}</b>${typeof quota341Compact==='function'?quota341Compact(a):''}</span></button>`).join('')||'<div class="v4-session-empty">'+(filter?'暂无匹配账号':'还没有 Muse 账号')+'</div>';
 $$('[data-official-account]').forEach(b=>{b.onclick=()=>official410Select(b.dataset.officialAccount);if(focused===b.dataset.officialAccount)b.focus({preventScroll:true})});
 // Removal or restoration may invalidate the selected account without a route
 // change. Switch only to a currently present account; never its legacy slot.
 if(official410Account&&!official410Choices().some(a=>a.id===official410Account)){
   official410Suspend();official410Remember(official410Choose());official410Failed='';official410Footer();official410Mount();
 }
}
function official410Footer(){
 const bottom=$('#bottom');if(!bottom)return;
 bottom.innerHTML='<button type="button" class="plain official410-footer" id="official410Quota">'+icon('stack')+'<span>账号额度</span></button><button type="button" class="plain official410-footer" id="official410Manage">'+icon('cog')+'<span>账号管理</span></button>';
 const c=direct(official410Account);
 $('#official410Quota').disabled=!c;
 act('official410Quota',()=>{if(!direct(official410Account))return;official410Suspend();studioDrawerClose(false);official410QuotaOpen()});
 act('official410Manage',()=>{studioDrawerClose(false);navigate('accounts')});
}
function official410Mount(){
 official410Install();
 if(official410Observer)official410Observer.disconnect();
 const account=official410Choices().find(a=>a.id===official410Account),main=$('#main');
 main.innerHTML='<div class="official410-mobilebar">'+btn('back','账号与群组导航','menu')+'<strong class="cut">'+esc(account?.name||'MuseHub')+'</strong></div>'+
 (account?'<div id="official410Viewport" aria-label="Muse 官网对话区域"><div class="official410-placeholder"><p id="official410Status" role="status" aria-live="polite">正在打开 Muse 官网…</p><button id="official410Retry" class="border" type="button" hidden>重新打开</button></div></div>':'<div class="official410-empty"><span class="logo" aria-hidden="true"></span><h2>添加 Muse 账号</h2><p>登录后直接使用 Muse 官网对话。群聊仍在左侧。</p><button id="official410AddFirst" class="primary" type="button">'+icon('plus')+'添加账号</button></div>');
 act('back',studioDrawerToggle);$('#back')?.setAttribute('aria-controls','left');$('#back')?.setAttribute('aria-expanded',String(studioDrawerActive));
 act('official410AddFirst',()=>editAccount());act('official410Retry',()=>{official410Failed='';official410Schedule()});
 const region=$('#official410Viewport');if(region)official410Observer?.observe(region);
 if(account&&official410Visible===account.id)official410SetStatus('');
 else if(account&&official410Failed===account.id)official410SetStatus('官网尚未打开，请重试。',true);
 official410Schedule()
}
function official410Navigate(){
 // Existing local state is untouched. There is no startup bulk attachment.
 // Native directShow may hide an existing legacy pane but refuses when a
 // manual binding operation is pending. Do not bypass that native guard.
 official410LegacyOverlay=false;
 official410Remember(official410Choose());official410List();official410Footer();official410Mount()
}
// Reuse verified account-specific quota reader only for an existing relay slot.
 // The official browser is not opened, attached, inspected or queried by this.
 function official410QuotaOpen(){
  const a=find(official410Account),c=a&&direct(a.id);if(!c||a.provider)return;
  const entry=quota3411ChatEntries(c,[a.id])[0],slot=entry?.slot;
  const busy=()=>!!((typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342QueueRunning||quota342Pending||quota343Running||jobs.size||batch||closingPages||docked||typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,slot));
  const canQuery=!!slot&&!busy();
  modal('账号额度',`<div id="official410QuotaModal"><p class="hint">下方显示最近保存的额度。实际额度以官网设置中的 Usage 为准。</p>${studioQuota349Rows(c)}<p class="hint">${slot?(canQuery?'只查询已验证的本账号连接，不改变官网对话。':'有其他操作正在进行；请完成后重新打开额度。'):'当前没有已验证的本地连接可查询，可直接查看官网用量，或前往账号管理。'}</p><div class="flex"><button type="button" id="studioQuotaQueryModal" class="border"${slot?(canQuery?'':' disabled'):' hidden'}>查询额度</button><button type="button" id="official410QuotaManage" class="plain">账号管理</button></div></div>`);
  act('official410QuotaManage',()=>{closePop();navigate('accounts');manageAccount(a)});
  act('studioQuotaQueryModal',async()=>{
   if(screen!=='official'||official410Account!==a.id||find(a.id)!==a||!slot||busy()||quota343Link(a,slot)!==slot)return notice('账号或操作状态已变化，请重新核对。');
   official410QueryPending=true;closePop();
   const valid=()=>official410QueryPending&&screen==='official'&&official410Account===a.id&&find(a.id)===a&&!$('#popup')?.open&&!docked&&quota343Link(a,slot)===slot&&!quota342Busy(a,slot);
   try{
    const r=await quota342Refresh(a,null,{slot,valid});
    if(r==='throttled')notice('额度读取频繁，请稍后再试。');
    else if(r==='cancelled'||r==='changed')notice('账号或页面状态变化，已停止读取。');
    else if(r==='busy')notice('有其他操作正在进行。');
   }finally{
    official410QueryPending=false;
    if(screen==='official'&&official410Account===a.id&&find(a.id)===a&&!$('#popup')?.open)official410QuotaOpen();
    else official410Schedule();
   }
  });
 }
function official410Pick(){
 const accounts=official410Choices();
 if(!accounts.length){editAccount();return}
 modal('打开 Muse 官网',`<p class="hint">通过官网自己的新建对话按钮创建或切换聊天。</p><label for="official410PickAccount">选择账号</label><select id="official410PickAccount">${accounts.map(a=>`<option value="${esc(a.id)}"${a.id===official410Account?' selected':''}>${esc(a.name)}</option>`).join('')}</select>`,btn('official410PickOpen','打开官网',null,'primary'));
 act('official410PickOpen',()=>{const id=$('#official410PickAccount')?.value;closePop();official410Select(id)});
 $('#official410PickAccount')?.focus({preventScroll:true})
}
