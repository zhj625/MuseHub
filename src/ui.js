const tabs={official:['官网私聊','chat'],groups:['群聊','users'],inbox:['本地记录','clock'],people:['联系人','user'],files:['文件','folder'],accounts:['账号','stack'],settings:['设置','cog']};
const areaNames={files:'文件与知识库',accounts:'账号管理'};
const btn=(id,title,i,cls='ico')=>`<button type="button" class="${cls}" id="${id}" title="${esc(title)}" aria-label="${esc(title)}">${i?icon(i):''}${cls.includes('ico')?'':esc(title)}</button>`;
const act=(id,f)=>{const b=$('#'+id);if(b)b.onclick=async e=>{try{return await f(e)}catch(err){error(err.message)}}};
const av=c=>c.group?`<span class="groupFace" role="img" aria-label="群聊"></span>`:face(find(c.ids[0]));
const time=t=>t?new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
const day=t=>new Date(t).toLocaleDateString('zh-CN');
const stamp=t=>t?(day(t)===day(Date.now())?time(t):new Date(t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})):'';
const studioPrivateChild=c=>!!c&&(typeof isPrivateSession==='function'?isPrivateSession(c):c.privateSession===true);
const direct=id=>typeof privateMain==='function'?privateMain(db,id):db.chats.find(c=>!c.group&&!studioPrivateChild(c)&&c.ids[0]===id);
const studioPrivateAccount=c=>!c?.group&&!!c?.ids?.[0]&&!!find(c.ids[0])&&!find(c.ids[0]).provider;
const studioPrivateKind=c=>studioPrivateChild(c)?c.title||'新对话':'主聊天';
const studioPrivateTitle=c=>studioPrivateAccount(c)&&!studioPrivateChild(c)?nameOf(c)+' · 主聊天':nameOf(c);
const studioPrivateChatSlot=c=>typeof slot==='function'?slot(c,c.ids[0]):studioPrivateChild(c)?c.id:c.ids[0];
function studioPrivatePending(){return (typeof privateSessionPending!=='undefined'?privateSessionPending:null)||(typeof private402Queued!=='undefined'?private402Queued:null)}
function studioLeavePrivateCreation(chatId,to='inbox'){
 if(typeof private404BeginningRequest!=='undefined'&&private404BeginningRequest&&(to!=='inbox'||private404BeginningRequest.originChatId!==chatId))private404BeginningRequest.cancelled=true;
 const p=studioPrivatePending();
 if(p&&p.phase!=='cancelling'&&(to!=='inbox'||p.originChatId!==chatId)&&typeof cancelPrivateSessionCreate==='function'){
  try{Promise.resolve(cancelPrivateSessionCreate()).catch(()=>notice('取消新建会话未完成，请稍后核对。'))}catch{notice('取消新建会话未完成，请稍后核对。')}
 }
}
function privateSessionRefreshUI(){
 const b=$('#studioPrivateNew'),cancel=$('#studioPrivateCancel'),status=$('#studioPrivateStatus');
 if(!b||screen!=='inbox')return;
 const c=current(),p=studioPrivatePending(),own=!!p&&p.originChatId===c?.id&&p.accountId===c?.ids?.[0];
 const beginning=typeof private404Beginning!=='undefined'&&private404Beginning,busy=!!p||beginning;
 const label=({waiting:'正在准备新对话…',preparing:'新建并接入中…',saving:'保存新会话…',committing:'确认接入中…',cancelling:'取消中…'})[p?.phase]||'新建并接入中…';
 const message=({waiting:(p?.reason||'等待后台操作完成')+'，完成后将自动新建，无需停止原任务。',preparing:'正在新建独立会话并接入，原主聊天与草稿保持不变。',saving:'正在保存独立会话，原会话不变。',committing:'正在确认独立会话接入，不会发送消息。',cancelling:'正在取消新建，原会话保留。'})[p?.phase]||'正在处理独立会话的新建。';
 const latest=typeof private404OutcomeMessage==='function'?private404OutcomeMessage():'';
 const text=own?message:p?'另一会话正在完成或取消新建，请稍候。':beginning?'正在保存本次新建记录…':latest;
 b.textContent=own?label:beginning?'正在准备新对话…':'新建并接入';
 b.disabled=!!busy||!studioPrivateAccount(c)||typeof startPrivateSession!=='function';
 b.title=own?message:busy?'请等待当前独立会话操作结束':'为当前账号新建独立会话并自动接入，不改变主聊天';
 b.setAttribute('aria-label',b.textContent);b.setAttribute('aria-busy',String(!!busy));
 if(cancel){cancel.hidden=!p;cancel.disabled=!p||p.phase==='cancelling';cancel.setAttribute('aria-label','取消新建独立会话')}
 if(status){if(status.textContent!==text)status.textContent=text;status.hidden=!text}
 const dismiss=$('#studioPrivateOutcomeDismiss');if(dismiss)dismiss.hidden=!!busy||!latest||typeof private404Latest==='undefined'||!private404Latest?.terminal;
 const connectButton=$('#connect');if(connectButton&&studioPrivateAccount(c))connectButton.disabled=typeof privateSessionBusy==='function'&&privateSessionBusy();
 const first=$('#first');if(first&&studioPrivateAccount(c)&&!linked.has(studioPrivateChatSlot(c)))first.disabled=typeof privateSessionBusy==='function'&&privateSessionBusy();
}
function stateOf(c){
  if(preparing.has(c.id))return '正在接入本群发言成员…';
  if(jobs.has(c.id))return jobs.get(c.id).phase;
  if(lockedGroup(c))return '成员不足 · 请添加群成员';
  if(!c.group&&find(c.ids[0]).provider)return configured.has(c.ids[0])?'外部接口 · '+configured.get(c.ids[0]).host:'请先配置外部接口';
  if(c.group)return `${c.ids.length+1} 位成员 · ${kinds[c.kind]}模式 · 本群已接入 ${c.ids.filter(id=>linked.has(find(id).provider?slot(c,id):c.slots[id])).length}/${c.ids.length}`;
  const k=studioPrivateChatSlot(c);
  return linked.has(k)?(typeof private403PendingAllocation==='function'&&private403PendingAllocation(c)?'独立侧聊已打开 · 首次发送后确认编号':'已接入'):slots.get(k)?.status||'未接入';
}
// The narrow rail is a navigation surface, not an interactive overlay over chat.
// Keep a single owner for inert/focus, including legacy callers removing drawer.
let studioDrawerActive=false,studioDrawerInstalled=false,studioDrawerObserver=null,studioDrawerPreviousInert=false;
function studioDrawerNarrow(){return typeof innerWidth==='number'&&innerWidth<=825}
function studioDrawerShown(){return studioDrawerActive&&!!document.body?.classList.contains('drawer')}
function studioDrawerInside(el){return !!el?.closest?.('#nav,#left')}
function studioDrawerVisible(el){return !!el&&el.isConnected&&!el.disabled&&el.getClientRects?.().length>0&&getComputedStyle(el).visibility!=='hidden'}
function studioDrawerControls(){
 return [...document.querySelectorAll('#nav button,#nav [href],#left button,#left input,#left select,#left textarea,#left [href],#left [tabindex]')].filter(el=>el.tabIndex>=0&&studioDrawerVisible(el)&&!el.closest('[inert]'));
}
function studioDrawerFocusFirst(){
 const close=$('#studioDrawerClose'),target=studioDrawerVisible(close)?close:studioDrawerControls()[0];
 if(target)target.focus({preventScroll:true});
}
function studioDrawerReturnFocus(){
 if($('#popup')?.open)return;
 const a=document.activeElement;
 if(!studioDrawerNarrow()&&studioDrawerInside(a)&&studioDrawerVisible(a))return;
 const target=studioDrawerNarrow()?$('#back'):$('[data-nav].on');
 if(studioDrawerVisible(target))target.focus({preventScroll:true});
}
function studioDrawerClose(restore=true){
 if(typeof document==='undefined'||!document.body?.classList)return false;
 const was=studioDrawerActive||!!document.body.classList.contains?.('drawer');
 document.body.classList.remove('drawer');
 if(!was)return false;
 const main=$('#main'),owned=studioDrawerActive;studioDrawerActive=false;
 if(main&&owned)main.inert=studioDrawerPreviousInert;
 $('#back')?.setAttribute?.('aria-expanded','false');
 // Navigation may replace the old header in the same task. Wait only for
 // focus restoration, never for an application action or view change.
 if(restore)studioDrawerReturnFocus();
 else Promise.resolve().then(()=>{
   if(studioDrawerActive||$('#popup')?.open)return;
   const a=document.activeElement;
   if(!a||a===document.body||!studioDrawerVisible(a)||studioDrawerInside(a))studioDrawerReturnFocus();
 });
 return true;
}
function studioDrawerOpen(){
 if(!studioDrawerNarrow())return studioDrawerClose(false);
 if(typeof official410Suspend==='function')official410Suspend();
 studioDrawerInstall();
 const main=$('#main');
 if(!main||!$('#left')||typeof document.body?.classList?.add!=='function')return;
 if(!studioDrawerActive)studioDrawerPreviousInert=!!main.inert;
 studioDrawerActive=true;document.body.classList.add('drawer');
 $('#back')?.setAttribute('aria-expanded','true');
 // Move focus first, then make the covered conversation inert.
 studioDrawerFocusFirst();main.inert=true;
}
function studioDrawerToggle(){if(studioDrawerShown())studioDrawerClose();else studioDrawerOpen()}
function studioDrawerInstall(){
 if(studioDrawerInstalled||typeof document==='undefined'||typeof document.addEventListener!=='function'||typeof document.createElement!=='function'||typeof window==='undefined'||typeof window.addEventListener!=='function')return;
 studioDrawerInstalled=true;
 const shade=document.createElement('div');shade.id='studioDrawerShade';shade.setAttribute('aria-hidden','true');
 shade.addEventListener('click',()=>studioDrawerClose());document.body.appendChild(shade);
 document.addEventListener('keydown',e=>{
   if(!studioDrawerShown()||$('#popup')?.open||e.defaultPrevented||e.isComposing||e.keyCode===229)return;
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();studioDrawerClose();return;}
   if(e.key!=='Tab')return;
   const nodes=studioDrawerControls();e.preventDefault();
   if(!nodes.length)return;
   const i=nodes.indexOf(document.activeElement);
   const next=i<0?(e.shiftKey?nodes.length-1:0):(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length;
   nodes[next].focus();
 },true);
 document.addEventListener('focusin',e=>{
   if(studioDrawerShown()&&!$('#popup')?.open&&!studioDrawerInside(e.target))studioDrawerFocusFirst();
 },true);
 window.addEventListener('resize',()=>{if(!studioDrawerNarrow()&&studioDrawerActive)studioDrawerClose();});
 if(typeof MutationObserver==='function'){
   studioDrawerObserver=new MutationObserver(()=>{
     // File/settings/host-dock paths from earlier versions still remove the
     // legacy body class directly. Release the inert surface in those paths.
     if(studioDrawerActive&&!document.body.classList.contains('drawer'))studioDrawerClose(false);
   });
   studioDrawerObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 }
}
let studioNavElement=null,studioNavMarkup=null;
function renderNav(){
  const focused=document.activeElement?.dataset?.nav;
  const n=db.chats.reduce((a,c)=>a+c.unread,0);
  const rail=$('#nav'),html=`<div class="logo" role="img" aria-label="MuseHub" title="MuseHub"></div><span class="studio-wordmark" aria-hidden="true">MuseHub</span>`+Object.entries(tabs).filter(([key])=>key!=='people').map(([k,[label,i]])=>
    (k==='settings'?'<div class="fill"></div>':'')+`<button title="${areaNames[k]||label}" data-nav="${k}" class="${k===screen?'on':''}" aria-current="${k===screen?'page':'false'}">${icon(i)}${label}${k==='inbox'&&n?`<span class="badge" style="position:absolute;right:0;top:1px">${n}</span>`:''}</button>`).join('');
  if(rail===studioNavElement&&html===studioNavMarkup&&rail.firstElementChild)return;
  rail.innerHTML=html;studioNavElement=rail;studioNavMarkup=html;
  $$('[data-nav]').forEach(b=>{
    b.onclick=()=>{navigate(b.dataset.nav);if(studioDrawerNarrow())studioDrawerOpen()};
    if(focused&&b.dataset.nav===focused)b.focus({preventScroll:true});
  });
}
function navigate(to){
  if(to!=='official'&&typeof official410Suspend==='function')official410Suspend();
  document.body.classList.toggle('official410',to==='official');
  if(to==='people')to='accounts'; // Legacy contact routes remain valid in the unified account workspace.
  if(typeof shell40InstallShortcuts==='function')shell40InstallShortcuts();
  studioLeavePrivateCreation(activeId,to);
  const switched=screen!==to,fromTab=switched?studioSelectionSnapshot($('#nav'),$('[data-nav].on')):null;
  screen=to;filter='';renderNav();
  $('#listHead').innerHTML=`<div class="row"><h1 class="fill shell40-heading">${areaNames[to]||tabs[to][0]}</h1><button id="add" type="button" class="primary" title="${to==='files'?'添加资料':to==='settings'?'使用说明':'新建（Ctrl+Shift+N）'}" aria-label="${to==='files'?'添加资料':to==='settings'?'使用说明':'新建'}">${icon(to==='settings'?'help':'plus')}</button>${btn('studioDrawerClose','关闭导航与会话列表','close')}</div>
   ${to==='settings'?'':`<div class="search">${icon('search')}<input id="query" aria-label="${to==='inbox'?'搜索会话与消息':'搜索'}" placeholder="${to==='inbox'?'搜索会话与消息':'搜索'}" title="快速搜索 Ctrl+K"></div>`}`;
  if(to==='inbox')$('#listHead').insertAdjacentHTML('beforeend','<button id="quickBatch" title="账号管理与批量加载"></button>');
  if($('#query'))$('#query').oninput=e=>{filter=e.target.value.trim().toLowerCase();renderList();if(screen==='accounts')updateBatchUI()};
  act('studioDrawerClose',()=>studioDrawerClose());
  act('add',()=>to==='official'?editAccount():to==='files'?editMaterial():to==='settings'?guide():shell40OpenNew());
  $('#bottom').innerHTML=to==='inbox'?btn('board','任务看板','stack','pale')+`<details id="shell40Workspaces"><summary>更多工作区 ${icon('right')}</summary><div class="shell40-workspace-choices">${(typeof project32Center==='function'?btn('project32Center','项目空间','folder','plain'):'')+(typeof artifact32Center==='function'?btn('artifact32Center','成果','book','plain'):'')+btn('archive','旧版讨论记录','clock','plain')}</div></details>`:'';
  if(to==='accounts'||to==='people')$('#bottom').innerHTML=btn('removed','已删除账号（'+db.removed.length+'）','trash','plain');
  act('board',taskBoard);act('removed',removedAccounts);act('archive',()=>archive());
  if(typeof project32Center==='function')act('project32Center',project32Center);
  if(typeof artifact32Center==='function')act('artifact32Center',artifact32Center);
  renderList();updateBatchUI();
  if(to==='official')official410Navigate();
  else if(to==='inbox'&&current()){
   // Entering local records is explicit; opening the official website never
   // changes a legacy unread count, archived flag, draft or binding.
   if(switched){current().unread=0;if(typeof v4SessionReveal==='function')v4SessionReveal(current());saveSoon()}
   showChat();
  }
  else if(typeof workspace==='function')workspace(to);
  else panel(areaNames[to]||tabs[to][0],'<div class="blank">从左侧选择项目</div>');
  if(switched){studioMotionReveal(true);studioSlideSelection($('#nav'),$('[data-nav].on'),fromTab)}
}
function showHeader(title,sub='',actions='',avatar=''){
 return `<header>${btn('back','会话列表','menu').replace('id="back"','id="back" aria-controls="left" aria-expanded="'+(studioDrawerActive?'true':'false')+'"')}${avatar}<div class="title"><h2 class="cut">${esc(title)}</h2><small id="sub">${esc(sub)}</small></div>${actions}</header>`
}
function panel(title,html,tools=''){
 $('#main').innerHTML=showHeader(title,'MuseHub',tools)+`<section class="cnt">${html}</section>`;act('back',studioDrawerToggle)
}
function renderList(){
  const list=$('#list');if(!list)return;
  if(screen==='official'&&typeof official410List==='function')return official410List();
  if(['files','settings'].includes(screen)&&typeof otherList==='function')return otherList(screen);
  const active=typeof document!=='undefined'?document.activeElement:null;
  const focused=active?.dataset?.thread,menuFocus=active?.dataset?.v4SessionMenu,scopeFocus=active?.dataset?.v4SessionScope,foldFocus=active?.dataset?.v4SessionFold;
  const pending=studioPrivatePending(),organized=screen==='inbox'&&typeof v4SessionGrouped==='function';
  let rows=db.chats.filter(c=>!(pending&&c.id===pending.id&&!pending.persisted)&&(screen==='groups'?c.group:screen==='inbox'?!c.hidden:!c.group&&!studioPrivateChild(c)));
  if(screen==='inbox')rows.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.when-a.when);
  const match=s=>String(s||'').toLowerCase().includes(filter);
  const filtered=organized?v4SessionVisibleRows(rows,filter):rows.filter(c=>screen==='accounts'&&typeof accountBatchMatches==='function'?accountBatchMatches(find(c.ids[0])):match(nameOf(c))||(screen==='inbox'&&studioPrivateAccount(c)&&match(studioPrivateKind(c)))||(!c.group&&match([find(c.ids[0]).group,find(c.ids[0]).role,find(c.ids[0]).note].join(' ')))||screen==='inbox'&&c.msgs.some(p=>match(p.text)));
  const renderRow=(c,standalone=false)=>{
    const a=c.group?null:find(c.ids[0]),p=c.msgs.at(-1);
    const preview=screen==='people'||screen==='accounts'?`${a.group} · ${a.role}`:c.draft?'[草稿] '+c.draft:p?(p.author==='me'?'我：':p.author==='sys'?'':p.name+'：')+p.text:stateOf(c);
    const privateRow=screen==='inbox'&&studioPrivateAccount(c),kind=privateRow?studioPrivateKind(c):'';
    const alias=organized?v4SessionAlias(c):'',label=organized&&privateRow?(standalone?v4SessionDisplayName(c):(alias||(studioPrivateChild(c)?c.title:'主聊天'))):privateRow?a.name:nameOf(c);
    const marker=privateRow?`<small class="studio-private-kind" data-private-kind="${studioPrivateChild(c)?'child':'main'}" title="${esc(kind)}">${esc(organized?(studioPrivateChild(c)?'独立':'主') :kind)}</small>`:'';
    const row=`<button class="item ${activeId===c.id&&screen==='inbox'?'active':''}" data-thread="${esc(c.id)}"${privateRow?` data-private-session="${studioPrivateChild(c)?'child':'main'}" title="${esc(studioPrivateTitle(c))}"`:''}>${av(c)}<span class="mid"><span class="row"><b class="cut fill">${esc(label)}</b>${marker}${c.pinned?icon('pin'):''}<small>${stamp(c.when)}</small></span><span class="row"><small class="${screen==='accounts'?'v4-account-rail-state fill':'cut fill'}">${screen==='accounts'?`<span data-state="${a.id}">${stateBadge(a.id)}</span>`:esc(preview)}</small>${c.unread?`<span class="badge">${c.unread}</span>`:''}</span>${screen==='accounts'&&typeof quota341Compact==='function'?quota341Compact(a,typeof official411AutoEnabled==='function'&&official411AutoEnabled()&&!a.provider?'official-compact':'compact'):''}</span></button>`;
    return organized?`<div class="v4-session-row">${row}<button class="v4-session-actions" data-v4-session-menu="${esc(c.id)}" aria-label="${esc(v4SessionDisplayName(c)+' 会话操作')}" title="会话操作">${icon('cog')}</button></div>`:row
  };
  if(organized){
    const archivedRows=rows.filter(c=>v4SessionArchived(c)),archived=archivedRows.length,archiveUnread=archivedRows.reduce((n,c)=>n+(Number(c.unread)||0),0),groups=v4SessionGrouped(filtered),scopeAccounts=new Map();
    for(const c of v4SessionVisibleRows(rows,''))if(!c.group)scopeAccounts.set(c.ids[0],(scopeAccounts.get(c.ids[0])||0)+1);
    list.innerHTML=`<div class="v4-session-scopes" role="group" aria-label="会话视图"><button class="v4-session-scope" data-v4-session-scope="active" aria-pressed="${v4SessionView==='active'}">消息 ${rows.length-archived}</button><button class="v4-session-scope" data-v4-session-scope="archived" aria-pressed="${v4SessionView==='archived'}">已归档 ${archived}${archiveUnread?' · '+archiveUnread+' 未读':''}</button></div>`+(groups.map(g=>{
      if(!g.account)return g.rows.map(c=>renderRow(c)).join('');
      if(scopeAccounts.get(g.account.id)===1)return renderRow(g.rows[0],true);
      const expanded=v4SessionExpanded(g,filter);
      return `<section class="v4-session-group"><button class="v4-session-group-label" data-v4-session-fold="${esc(g.key)}" aria-expanded="${expanded}" aria-label="${esc(g.account.name+' · '+g.rows.length+' 个会话')}"><span class="v4-session-fold" aria-hidden="true">⌄</span><span class="v4-session-group-name">${esc(g.account.name)}</span><span class="v4-session-count">${g.rows.length} 个${g.unread?' · '+g.unread+' 未读':''}</span></button>${expanded?g.rows.map(c=>renderRow(c)).join(''):''}</section>`
    }).join('')||`<div class="v4-session-empty">${filter?'暂无匹配内容':v4SessionView==='archived'?'暂无已归档会话':'暂无会话'}</div>`);
    $$('[data-v4-session-scope]').forEach(b=>{if(b.dataset.v4SessionScope===scopeFocus)b.focus({preventScroll:true});b.onclick=()=>{v4SessionView=b.dataset.v4SessionScope;renderList()}});
    $$('[data-v4-session-fold]').forEach(b=>{if(b.dataset.v4SessionFold===foldFocus)b.focus({preventScroll:true});b.onclick=()=>{if(filter)return notice('搜索期间保持匹配会话展开。');v4SessionToggleFold(b.dataset.v4SessionFold);renderList()}});
    $$('[data-v4-session-menu]').forEach(b=>{if(b.dataset.v4SessionMenu===menuFocus)b.focus({preventScroll:true});b.onclick=()=>v4SessionMenu(byId(b.dataset.v4SessionMenu))})
  }else list.innerHTML=filtered.map(c=>renderRow(c)).join('')||'<div class="blank">暂无匹配内容</div>';
  $$('[data-thread]').forEach(b=>{
    b.oncontextmenu=e=>{e.preventDefault();threadMenu(byId(b.dataset.thread))};
    if(focused&&b.dataset.thread===focused)b.focus?.({preventScroll:true});
    b.onclick=()=>{
      const c=byId(b.dataset.thread);
      if(screen==='accounts')return manageAccount(find(c.ids[0]));
      const hit=filter&&screen==='inbox'?c.msgs.findLast(p=>match(p.text)):null;
      enter(c,hit?.id);
      // Selecting a private conversation is local navigation only. The user
      // explicitly chooses the original manual connect/open-webpage action.
    }
  })
}
function enter(c,hit,options={}){
  if(!c)return;
  studioLeavePrivateCreation(c.id);
  const switched=screen==='inbox'&&activeId!==c.id,fromThread=switched?studioSelectionSnapshot($('#list'),$('#list .item.active')):null;
  if(docked&&!options.keepPane)call('hide');studioDrawerClose(false);
  c.hidden=false;activeId=db.last=c.id;c.unread=0;if(typeof v4SessionReveal==='function')v4SessionReveal(c);navigate('inbox');saveSoon();
  if(switched){studioMotionReveal(false);studioSlideSelection($('#list'),$('#list .item.active'),fromThread)}
  if(hit){const b=$('[data-msg="'+hit+'"]');if(b){b.scrollIntoView({block:'center'});b.classList.add('mark')}}
  if(!options.skipWake&&typeof wake==='function')wake(c)
}
// The indicator describes only a validated, explicit pending selection in
// the actual conversation being rendered. Never insert project text as HTML.
function refreshProject32Indicator(c){
  const el=$('#project32Pending');if(!el)return;
  const label=c&&screen==='inbox'&&current()===c&&typeof project32ContextIndicator==='function'?project32ContextIndicator(c):'';
  el.textContent=typeof label==='string'?label:'';el.hidden=!el.textContent;
  const tool=$('#studioProjectScope'),side=$('#studioScopeLabel');
  if(tool){
    const count=/^本次项目资料 (\d+) 项/.exec(el.textContent);
    tool.classList.toggle('studio-selected',!!el.textContent);
    tool.querySelector('span').textContent=count?'项目资料 '+count[1]:el.textContent?'资料失效':'项目资料';
    tool.title=el.textContent||'选择本次项目资料，发送前确认实际收件人';
    tool.setAttribute('aria-label',tool.title);
  }
  if(side)side.textContent=el.textContent||'本次未选择项目资料';
}
function refreshStudioSendAppearance(c){
  const send=$('#send');if(!send||current()!==c||screen!=='inbox')return;
  const empty=!jobs.has(c.id)&&!preparing.has(c.id)&&!String(c.draft||'').trim()&&!c.attachment;
  send.classList.toggle('studio-send-empty',empty);
  if(empty)send.title='输入文字或添加附件后发送';
  else if(send.title==='输入文字或添加附件后发送')send.title='发送';
}
function refreshStudioComposerTags(c){
  refreshStudioSendAppearance(c);
  const at=$('#at');if(!at||current()!==c||screen!=='inbox')return;
  const n=c.ids.filter(id=>c.mentions?.includes(id)).length;
  at.querySelector('span').textContent=n?'指定 '+n+' 人':'指定成员';
  at.classList.toggle('studio-selected',n>0);
  at.title=n?'已指定 '+n+' 位回答成员，实际收件人以发送前核对为准':'指定本轮回答成员';
  at.setAttribute('aria-label',at.title);
}
function refreshStudioInspector(c){
  if(current()!==c||screen!=='inbox'||!$('#studioJobTitle'))return;
  refreshStudioSendAppearance(c);
  const j=jobs.get(c.id),checking=preparing.has(c.id),p=$('#studioProgress'),label=$('#studioProgressLabel');
  const running=checking||!!(j&&!j.paused&&!j.waiting&&!j.when&&!j.approval&&!j.stopped&&!j.cancelled);
  const title=$('#studioJobTitle');
  title.textContent=checking?'正在检查本轮成员':j?(j.paused?'已暂停':j.phase||'正在执行'):'当前会话无运行中任务';
  title.classList.toggle('studio-running',running);
  $('#run')?.classList.toggle('studio-running',running);
  p.hidden=!j||checking;label.hidden=!j||checking;
  if(j){
    const total=Math.max(1,j.plan.length),done=Math.max(0,Math.min(total,j.pos));
    p.max=total;p.value=done;label.textContent='进度位置 '+done+' / '+total+'（不等于成功回执）';
  }
}
const studioDraftMotions=new WeakMap(),studioSendIntent=new WeakMap();
function studioMotionAllowed(){return typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
function studioMotionReveal(tab){
  if(!studioMotionAllowed())return;
  if(tab)$('[data-nav].on')?.classList.add('studio-tab-enter');
  const title=$('#main header .title');
  title?.animate?.([{opacity:.72},{opacity:1}],{duration:145,easing:'ease-out'});
}

function studioSelectionSnapshot(parent,node){
  if(!studioMotionAllowed()||!parent||!node||node.offsetParent!==parent)return null;
  return {x:node.offsetLeft,y:node.offsetTop,w:node.offsetWidth,h:node.offsetHeight};
}
function studioSlideSelection(parent,target,from){
  const to=studioSelectionSnapshot(parent,target);
  if(!from||!to||!target?.animate||to.w<=0||to.h<=0)return;
  const markH=Math.max(14,Math.min(26,Math.round(to.h*.46)));
  const x=to.x+1,y=to.y+(to.h-markH)/2;
  const dx=Math.max(-48,Math.min(48,from.x-to.x)),dy=Math.max(-135,Math.min(135,from.y+from.h/2-to.y-to.h/2));
  if(Math.abs(dx)+Math.abs(dy)<2)return;
  parent.querySelectorAll('.studio-selection-plate').forEach(el=>el.remove());
  parent.querySelectorAll('.studio-selection-target').forEach(el=>el.classList.remove('studio-selection-target'));
  const plate=document.createElement('span');
  plate.className='studio-selection-plate';plate.setAttribute('aria-hidden','true');
  Object.assign(plate.style,{left:x+'px',top:y+'px',width:'2px',height:markH+'px'});
  target.classList.add('studio-selection-target');parent.append(plate);
  const effect=plate.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.72,.28,1)',fill:'both'});
  const finish=()=>{plate.remove();target.classList.remove('studio-selection-target','studio-tab-enter')};
  effect.onfinish=finish;effect.oncancel=finish;
}
function studioInstallGestures(){
  if(typeof document==='undefined'||typeof document.addEventListener!=='function'||typeof window==='undefined'||typeof window.addEventListener!=='function')return;
  // These delegated visual-only hooks never stop, prevent, await or dispatch a business click.
  const pointers=new Map(),releases=new WeakMap();let keyPress=null;
  const buttonFor=el=>el?.closest?.('button:not(:disabled)');
  const clear=b=>{b?.classList.remove('studio-press')};
  const start=b=>{
    if(!b||!studioMotionAllowed())return false;
    clearTimeout(releases.get(b));
    b.classList.remove('studio-tap-release');
    b.classList.add('studio-press');return true;
  };
  const end=(b,valid)=>{
    clear(b);
    if(valid&&b?.isConnected&&!b.disabled&&studioMotionAllowed()){
      b.classList.add('studio-tap-release');
      const finish=setTimeout(()=>b.classList.remove('studio-tap-release'),165);
      releases.set(b,finish);
    }
  };
  document.addEventListener('pointerdown',ev=>{
    if(ev.button!==0||!ev.isPrimary)return;
    const b=buttonFor(ev.target);
    if(start(b,ev.clientX,ev.clientY))pointers.set(ev.pointerId,b);
  },true);
  document.addEventListener('pointerup',ev=>{
    const b=pointers.get(ev.pointerId);pointers.delete(ev.pointerId);
    if(b)end(b,buttonFor(ev.target)===b);
  },true);
  document.addEventListener('pointercancel',ev=>{clear(pointers.get(ev.pointerId));pointers.delete(ev.pointerId)},true);
  document.addEventListener('keydown',ev=>{
    if(ev.repeat||ev.isComposing||(ev.key!==' '&&ev.key!=='Enter'))return;
    const b=buttonFor(ev.target);if(!b||document.activeElement!==b)return;
    clear(keyPress);keyPress=start(b,null,null)?b:null;
  },true);
  document.addEventListener('keyup',ev=>{
    if(ev.key===' '||ev.key==='Enter'){if(keyPress)end(keyPress,document.activeElement===keyPress);keyPress=null}
  },true);
  document.addEventListener('focusout',ev=>{if(ev.target===keyPress){clear(keyPress);keyPress=null}},true);
  window.addEventListener('blur',()=>{pointers.forEach(clear);pointers.clear();clear(keyPress);keyPress=null});
}

let studioPopupAnchor=null;
function studioResetPopup(){
  const s=studioPopupAnchor;if(!s)return;
  studioPopupAnchor=null;
  const d=s.dialog;
  s.trigger?.setAttribute('aria-expanded','false');
  d.classList.remove('studio-anchored','studio-mode-compact');
  delete d.dataset.studioSide;
  for(const key of ['--studio-menu-x','--studio-menu-y','--studio-menu-max','--studio-menu-shift'])d.style.removeProperty(key);
  if(d.querySelector('h2')===s.title&&s.mode){
    s.title.textContent=s.oldTitle;
    d.querySelectorAll('[data-studio-quick]').forEach(el=>el.remove());
  }
}
function studioPlacePopup(){
  const s=studioPopupAnchor;if(!s)return;
  const d=s.dialog,t=s.trigger;
  if(!d.open||d.querySelector('h2')!==s.title||!t?.isConnected){studioResetPopup();return}
  const r=t.getBoundingClientRect(),edge=8,gap=8;
  const above=r.top-gap-edge,below=innerHeight-r.bottom-gap-edge;
  if(r.width<=0||r.height<=0||Math.max(above,below)<215){
    d.classList.remove('studio-anchored');return;
  }
  const isAbove=above>=below;
  d.classList.add('studio-anchored');
  d.dataset.studioSide=isAbove?'above':'below';
  d.style.setProperty('--studio-menu-max',Math.floor(Math.max(above,below))+'px');
  d.style.setProperty('--studio-menu-shift',isAbove?'4px':'-4px');
  const w=d.offsetWidth,h=d.offsetHeight;
  const left=Math.max(edge,Math.min(r.left,innerWidth-w-edge));
  const top=Math.max(edge,Math.min(isAbove?r.top-h-gap:r.bottom+gap,innerHeight-h-edge));
  d.style.setProperty('--studio-menu-x',Math.round(left)+'px');
  d.style.setProperty('--studio-menu-y',Math.round(top)+'px');
}
function studioAnchorExisting(trigger,mode=false){
  const d=$('#popup'),title=d?.querySelector('h2');
  if(!d?.open||!title||!trigger?.isConnected)return false;
  if(studioPopupAnchor)studioResetPopup();
  studioPopupAnchor={dialog:d,title,oldTitle:title.textContent,trigger,mode};
  trigger.setAttribute('aria-expanded','true');
  studioPlacePopup();return true;
}
function studioOpenMode(c){
  // The existing modal builds and saves the *same* cloned group. The compact view
  // modifies only presentation and drives the original select.onchange.
  if(lockedGroup(c))return groupEditor(c);
  groupEditor(c);
  const d=$('#popup'),kind=$('#kind'),opts=$('#gopts'),save=$('#saveGroup');
  if(!d?.open||!kind||!opts||!save||!studioAnchorExisting($('#mode'),true))return;
  d.classList.add('studio-mode-compact');
  const title=d.querySelector('h2');title.textContent='协作模式';
  const note=document.createElement('p');note.className='studio-mode-note';note.dataset.studioQuick='1';
  const host=find(c.ids.includes(c.host)?c.host:c.ids[0]);
  note.textContent='保存后生效。主持人：'+(host?.name||'未设置')+'；共享资料与自动总结沿用原设置，可在全部群聊设置核对。';
  const menu=document.createElement('div');menu.id='studioModeOptions';menu.className='studio-mode-options';menu.dataset.studioQuick='1';
  menu.setAttribute('role','radiogroup');menu.setAttribute('aria-label','协作方式');
  const buttons=[...kind.options].map(option=>{
    const item=document.createElement('button');item.type='button';item.className='studio-mode-option';item.dataset.studioKind=option.value;
    item.setAttribute('role','radio');
    const label=document.createElement('span');label.textContent=option.textContent;
    const check=document.createElement('span');check.className='studio-mode-check';check.setAttribute('aria-hidden','true');check.innerHTML=icon('check');
    item.append(label,check);menu.append(item);return item;
  });
  const reflect=()=>buttons.forEach(item=>{const selected=item.dataset.studioKind===kind.value;item.setAttribute('aria-checked',String(selected));item.tabIndex=selected?0:-1});
  const activate=item=>{kind.value=item.dataset.studioKind;kind.onchange?.();reflect();studioPlacePopup()};
  buttons.forEach((item,index)=>{
    item.onclick=()=>activate(item);
    item.onkeydown=ev=>{
      if(!['ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;
      ev.preventDefault();
      const point=ev.key==='Home'?0:ev.key==='End'?buttons.length-1:(index+(ev.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
      activate(buttons[point]);buttons[point].focus();
    };
  });
  opts.before(note,menu);reflect();
  const full=document.createElement('button');full.type='button';full.className='plain';full.id='studioModeFull';full.dataset.studioQuick='1';
  full.innerHTML=icon('cog')+'全部群聊设置';
  full.onclick=()=>{studioResetPopup();$('#gname')?.focus({preventScroll:true})};
  const footer=d.querySelector('.end');footer.prepend(full);
  studioPlacePopup();
  menu.querySelector('[aria-checked="true"]')?.focus({preventScroll:true});
}
function studioOpenAnchored(trigger,open){
  open();
  studioAnchorExisting(trigger);
}
function studioInstallAnchors(){
  if(typeof document==='undefined'||typeof document.querySelector!=='function')return;
  const d=$('#popup');if(!d||typeof d.addEventListener!=='function')return;
  // Other existing modal transitions replace the heading. Revert immediately to
  // the ordinary full dialog before rendering its new content (e.g. add material).
  if(typeof MutationObserver==='function')new MutationObserver(()=>{if(studioPopupAnchor&&d.querySelector('h2')!==studioPopupAnchor.title)studioResetPopup()}).observe(d,{childList:true});
  d.addEventListener('close',()=>{if(!d.open)studioResetPopup()});
  d.addEventListener('click',ev=>{
    if(!studioPopupAnchor||!d.classList.contains('studio-anchored')||ev.target!==d)return;
    const r=d.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closePop();
  });
}
function studioReduceActiveMotion(){
  if(studioMotionAllowed())return;
  $$('.studio-selection-plate').forEach(el=>{el.getAnimations?.().forEach(a=>a.cancel());el.remove()});
  $$('.studio-selection-target').forEach(el=>el.classList.remove('studio-selection-target','studio-tab-enter'));
  $$('.studio-press,.studio-tap-release,.studio-popup-return').forEach(el=>el.classList.remove('studio-press','studio-tap-release','studio-popup-return'));
  const area=$('#draft');
  if(area){studioDraftMotions.get(area)?.cancel();studioDraftMotions.delete(area)}
  $('#main header .title')?.getAnimations?.().forEach(effect=>effect.cancel());
}
function studioDraftSize(area,motion=false){
  if(!area)return;
  const timeline=$('#timeline'),stick=timeline&&timeline.scrollHeight-timeline.clientHeight-timeline.scrollTop<=72;
  const before=parseFloat(area.style.height),prior=studioDraftMotions.get(area),animating=prior?.playState==='running';
  // IME and paste can emit multiple input events for the same final height.
  // Preserve a running expansion when the new content still fits; never restart it per character.
  if(animating&&motion&&studioMotionAllowed()&&Number.isFinite(before)&&area.scrollHeight<=before+1)return;
  if(prior){prior.cancel();studioDraftMotions.delete(area)}
  area.style.height='auto';
  const cap=Math.min(156,innerHeight<=680?Math.min(120,Math.floor(innerHeight*.2)):Math.floor(innerHeight*.24));
  const target=Math.max(43,Math.min(cap,area.scrollHeight));
  area.style.height=target+'px';
  if(stick)timeline.scrollTop=timeline.scrollHeight;
  if(motion&&!animating&&Number.isFinite(before)&&Math.abs(target-before)>2&&studioMotionAllowed()&&typeof area.animate==='function'){
    const effect=area.animate([{height:before+'px'},{height:target+'px'}],{duration:145,easing:'cubic-bezier(.2,.75,.25,1)'});
    studioDraftMotions.set(area,effect);
    effect.onfinish=()=>{
      if(studioDraftMotions.get(area)===effect){
        studioDraftMotions.delete(area);
        if(area.isConnected)studioDraftSize(area,false);
      }
      if(stick&&timeline.scrollHeight-timeline.clientHeight-timeline.scrollTop<=72)timeline.scrollTop=timeline.scrollHeight;
    };
  }
}
function refreshStudioLatest(box){
  const latest=$('#studioLatest');
  if(latest&&box)latest.hidden=box.scrollHeight-box.clientHeight-box.scrollTop<=72;
}
function studioConsumeSendMotion(c){
  if(!studioSendIntent.has(c))return false;
  studioSendIntent.delete(c);return true;
}
function update(){
  renderNav();renderList();updateBatchUI();
  if(screen==='inbox'&&current()&&$('#sub'))$('#sub').textContent=stateOf(current());
  refreshProject32Indicator(current());
  if(typeof quota3411ChatQueryDisplay==='function')quota3411ChatQueryDisplay();
  privateSessionRefreshUI();
}
// Render two independently verified quota views. No value, reset precision or
// expiry is inferred here; the account view supplies the validated fields.
function studioQuota3412Detail(a,q,d,v={}){
  const w=v.weekly||{},x=v.extra||{};
  const pct=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
  const fresh=s=>['official','manual','low','empty','known'].includes(s);
  const source=(part,periodText='')=>'<span class="quota3412-meta">'+(part.source?'<span>'+esc(part.source)+'</span>':'')+
    (periodText?'<span>'+esc(periodText)+'</span>':'')+(Number.isSafeInteger(part.at)&&part.at>0?'<span>记录 '+esc(quota341ShortTime(part.at))+'</span>':'')+'</span>';
  const metric=(label,value,knownPct,cls='')=>'<span class="quota3412-measure'+(knownPct?'':' quota3412-status')+'">'+
    (label?'<span class="quota3412-metric-label">'+esc(label)+'</span> ':'')+
    (value?'<strong class="'+cls+' quota3412-value">'+esc(value)+'</strong>':'')+'</span>';
  const meter=(value,caption,cls)=>pct(value)?'<progress class="quota3412-meter '+cls+'" max="100" value="'+value+'" aria-label="'+esc(caption+'百分比（记录值）')+'"></progress>':'';
  const info=(s,cls='')=>s?'<span class="quota3412-info '+cls+'">'+esc(s)+'</span>':'';
  const wFresh=fresh(w.state),wManualRemaining=/手记|手动/.test(String(w.source||''))&&String(w.meterLabel||'').includes('剩余');
  const wUsed=wFresh&&pct(w.usedPct)&&!wManualRemaining;
  const wRemaining=wFresh&&!wUsed&&pct(w.remainingPct);
  const wLabel=wUsed?'已使用':wRemaining?'剩余':wFresh?(w.label==='已用'?'已使用':w.label||''):'';
  const wValue=wUsed?w.usedPct+'%':wRemaining?w.remainingPct+'%':wFresh?w.value||'额度未知':w.state==='stale'?'待更新':a?.provider?'接口额度未知':'额度未知';
  const wMeter=wUsed?w.usedPct:wRemaining?w.remainingPct:wFresh&&pct(w.meterPct)?w.meterPct:null;
  const wScope=w.period==='week'?'周额度':'账号用量';
  const wPeriod=({week:'本周',session:'本时段',day:'本日',month:'本月',other:'其他周期'})[w.period]||'周期未注明';
  const wTitle=w.planLabel||wScope;
  const wSupplement=wUsed&&pct(w.remainingPct)?'剩余 '+w.remainingPct+'%':wRemaining&&pct(w.usedPct)?'已使用 '+w.usedPct+'%':'';
  const eKnown=x.state==='known',eUsed=eKnown&&pct(x.usedPct),eRemaining=eKnown&&!eUsed&&pct(x.remainingPct);
  const eLabel=eUsed?'已使用':eRemaining?'剩余':'';
  const eValue=eUsed?x.usedPct+'%':eRemaining?x.remainingPct+'%':eKnown&&x.tokenText?x.tokenText:x.state==='stale'?'待更新':'未确认';
  const eMeter=eUsed?x.usedPct:eRemaining?x.remainingPct:eKnown&&pct(x.meterPct)?x.meterPct:null;
  const extraTokens=eKnown&&(eUsed||eRemaining)?x.tokenText:'';
  const eSupplement=eUsed&&pct(x.remainingPct)?'剩余 '+x.remainingPct+'%':eRemaining&&pct(x.usedPct)?'已使用 '+x.usedPct+'%':'';
  return '<span class="quota341 quota349-detail quota3412-detail" data-quota341-variant="chat-detail" data-quota-state="'+esc(q.state)+'" data-quota341-key="'+esc(a?.id||'')+'" title="'+esc(q.detail+(d?' '+d.detail:''))+'">'+
    '<span class="quota3412-block" role="group" aria-label="'+esc(wScope)+'" data-quota3412-block="weekly" data-quota3412-state="'+esc(w.state||'unknown')+'">'+
    '<span class="quota3412-head"><span class="quota3412-kind">'+esc(wTitle)+'</span>'+metric(wLabel,wValue,wUsed||wRemaining,'quota349-value')+'</span>'+
    info(w.resetText,'quota3412-reset')+info(wSupplement,'quota3412-secondary')+meter(wMeter,wScope+(wLabel||w.meterLabel||'使用'),'quota349-progress')+source(w,wPeriod)+'</span>'+
    '<span class="quota3412-block" role="group" aria-label="额外的使用额度" data-quota3412-block="extra" data-quota3412-state="'+esc(x.state||'unknown')+'">'+
    '<span class="quota3412-head"><span class="quota3412-kind">额外的使用额度</span>'+metric(eLabel,eValue,eUsed||eRemaining,'quota3412-extra-value')+'</span>'+
    info(extraTokens,'quota3412-token')+info(eSupplement,'quota3412-secondary')+info(x.expiryText,'quota3412-expiry')+
    meter(eMeter,'额外额度'+(eLabel||x.meterLabel||'使用'),'quota3412-extra-meter')+source(x)+'</span>'+
    info(v.diagnostic,'quota3412-diagnostic')+'</span>';
}
function studioQuota349Rows(c){
  const ids=c.group?c.ids:c.ids.slice(0,1);
  const accounts=[...new Set(ids)].map(id=>find(id)).filter(Boolean);
  if(!accounts.length)return '<p class="hint">当前会话暂无账号。</p>';
  return '<div class="studioQuotaList" role="list" aria-label="当前会话账号额度"'+(accounts.length>1?' tabindex="0"':'')+'>'+accounts.map(a=>
    '<div class="studio-quota-row" role="listitem" data-studio-quota-account="'+esc(a.id)+'"><div class="studio-quota-name">'+esc(a.name)+'</div>'+
    (typeof quota341Compact==='function'?quota341Compact(a,'chat-detail'):'<small>额度未知</small>')+'</div>').join('')+'</div>';
}
function studioQuota349Open(c){
  modal('账号额度','<div id="studioQuotaModal" data-studio-quota-chat="'+esc(c.id)+'"><div class="studio-quota-modal-command"><p class="hint">展示当前会话账号的最近额度记录，非实时。点击查询额度时只查询当前会话中符合条件的账号。</p><button type="button" class="plain studio-quota-query" id="studioQuotaQueryModal" aria-describedby="studioQuotaQueryStatusModal" disabled>查询额度</button></div><p class="studio-quota-query-status" id="studioQuotaQueryStatusModal" role="status" aria-live="polite" hidden></p>'+studioQuota349Rows(c)+'</div>');
  if(typeof quota3411ChatQuery==='function')act('studioQuotaQueryModal',()=>quota3411ChatQuery(c,true));
  if(typeof quota3411ChatQueryDisplay==='function')quota3411ChatQueryDisplay();
}
function showChat(){
  const c=current(),privateAccount=studioPrivateAccount(c),child=studioPrivateChild(c);
  const privateActions=privateAccount?(child?btn('studioPrivateMain','返回主聊天',null,'studio-header-action plain'):'')+
    '<button type="button" id="studioPrivateNew" class="studio-header-action plain studio-private-new" aria-describedby="studioPrivateStatus" disabled>新建并接入</button><button type="button" id="studioPrivateCancel" class="studio-header-action plain" hidden>取消新建</button>':'';
  const connectLabel=lockedGroup(c)?'添加群成员':c.group?'接入成员':find(c.ids[0]).provider?'接口配置':child?'查看 / 接入':'手动接入';
  $('#main').innerHTML=showHeader(studioPrivateTitle(c)+(c.topicName?' · '+c.topicName:''),stateOf(c),`${c.group?btn('topics','话题',null,'plain')+btn('sum','总结',null,'optional plain'):''}${btn('studioTasksTop','任务','clock','studio-header-action plain')}${btn('studioQuotaTop','额度',null,'studio-header-action plain')}${privateActions}${btn('connect',connectLabel,'login','pale')}${btn('more','会话设置','dots')}`,av(c))+
  `<div id="studioChat"><div id="studioThread">${privateAccount?'<div id="studioPrivateStatus" role="status" aria-live="polite" hidden></div><button type="button" id="studioPrivateOutcomeDismiss" class="plain micro" title="隐藏显示，保留本地结果记录" hidden>知道了</button>':''}<section id="timeline" tabindex="0" aria-label="会话消息"></section><section class="composer"><div id="run" hidden></div><div class="writebox"><div id="chips"></div><div id="project32Pending" class="hint" role="status" hidden></div>
  <textarea id="draft" rows="2" maxlength="5000" aria-label="聊天消息" placeholder="${c.group?'有什么想交给 AI 团队完成？输入 @ 指定成员':'发消息给 '+esc(nameOf(c))}">${esc(c.draft)}</textarea>
  <div id="tools" role="group" aria-label="消息工具">${btn('attach','发送文件','clip')}<span class="studio-sep" aria-hidden="true"></span>
  ${c.group?'<button class="ico" type="button" id="mode" title="协作模式与群设置">'+icon('stack')+esc(kinds[c.kind])+'<span class="studio-chevron" aria-hidden="true">'+icon('right')+'</span></button><button class="ico" type="button" id="at" title="指定回答成员">'+icon('users')+'<span>指定成员</span></button>':''}
  ${btn('lib','资料库','book','plain')}${typeof project32Scope==='function'?'<button class="plain" type="button" id="studioProjectScope" title="本轮项目资料">'+icon('folder')+'<span>项目资料</span></button>':''}
  ${c.group&&typeof workflow32Menu==='function'?btn('workflow32','协作模板',null,'plain'):''}
  <span class="fill"></span>${btn('send','发送','send','primary studio-ready')}</div></div><div id="studioKeys" class="micro"><button type="button" id="studioLatest" class="plain" hidden>回到最新</button><span class="studio-keys-hint">${db.prefs.enter?'Enter 发送':'Ctrl + Enter 发送'} · Shift + Enter 换行</span></div></section></div>
  <aside id="studioInspector" aria-label="账号额度、任务与项目资料">
   <section id="studioQuotaSide" class="studio-side-section" aria-labelledby="studioQuotaTitle" data-studio-quota-chat="${esc(c.id)}"><div class="studio-quota-heading"><div class="studio-section-title" id="studioQuotaTitle">${icon('stack')}账号额度</div><button type="button" class="plain studio-quota-query" id="studioQuotaQuerySide" aria-describedby="studioQuotaQueryStatusSide" disabled>查询额度</button></div><div class="studio-kicker studio-quota-source">${c.group?'本群 '+new Set(c.ids.filter(id=>find(id))).size+' 位账号':'当前会话账号'} · 非实时</div><p class="studio-quota-query-status" id="studioQuotaQueryStatusSide" role="status" aria-live="polite" hidden></p>${studioQuota349Rows(c)}</section>
   <section class="studio-side-section"><div class="studio-section-title">${icon('clock')}任务动态</div><div class="studio-kicker">当前会话</div><div id="studioJobTitle" aria-live="polite"></div><progress id="studioProgress" aria-label="任务进度位置" hidden></progress><small id="studioProgressLabel" hidden></small>${btn('studioTasksSide','查看任务看板','stack','plain')}</section>
   ${typeof project32Scope==='function'?'<section class="studio-side-section"><div class="studio-section-title">'+icon('book')+'本轮项目资料</div><div id="studioScopeLabel" role="status"></div><p class="hint">资料仅限本轮审批的实际收件人，发送前确认完整内容。</p>'+btn('studioScopeSide','查看与选择资料','folder','plain')+'</section>':''}
   <section class="studio-side-section"><div class="studio-section-title">${icon('users')}${c.group?'群聊成员':'私聊联系人'}</div><div class="studio-kicker">${c.group?c.ids.length+' 位 AI 成员 · '+esc(kinds[c.kind]):'一对一对话'}</div><p class="hint">参与会话不等于实际接收资料。</p>${c.group?btn('studioMembersSide','查看成员与角色','users','plain'):''}</section>
  </aside></div>`;
  act('back',studioDrawerToggle);act('connect',()=>privateAccount&&typeof privateSessionBusy==='function'&&privateSessionBusy()?notice('请先完成或取消当前新建会话操作。'):lockedGroup(c)?groupEditor(c):connect(c));act('more',()=>chatOptions(c));
  if(privateAccount){
    $('#main header')?.classList.add('studio-private-header');
    const manual=$('#connect');
    manual.title=child?'仅查看或手动接入当前独立会话，不改变主聊天':'主聊天：由你手动选择官网会话并接入';
    manual.setAttribute('aria-label',manual.title);
    act('studioPrivateNew',async()=>{
      if(current()!==c||screen!=='inbox'||typeof startPrivateSession!=='function')return;
      const created=await startPrivateSession(c.ids[0]);
      if(created&&screen==='inbox'&&current()===created&&studioPrivateChild(created)&&!$('#popup')?.open)$('#draft')?.focus({preventScroll:true});
    });
    act('studioPrivateCancel',()=>{if(typeof cancelPrivateSessionCreate==='function')return cancelPrivateSessionCreate()});
    act('studioPrivateOutcomeDismiss',()=>{if(typeof private404OutcomeDismiss==='function')return private404OutcomeDismiss()});
    act('studioPrivateMain',()=>{const main=direct(c.ids[0]);if(main&&main!==c){enter(main);if(screen==='inbox'&&current()===main&&!$('#popup')?.open)$('#draft')?.focus({preventScroll:true})}});
  }
  act('topics',()=>topicsMenu(c));act('sum',()=>summarize(c));act('mode',()=>studioOpenMode(c));act('at',()=>studioOpenAnchored($('#at'),()=>mentions(c)));
  if(typeof workflow32Menu==='function')act('workflow32',()=>workflow32Menu(c));
  act('attach',()=>chooseFile(c));act('lib',()=>studioOpenAnchored($('#lib'),()=>chooseMaterial(c)));
  for(const id of ['mode','at','lib']){const tool=$('#'+id);if(tool){tool.setAttribute('aria-haspopup','dialog');tool.setAttribute('aria-expanded','false')}}
  act('send',async()=>{
    const intent={};studioSendIntent.set(c,intent);
    try{return await sendDraft(c)}finally{if(studioSendIntent.get(c)===intent)studioSendIntent.delete(c)}
  });
  const timeline=$('#timeline');
  timeline.addEventListener('scroll',()=>refreshStudioLatest(timeline),{passive:true});
  act('studioLatest',()=>{timeline.scrollTop=timeline.scrollHeight;timeline.focus({preventScroll:true});refreshStudioLatest(timeline)});
  act('studioTasksTop',taskBoard);act('studioTasksSide',taskBoard);act('studioMembersSide',()=>groupEditor(c));
  act('studioQuotaTop',()=>studioQuota349Open(c));
  if(typeof quota3411ChatQuery==='function')act('studioQuotaQuerySide',()=>quota3411ChatQuery(c));
  if(typeof quota3411ChatQueryDisplay==='function')quota3411ChatQueryDisplay();
  if(typeof project32Scope==='function'){act('studioProjectScope',()=>project32Scope(c));act('studioScopeSide',()=>project32Scope(c))}
  const area=$('#draft');
  if(lockedGroup(c)){
    area.disabled=true;area.placeholder='群内不足两位 Muse，请先添加群成员';
    for(const b of $$('#tools button,#sum'))if(b.id!=='mode')b.disabled=true
  }
  let composing=false;
  area.oninput=()=>{c.draft=area.value;studioDraftSize(area,!composing);refreshStudioSendAppearance(c);saveSoon();renderList()};
  area.addEventListener('compositionstart',()=>{composing=true;studioDraftMotions.get(area)?.cancel();studioDraftMotions.delete(area)});
  area.addEventListener('compositionend',()=>{composing=false});
  area.onkeydown=e=>{if(!composing&&!e.isComposing&&e.keyCode!==229&&e.key==='Enter'&&!e.shiftKey&&(db.prefs.enter||e.ctrlKey)){e.preventDefault();$('#send').click()}};
  // Mount the final layout before rendering posts, so the initial latest
  // scroll position is computed against the actual chat width/height.
  if(typeof workspace40Mount==='function')workspace40Mount(c);
  studioDraftSize(area);draw(c);
}
function draw(c){
  update();if(screen!=='inbox'||activeId!==c.id||!$('#timeline'))return;
  let box=$('#timeline');
  if(!c.msgs.length){
    const child=studioPrivateChild(c),privateAccount=studioPrivateAccount(c),ready=!c.group&&linked.has(studioPrivateChatSlot(c));
    const heroText=c.group?'发送时会为本轮成员检查独立的群聊页面。':ready?(child?(typeof private403PendingAllocation==='function'&&private403PendingAllocation(c)?'独立侧聊已打开。首次实际发送文字后，官网会分配会话编号。':'独立会话已接入，发送第一条消息吧。'):'会话已接入，发送第一条消息吧。'):find(c.ids[0]).provider?'请先配置外部文字接口。':child?'此独立会话尚未接入，请核对其网页后接入。':'在 Muse 网页登录后，由你手动选择官网会话并接入主聊天。';
    box.innerHTML=`<div class="hero">${av(c)}<h2>${esc(studioPrivateTitle(c))}</h2><p>${heroText}</p>
    ${btn('first',lockedGroup(c)?'添加群成员':c.group?'接入群成员':ready?'写消息':find(c.ids[0]).provider?'配置接口':child?'查看 / 接入本会话':privateAccount?'打开网页并手动接入':'打开 Muse 登录页',null,'primary')}</div>`;
    act('first',()=>lockedGroup(c)?groupEditor(c):ready?$('#draft').focus():privateAccount&&typeof privateSessionBusy==='function'&&privateSessionBusy()?notice('请先完成或取消当前新建会话操作。'):connect(c))
  }else renderPosts(c,box);
  if(typeof runPanel==='function')runPanel(c);if(typeof chips==='function')chips(c);
  refreshProject32Indicator(c);privateSessionRefreshUI();
}
function onHost(m){if(!db)return;if(m.event==='directQuotaReady'){official411Ready(m.id);return}if(m.event==='dock'&&screen==='official'){official410LegacyOverlay=!!m.id;if(m.id)official410Suspend();else official410Schedule()}if(typeof handleEvent==='function')handleEvent(m)}
async function home(){
 let raw;
 try{raw=await call('load');db=migrate(decodeStartupState(raw));}
 catch(e){const recovery=new Error(e?.message||'本地数据读取失败');recovery.storageRecovery=true;throw recovery;}
 await loadProviders();appearance();activeId=firstVisible();
 if(mode&&!['--official410','--official411','--official412'].includes(mode)&&current()){current().unread=0;if(typeof v4SessionReveal==='function')v4SessionReveal(current())}
 await write();navigate(!mode||['--official410','--official411','--official412'].includes(mode)?'official':'inbox');studioInstallGestures();studioInstallAnchors();
 if(typeof private404OutcomeRefresh==='function')private404OutcomeRefresh();
 studioDrawerInstall();
 window.addEventListener('resize',()=>{studioDraftSize($('#draft'));studioPlacePopup()});
  if(typeof matchMedia==='function')matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',studioReduceActiveMotion);
  window.addEventListener('unhandledrejection',e=>error(e.reason?.message||'操作未完成'));
 if(typeof startWatch==='function')startWatch();
 if(mode==='--batch')startupPages()
}
