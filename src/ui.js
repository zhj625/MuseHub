const tabs={inbox:['消息','chat'],people:['联系人','user'],groups:['群聊','users'],files:['文件','folder'],accounts:['账号','stack'],settings:['设置','cog']};
const areaNames={files:'文件与知识库',accounts:'账号管理'};
const btn=(id,title,i,cls='ico')=>`<button type="button" class="${cls}" id="${id}" title="${esc(title)}" aria-label="${esc(title)}">${i?icon(i):''}${cls.includes('ico')?'':esc(title)}</button>`;
const act=(id,f)=>{const b=$('#'+id);if(b)b.onclick=async e=>{try{return await f(e)}catch(err){error(err.message)}}};
const av=c=>c.group?`<span class="groupFace" role="img" aria-label="群聊"></span>`:face(find(c.ids[0]));
const time=t=>t?new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
const day=t=>new Date(t).toLocaleDateString('zh-CN');
const stamp=t=>t?(day(t)===day(Date.now())?time(t):new Date(t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})):'';
const direct=id=>db.chats.find(c=>!c.group&&c.ids[0]===id);
function stateOf(c){
  if(preparing.has(c.id))return '正在接入本群发言成员…';
  if(jobs.has(c.id))return jobs.get(c.id).phase;
  if(lockedGroup(c))return '成员不足 · 请添加群成员';
  if(!c.group&&find(c.ids[0]).provider)return configured.has(c.ids[0])?'外部接口 · '+configured.get(c.ids[0]).host:'请先配置外部接口';
  if(c.group)return `${c.ids.length+1} 位成员 · ${kinds[c.kind]}模式 · 本群已接入 ${c.ids.filter(id=>linked.has(find(id).provider?slot(c,id):c.slots[id])).length}/${c.ids.length}`;
  return linked.has(c.ids[0])?'已接入':slots.get(c.ids[0])?.status||'未接入';
}
function renderNav(){
  const n=db.chats.reduce((a,c)=>a+c.unread,0);
  $('#nav').innerHTML=`<div class="logo" role="img" aria-label="MuseHub" title="MuseHub"></div><span class="studio-wordmark" aria-hidden="true">MuseHub</span>`+Object.entries(tabs).map(([k,[label,i]])=>
    (k==='settings'?'<div class="fill"></div>':'')+`<button title="${areaNames[k]||label}" data-nav="${k}" class="${k===screen?'on':''}">${icon(i)}${label}${k==='inbox'&&n?`<span class="badge" style="position:absolute;right:0;top:1px">${n}</span>`:''}</button>`).join('');
  $$('[data-nav]').forEach(b=>b.onclick=()=>{navigate(b.dataset.nav);if(innerWidth<=825)document.body.classList.add('drawer')});
}
function navigate(to){
  screen=to;filter='';renderNav();
  $('#listHead').innerHTML=`<div class="row"><h1 class="fill">${areaNames[to]||tabs[to][0]}</h1><button id="add" class="primary" title="${['people','accounts'].includes(to)?'添加账号':to==='files'?'添加资料':to==='settings'?'使用说明':'新建群聊'}">${icon(to==='settings'?'help':'plus')}</button></div>
   ${to==='settings'?'':`<div class="search">${icon('search')}<input id="query" placeholder="${to==='inbox'?'搜索会话与消息':'搜索'}"></div>`}`;
  if(to==='inbox')$('#listHead').insertAdjacentHTML('beforeend','<button id="quickBatch" title="账号管理与批量加载"></button>');
  if($('#query'))$('#query').oninput=e=>{filter=e.target.value.trim().toLowerCase();renderList()};
  act('add',()=>['accounts','people'].includes(to)?editAccount():to==='files'?editMaterial():to==='settings'?guide():groupEditor());
  $('#bottom').innerHTML=to==='inbox'?btn('board','任务看板','stack','pale')+(typeof project32Center==='function'?btn('project32Center','项目空间','folder','plain'):'')+(typeof artifact32Center==='function'?btn('artifact32Center','成果','book','plain'):'')+btn('archive','旧版讨论记录','clock','plain'):'';
  if(to==='accounts'||to==='people')$('#bottom').innerHTML=btn('removed','已删除账号（'+db.removed.length+'）','trash','plain');
  act('board',taskBoard);act('removed',removedAccounts);act('archive',()=>archive());
  if(typeof project32Center==='function')act('project32Center',project32Center);
  if(typeof artifact32Center==='function')act('artifact32Center',artifact32Center);
  renderList();updateBatchUI();
  if(to==='inbox'&&current())showChat();
  else if(typeof workspace==='function')workspace(to);
  else panel(areaNames[to]||tabs[to][0],'<div class="blank">从左侧选择项目</div>');
}
function showHeader(title,sub='',actions='',avatar=''){
 return `<header>${btn('back','会话列表','menu')}${avatar}<div class="title"><h2 class="cut">${esc(title)}</h2><small id="sub">${esc(sub)}</small></div>${actions}</header>`
}
function panel(title,html,tools=''){
 $('#main').innerHTML=showHeader(title,'MuseHub',tools)+`<section class="cnt">${html}</section>`;act('back',()=>document.body.classList.toggle('drawer'))
}
function renderList(){
  const list=$('#list');if(!list)return;
  if(['files','settings'].includes(screen)&&typeof otherList==='function')return otherList(screen);
  let rows=db.chats.filter(c=>screen==='groups'?c.group:screen==='inbox'?!c.hidden:!c.group);
  if(screen==='inbox')rows.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.when-a.when);
  const match=s=>String(s||'').toLowerCase().includes(filter);
  list.innerHTML=rows.filter(c=>match(nameOf(c))||(!c.group&&match([find(c.ids[0]).group,find(c.ids[0]).role,find(c.ids[0]).note].join(' ')))||screen==='inbox'&&c.msgs.some(p=>match(p.text))).map(c=>{
    const a=c.group?null:find(c.ids[0]),p=c.msgs.at(-1);
    const preview=screen==='people'||screen==='accounts'?`${a.group} · ${a.role}`:c.draft?'[草稿] '+c.draft:p?(p.author==='me'?'我：':p.author==='sys'?'':p.name+'：')+p.text:stateOf(c);
    return `<button class="item ${activeId===c.id&&screen==='inbox'?'active':''}" data-thread="${c.id}">${av(c)}<span class="mid"><span class="row"><b class="cut fill">${esc(nameOf(c))}</b>${c.pinned?icon('pin'):''}<small>${stamp(c.when)}</small></span><span class="row"><small class="cut fill">${screen==='accounts'?`<span data-state="${a.id}">${stateBadge(a.id)}</span>`:esc(preview)}</small>${c.unread?`<span class="badge">${c.unread}</span>`:''}</span></span></button>`
  }).join('')||'<div class="blank">暂无匹配内容</div>';
  $$('[data-thread]').forEach(b=>{
    b.oncontextmenu=e=>{e.preventDefault();threadMenu(byId(b.dataset.thread))};
    b.onclick=()=>{
      const c=byId(b.dataset.thread);
      if(screen==='accounts')return manageAccount(find(c.ids[0]));
      const hit=filter&&screen==='inbox'?c.msgs.findLast(p=>match(p.text)):null;
      enter(c,hit?.id);
      if(!c.group&&!hit&&!mode&&['待登录或验证','待确认','待接入','网页异常'].includes(directState(c.ids[0])))openMember(c,c.ids[0])
    }
  })
}
function enter(c,hit){
  if(!c)return;
  if(docked)call('hide');document.body.classList.remove('drawer');
  c.hidden=false;activeId=db.last=c.id;c.unread=0;navigate('inbox');saveSoon();
  if(hit){const b=$('[data-msg="'+hit+'"]');if(b){b.scrollIntoView({block:'center'});b.classList.add('mark')}}
  if(typeof wake==='function')wake(c)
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
function refreshStudioComposerTags(c){
  const at=$('#at');if(!at||current()!==c||screen!=='inbox')return;
  const n=c.ids.filter(id=>c.mentions?.includes(id)).length;
  at.querySelector('span').textContent=n?'指定 '+n+' 人':'指定成员';
  at.classList.toggle('studio-selected',n>0);
  at.title=n?'已指定 '+n+' 位回答成员，实际收件人以发送前核对为准':'指定本轮回答成员';
  at.setAttribute('aria-label',at.title);
}
function refreshStudioInspector(c){
  if(current()!==c||screen!=='inbox'||!$('#studioJobTitle'))return;
  const j=jobs.get(c.id),checking=preparing.has(c.id),p=$('#studioProgress'),label=$('#studioProgressLabel');
  $('#studioJobTitle').textContent=checking?'正在检查本轮成员':j?(j.paused?'已暂停':j.phase||'正在执行'):'当前会话无运行中任务';
  p.hidden=!j||checking;label.hidden=!j||checking;
  if(j){
    const total=Math.max(1,j.plan.length),done=Math.max(0,Math.min(total,j.pos));
    p.max=total;p.value=done;label.textContent='进度位置 '+done+' / '+total+'（不等于成功回执）';
  }
}
function studioDraftSize(area){
  if(!area)return;
  area.style.height='auto';
  const cap=Math.min(156,innerHeight<=680?Math.min(120,Math.floor(innerHeight*.2)):Math.floor(innerHeight*.24));
  area.style.height=Math.max(43,Math.min(cap,area.scrollHeight))+'px';
}
function update(){
  renderNav();renderList();updateBatchUI();
  if(screen==='inbox'&&current()&&$('#sub'))$('#sub').textContent=stateOf(current());
  refreshProject32Indicator(current());
}
function showChat(){
  const c=current();
  $('#main').innerHTML=showHeader(nameOf(c)+(c.topicName?' · '+c.topicName:''),stateOf(c),`${c.group?btn('topics','话题',null,'plain')+btn('sum','总结',null,'optional plain'):''}${btn('studioTasksTop','任务','clock','studio-header-action plain')}${btn('connect',lockedGroup(c)?'添加群成员':c.group?'接入成员':find(c.ids[0]).provider?'接口配置':'登录 / 接入','login','pale')}${btn('more','会话设置','dots')}`,av(c))+
  `<div id="studioChat"><div id="studioThread"><section id="timeline"></section><section class="composer"><div id="run" hidden></div><div class="writebox"><div id="chips"></div><div id="project32Pending" class="hint" role="status" hidden></div>
  <textarea id="draft" rows="2" maxlength="5000" aria-label="聊天消息" placeholder="${c.group?'有什么想交给 AI 团队完成？输入 @ 指定成员':'发消息给 '+esc(nameOf(c))}">${esc(c.draft)}</textarea>
  <div id="tools" role="group" aria-label="消息工具">${btn('attach','发送文件','clip')}<span class="studio-sep" aria-hidden="true"></span>
  ${c.group?'<button class="ico" type="button" id="mode" title="协作模式与群设置">'+icon('stack')+esc(kinds[c.kind])+'<span class="studio-chevron" aria-hidden="true">'+icon('right')+'</span></button><button class="ico" type="button" id="at" title="指定回答成员">'+icon('users')+'<span>指定成员</span></button>':''}
  ${btn('lib','资料库','book','plain')}${typeof project32Scope==='function'?'<button class="plain" type="button" id="studioProjectScope" title="本轮项目资料">'+icon('folder')+'<span>项目资料</span></button>':''}
  ${c.group&&typeof workflow32Menu==='function'?btn('workflow32','协作模板',null,'plain'):''}
  <span class="fill"></span>${btn('send','发送','send','primary studio-ready')}</div></div><div id="studioKeys" class="micro">${db.prefs.enter?'Enter 发送':'Ctrl + Enter 发送'} · Shift + Enter 换行</div></section></div>
  <aside id="studioInspector" aria-label="任务与项目资料">
   <section class="studio-side-section"><div class="studio-section-title">${icon('clock')}任务动态</div><div class="studio-kicker">当前会话</div><div id="studioJobTitle" aria-live="polite"></div><progress id="studioProgress" aria-label="任务进度位置" hidden></progress><small id="studioProgressLabel" hidden></small>${btn('studioTasksSide','查看任务看板','stack','plain')}</section>
   ${typeof project32Scope==='function'?'<section class="studio-side-section"><div class="studio-section-title">'+icon('book')+'本轮项目资料</div><div id="studioScopeLabel" role="status"></div><p class="hint">资料仅限本轮审批的实际收件人，发送前确认完整内容。</p>'+btn('studioScopeSide','查看与选择资料','folder','plain')+'</section>':''}
   <section class="studio-side-section"><div class="studio-section-title">${icon('users')}${c.group?'群聊成员':'私聊联系人'}</div><div class="studio-kicker">${c.group?c.ids.length+' 位 AI 成员 · '+esc(kinds[c.kind]):'一对一对话'}</div><p class="hint">参与会话不等于实际接收资料。</p>${c.group?btn('studioMembersSide','查看成员与角色','users','plain'):''}</section>
  </aside></div>`;
  act('back',()=>document.body.classList.toggle('drawer'));act('connect',()=>lockedGroup(c)?groupEditor(c):connect(c));act('more',()=>chatOptions(c));
  act('topics',()=>topicsMenu(c));act('sum',()=>summarize(c));act('mode',()=>groupEditor(c));act('at',()=>mentions(c));
  if(typeof workflow32Menu==='function')act('workflow32',()=>workflow32Menu(c));
  act('attach',()=>chooseFile(c));act('lib',()=>chooseMaterial(c));act('send',()=>sendDraft(c));
  act('studioTasksTop',taskBoard);act('studioTasksSide',taskBoard);act('studioMembersSide',()=>groupEditor(c));
  if(typeof project32Scope==='function'){act('studioProjectScope',()=>project32Scope(c));act('studioScopeSide',()=>project32Scope(c))}
  const area=$('#draft');
  if(lockedGroup(c)){
    area.disabled=true;area.placeholder='群内不足两位 Muse，请先添加群成员';
    for(const b of $$('#tools button,#sum'))if(b.id!=='mode')b.disabled=true
  }
  area.oninput=()=>{c.draft=area.value;studioDraftSize(area);saveSoon();renderList()};
  let composing=false;
  area.addEventListener('compositionstart',()=>{composing=true});
  area.addEventListener('compositionend',()=>{composing=false});
  area.onkeydown=e=>{if(!composing&&!e.isComposing&&e.keyCode!==229&&e.key==='Enter'&&!e.shiftKey&&(db.prefs.enter||e.ctrlKey)){e.preventDefault();$('#send').click()}};
  studioDraftSize(area);draw(c);
}
function draw(c){
  update();if(screen!=='inbox'||activeId!==c.id||!$('#timeline'))return;
  let box=$('#timeline');
  if(!c.msgs.length){
    box.innerHTML=`<div class="hero">${av(c)}<h2>${esc(nameOf(c))}</h2><p>${c.group?'发送时会为本轮成员检查独立的群聊页面。':linked.has(c.ids[0])?'会话已接入，发送第一条消息吧。':find(c.ids[0]).provider?'请先配置外部文字接口。':'在 Muse 网页登录并接入聊天，即可开始私聊。'}</p>
    ${btn('first',lockedGroup(c)?'添加群成员':c.group?'接入群成员':linked.has(c.ids[0])?'写消息':find(c.ids[0]).provider?'配置接口':'打开 Muse 登录页',null,'primary')}</div>`;
    act('first',()=>lockedGroup(c)?groupEditor(c):!c.group&&linked.has(c.ids[0])?$('#draft').focus():connect(c))
  }else renderPosts(c,box);
  if(typeof runPanel==='function')runPanel(c);if(typeof chips==='function')chips(c);
  refreshProject32Indicator(c);
}
function onHost(m){if(!db)return;if(typeof handleEvent==='function')handleEvent(m)}
async function home(){
 let raw;
 try{raw=await call('load');db=migrate(decodeStartupState(raw));}
 catch(e){const recovery=new Error(e?.message||'本地数据读取失败');recovery.storageRecovery=true;throw recovery;}
 await loadProviders();appearance();activeId=firstVisible();
 if(current())current().unread=0;
 await write();navigate('inbox');
 $('#main').addEventListener('pointerdown',e=>{if(!e.target.closest('#back'))document.body.classList.remove('drawer')});
 window.addEventListener('resize',()=>studioDraftSize($('#draft')));
  window.addEventListener('unhandledrejection',e=>error(e.reason?.message||'操作未完成'));
 if(typeof startWatch==='function')startWatch();
 if(!mode||mode==='--batch')startupPages()
}
