// 3.4 studio visual/interaction acceptance. Local synthetic WebView2 only.
// Production state, account profiles and external providers are never accessed.
// Light appearance is an explicit 3.4 user choice; old dark preference remains stored.
function ui340LightSurface(el){
 const numbers=color=>color.match(/[\d.]+/g)?.map(Number);
 const visible=v=>v&&v.length>=3&&(v.length<=3||v[3]>.05);
 const bright=v=>.2126*v[0]+.7152*v[1]+.0722*v[2]>=180;
 for(let x=el;x;x=x.parentElement){
  const css=getComputedStyle(x);
  // Computed backgroundColor is transparent for legitimate layered gradients.
  // Check every nontransparent computed gradient stop, as well as solid colors;
  // do not accept a dark gradient simply because the base color is clear.
  const stops=[...css.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)].map(m=>numbers(m[1])).filter(visible);
  if(stops.length)return stops.every(bright);
  const v=numbers(css.backgroundColor);
  if(visible(v))return bright(v);
 }
 return false;
}
async function ui340Checks(){
 assert(mode==='--ui340','ui340 fixture required');
 const info=await call('init');assert(info.version==='4.0.2','current UI build version');
 await home();
 const [a,b,d]=db.accounts.map(x=>x.id),dm=direct(a);
 assert(a&&b&&d&&dm,'three synthetic members');
 const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden'&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
 const fit=label=>assert(document.documentElement.scrollWidth<=innerWidth+1,label+' document horizontal fit');
 const shot=async name=>{await sleep(80);await call('ui340Capture',{screen:name})};
 const until=async(pred,label,tries=160)=>{for(let i=0;i<tries;i++){if(await pred())return;await sleep(35)}throw Error('UI 3.4 timeout: '+label)};
 const art=el=>getComputedStyle(el).backgroundImage;
 const draft=(c,text)=>{assert(current()===c&&$('#draft'),'draft context');$('#draft').value=text;$('#draft').dispatchEvent(new Event('input',{bubbles:true}))};
 const noticeSafe=async label=>{
  notice('合成状态提示 · 不遮挡操作');await sleep(35);
  const tip=$('#notice');assert(vis(tip),label+' toast visible');
  const a=tip.getBoundingClientRect(),overlap=b=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
  for(const id of ['tools','send','stop','studioTasksTop','connect','more','back','topics','sum']){
   const e=$('#'+id);if(vis(e))assert(!overlap(e.getBoundingClientRect()),label+' toast obscures '+id)
  }
 };
 const openMore=()=>{if($('#workspace40HeaderMenu').hidden)$('#workspace40MoreToggle').click()};
 const openPlus=()=>{if($('#workspace40ToolsMenu').hidden)$('#workspace40ToolsToggle').click()};
 const openDetail=()=>{if($('#studioInspector').hidden)$('#workspace40DetailsToggle').click()};
 const closeDetail=()=>{if(!$('#studioInspector').hidden)$('#workspace40DetailsToggle').click()};
 const openWorkspace=async()=>{if(studioDrawerNarrow()&&!studioDrawerShown())studioDrawerOpen();const d=$('#shell40Workspaces');assert(d&&vis(d.querySelector('summary')),'More Workspaces disclosure visible');if(!d.open)d.open=true;await sleep(70);assert(d.open,'workspace expanded')};
 const checkTools=label=>{
  for(const id of ['workspace40ToolsToggle','workspace40MoreToggle','send'])assert(vis($('#'+id)),label+' accessible '+id);
  openPlus();for(const id of ['attach','lib','studioProjectScope'])assert(vis($('#'+id)),label+' actual visible menu action '+id);$('#workspace40ToolsToggle').click();
  openMore();assert(vis($('#studioTasksTop')),label+' actual task action visible');$('#workspace40MoreToggle').click();
  const tools=$('#tools');assert(tools&&tools.scrollWidth<=tools.clientWidth+2,label+' composer toolbar fits');
 };
 await call('ui340Resize',{preset:'wide'});
 await until(()=>innerWidth>=1281,'wide logical viewport');
 assert($$('[data-nav]').length===5&&!$('[data-nav="people"]')&&$('[data-nav="accounts"]')&&$$('symbol[id^="i-"]').length===24,'unified five destinations, original 24 SVG symbols');
 assert(art($('nav .logo')).includes('data:image/webp;base64,')&&getComputedStyle($('nav .logo')).backgroundSize==='contain','original Muse full artwork');
 assert(!vis($('#studioInspector'))&&vis($('#workspace40DetailsToggle')),'wide inspector intentionally collapsed with reachable trigger');openDetail();assert(vis($('#studioInspector')),'opened wide inspector visible');
 checkTools('wide private');fit('wide empty');
 await shot('overview');
 // All states below are created in this test-only sandbox, never real profiles.
 const g=thread(true,[a,b,d],'产品研究小组');g.kind='parallel';db.chats.unshift(g);
 const ga=await linkFor(g,a),gb=await linkFor(g,b),gd=await linkFor(g,d);
 async function linkFor(c,id){
   enter(c);const k=slot(c,id);await openMember(c,id);
   await call('testTab',{id:k,path:'1',write:'1'});await call('bind',{id:k});await call('hide');
   assert(linked.has(k),'local fixture linked');return k
 }
 const count=async k=>Number(JSON.parse(await call('batchFixture',{id:k,scene:'check'})));
 const slotsForTest=[ga,gb,gd];
 const counts=async()=>JSON.stringify(await Promise.all(slotsForTest.map(count)));
 enter(g);
 const origin=message(g,'me','本周把研究报告整理成可执行的计划，先独立给出建议。',{status:'2 条回复',targets:[a,b]});
 message(g,a,'先明确目标用户、适用边界和三项核心需求，再按优先级分配任务。',{name:find(a).name,role:member(g,a).role,batch:origin.id});
 message(g,b,'我会从用户体验和信息结构两方面核对，列出可验证的改进清单。',{name:find(b).name,role:member(g,b).role,batch:origin.id});
 g.unread=0;draw(g);
 assert(art($('.post .face'))===art($('nav .logo'))&&getComputedStyle($('.post .face')).backgroundSize==='contain','full original group avatar');
 // Test native editor sizing, draft scope and keyboard behavior, including an
 // explicit composition lifecycle. A click spy only checks keyboard routing;
 // actual transport is exercised below and in all prior business suites.
 const firstHeight=$('#draft').getBoundingClientRect().height;
 draft(g,'第一行\n第二行\n第三行\n第四行\n第五行\n第六行');
 const grown=$('#draft').getBoundingClientRect().height;
 assert(grown>=firstHeight&&grown<=(innerHeight*.26)+10,'draft autogrow bounded');
 draft(g,'合成草稿，切换后应保留');
 enter(dm);assert($('#draft').value==='','private draft isolation');enter(g);assert($('#draft').value==='合成草稿，切换后应保留','group draft preserved');
 const area=$('#draft'),send=$('#send'),oldClick=send.onclick,oldEnter=db.prefs.enter;
 let keyboardCalls=0;
 const key=(props={})=>{const e=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,...props});area.dispatchEvent(e);return e.defaultPrevented};
 try{
  send.onclick=()=>{keyboardCalls++};db.prefs.enter=true;
  area.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
  assert(!key()&&keyboardCalls===0,'IME active composition Enter never sends');
  area.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
  assert(!key({isComposing:true})&&keyboardCalls===0,'IME isComposing Enter never sends');
  assert(!key({shiftKey:true})&&keyboardCalls===0,'Shift Enter stays newline');
  assert(key()&&keyboardCalls===1,'Enter shortcut invokes existing send button');
  db.prefs.enter=false;
  assert(!key()&&keyboardCalls===1,'plain Enter when Ctrl Enter preference');
  assert(key({ctrlKey:true})&&keyboardCalls===2,'Ctrl Enter invokes existing send button');
  assert(area.value==='合成草稿，切换后应保留','keyboard routing does not change synthetic draft');
 }finally{send.onclick=oldClick;db.prefs.enter=oldEnter}
 // Create real locally versioned project and two references via existing UI.
 await openWorkspace();assert(vis($('#project32Center')),'actual project workspace accessible');await $('#project32Center').onclick();$('#project32Name').value='研究项目 · 合成样例';await $('#project32Add').onclick();
 const p=db.projects32.projects.at(-1);assert(p&&p.items.length===0,'actual project created');
 async function addItem(title,body){
  $('#projectNewItem').click();$('#project32Title').value=title;$('#project32Body').value=body;
  $('#project32Source').value='隔离测试来源';await $('#project32ItemKeep').onclick();
 }
 await addItem('当前需求与范围','SYNTH_UI340_SELECTED_CONTEXT');
 await addItem('本轮不使用的记录','SYNTH_UI340_NOT_SELECTED');
 assert(p.items.length===2,'actual local project items');await shot('projects');
 closePop();enter(g);
 openDetail();openPlus();assert(vis($('#studioProjectScope'))&&vis($('#studioScopeSide')),'two real scope entrances wide');$('#workspace40ToolsToggle').click();
 $('#studioScopeSide').click();assert($('#popup').open&&$$('[data-project-ref]').length===2,'side scope opens real picker');
 $$('[data-project-ref]').forEach((x,i)=>x.checked=i===0);
 await shot('approval');$('#projectScopeKeep').click();
 assert(project32Active(g)?.refs.length===1&&$('#project32Pending').textContent.includes('1'),'selected context true local state');
 assert($('#studioScopeLabel').textContent.includes('1'),'inspector reflects real selected scope');
 $('#at').click();$('[data-at="'+a+'"]').checked=true;$('[data-at="'+b+'"]').checked=false;$('[data-at="'+d+'"]').checked=false;$('#pickAt').click();
 assert(g.mentions.length===1&&g.mentions[0]===a&&$('#at').textContent.includes('1'),'selected actual recipient reflected');
 draft(g,'请根据本轮选中的项目资料，写出三个下一步行动。');
 checkTools('wide selected');await noticeSafe('wide selected');await shot('composer');
 // Actual scope confirmation cancel makes ZERO local fixture sends. Then a
 // confirmed synthetic request exercises the actual dispatcher with one slot.
 const before=await counts(),nativeConfirm=window.confirm,nativeCall=call,confirmations=[];
 let unblock,readHeld=false,release=()=>{};
 try{
  window.confirm=s=>{confirmations.push(String(s));return false};
  await $('#send').onclick();
  assert(await counts()===before&&confirmations.length===1,'scope Cancel zero fixture sends');
  assert(confirmations[0].includes('SYNTH_UI340_SELECTED_CONTEXT')&&!confirmations[0].includes('SYNTH_UI340_NOT_SELECTED')&&confirmations[0].includes(find(a).name),'confirmation exact context/recipient');
  assert(project32Active(g)?.refs.length===1&&g.draft.includes('下一步行动'),'cancel preserves explicit scope and draft');
  await call('batchFixture',{id:ga,scene:'live'});
  const hold=new Promise(ok=>unblock=ok);release=()=>{if(unblock){unblock();unblock=null}};
  call=async function(op,args={}){
   if(op==='providerChat')throw Error('No real provider in UI fixture');
   if(op==='page'&&args.action==='send')assert(args.id===ga,'only approved fixture recipient');
   if(op==='page'&&args.action==='read'&&args.id===ga&&!readHeld){readHeld=true;await hold}
   return nativeCall(op,args)
  };
  window.confirm=s=>{confirmations.push(String(s));return true};
  await $('#send').onclick();
  await until(()=>jobs.has(g.id)&&readHeld,'real run is active');
  openDetail();const pbar=$('#studioProgress');assert(vis(pbar)&&!$('#studioProgressLabel').hidden&&$('#studioJobTitle').textContent!=='当前会话无运行中任务','actual running task displayed');
  assert(vis($('#run'))&&vis($('#stop')),'actual stop action accessible');
   assert($('#studioJobTitle').classList.contains('studio-running')&&$('#run').classList.contains('studio-running'),'true active fixture run displays bounded motion status');
  await noticeSafe('running');await shot('chat');
  release();call=nativeCall;
  await idle(g);
  assert((await count(ga))===JSON.parse(before)[0]+1&&(await count(gb))===JSON.parse(before)[1]&&(await count(gd))===JSON.parse(before)[2],'only exact selected fixture slot used');
  assert(!project32Active(g)&&!g.draft,'approved scope consumed, draft cleared');
  assert(!jobs.has(g.id)&&$('#studioJobTitle').textContent.includes('无运行中任务'),'completed task no fake live progress');
   assert(!$('#studioJobTitle').classList.contains('studio-running')&&!$('#run').classList.contains('studio-running'),'settled run never retains active motion');
 }finally{release();call=nativeCall;window.confirm=nativeConfirm}
 // Every new visual shortcut uses the existing real task/project/role handlers.
 enter(g);openMore();$('#studioTasksTop').focus();assert(document.activeElement===$('#studioTasksTop'),'task shortcut keyboard focus');
 $('#studioTasksTop').click();assert($('#popup').open&&$('#popup').textContent.includes('任务看板'),'actual task board shortcut');await shot('tasks');closePop();
 openDetail();$('#studioMembersSide').click();assert($('#popup').open&&$('#gname'),'actual group editor');closePop();
 openPlus();$('#workflow32').click();assert($('#popup').open,'existing workflow chooser');await shot('workflow');closePop();
 await openWorkspace();assert(vis($('#artifact32Center')),'actual artifact workspace accessible');$('#artifact32Center').click();assert($('#popup').open&&$('#popup').textContent.includes('成果'),'actual artifact center');await shot('artifacts');closePop();
 // Normal and narrow windows use the real responsive controls, not an absent
 // inspector or hidden fake switches.
 closeDetail();await call('ui340Resize',{preset:'normal'});await sleep(100);
 checkTools('normal');fit('normal');openMore();assert(vis($('#studioTasksTop')),'normal task entry');$('#workspace40MoreToggle').click();
 await call('ui340Resize',{preset:'narrow'});await until(()=>innerWidth<=825,'narrow logical viewport');
 assert(!vis($('#studioInspector'))&&vis($('#workspace40MoreToggle'))&&vis($('#workspace40ToolsToggle')),'narrow scope/tasks disclosures remain reachable');
 assert(vis($('#back')),'narrow navigation drawer trigger');$('#back').click();
 assert(document.body.classList.contains('drawer')&&vis($('#left')),'narrow drawer opens');
 $('#studioDrawerClose').click();assert(!document.body.classList.contains('drawer'),'drawer closes');
 checkTools('narrow');fit('narrow');
 await noticeSafe('narrow');await shot('narrow');
 // Every modal footer action must be wholly visible and actually hit-testable,
 // including at a short/narrow viewport. Display:none and mere bounding width
 // are insufficient when the dialog scrolls or clips its confirmation row.
 function fullyVisible(el,container,label){
  assert(vis(el),label+' missing/hidden');
  const r=el.getBoundingClientRect(),d=container.getBoundingClientRect();
  assert(r.left>=Math.max(0,d.left)-1&&r.top>=Math.max(0,d.top)-1&&r.right<=Math.min(innerWidth,d.right)+1&&r.bottom<=Math.min(innerHeight,d.bottom)+1,label+' clipped outside viewport/dialog');
  const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
  assert(hit&&(hit===el||el.contains(hit)),label+' centre obstructed')
 }
 function scopeFooter(label){
  const dialog=$('#popup');assert(dialog.open,label+' scope open');
  for(const id of ['dismiss','projectScopeCenter','projectScopeClear','projectScopeKeep'])fullyVisible($('#'+id),dialog,label+' '+id);
  const rect=dialog.getBoundingClientRect();
  assert(rect.width<=innerWidth+1&&rect.height<=innerHeight+1,label+' dialog fits')
 }
 const narrowBefore=await counts();
 const openScope=()=>{openPlus();assert(vis($('#studioProjectScope')),'scope actual control visible');$('#studioProjectScope').click();assert($('#popup').open&&$$('[data-project-ref]').length===2,'scope opens actual two-item picker')};
 openScope();scopeFooter('narrow');
 $$('[data-project-ref]')[0].checked=true;await shot('narrow-approval');
 $('#projectScopeKeep').click();assert(!$('#popup').open&&project32Active(g)?.refs.length===1,'narrow visible save actually selects scoped reference');
 openScope();scopeFooter('narrow clear');$('#projectScopeClear').click();assert(!$('#popup').open&&!project32Active(g),'narrow visible clear actually clears');
 openScope();scopeFooter('narrow project center');$('#projectScopeCenter').click();assert($('#popup').open&&$('#popup').textContent.includes('项目空间'),'narrow visible project center opened');closePop();
 await call('ui340Resize',{preset:'short'});await sleep(100);
 assert(innerWidth<=825&&innerHeight<=500,'short logical viewport');
 assert(vis($('#workspace40ToolsToggle')),'short scope disclosure visible');openScope();scopeFooter('short');
 $$('[data-project-ref]')[0].checked=true;await shot('short-approval');
 $('#dismiss').click();assert(!$('#popup').open&&!project32Active(g),'short visible Cancel leaves scope unsaved');
 openScope();scopeFooter('short save');$$('[data-project-ref]')[0].checked=true;$('#projectScopeKeep').click();
 assert(!$('#popup').open&&project32Active(g)?.refs.length===1,'short visible Save actually selects');
 openScope();scopeFooter('short clear');$('#projectScopeClear').click();
 assert(!project32Active(g)&&await counts()===narrowBefore,'narrow/short scope actions make zero fixture sends');
 // Other destinations stay native. Actual settings row labels and select
 // controls must not overlap, clip or fragment into one-character columns.
 function settingsRowLayout(id,wide){
  const input=$('#'+id),row=input?.parentElement,label=row?.querySelector('.fill');
  assert(vis(input)&&vis(label),id+' settings row visible');
  const a=label.getBoundingClientRect(),b=input.getBoundingClientRect(),r=row.getBoundingClientRect();
  const intersection=Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
  assert(!intersection&&a.left>=r.left-1&&b.left>=r.left-1&&a.right<=r.right+1&&b.right<=r.right+1,id+' label/select overlap or overflow');
  const textRange=document.createRange();textRange.selectNodeContents(label);
  const textRows=new Set([...textRange.getClientRects()].map(x=>Math.round(x.top)));
  assert(textRows.size<=(wide?1:2)&&a.width>=50&&label.scrollWidth<=label.clientWidth+2,id+' label fragmented/clipped');
 };
 await call('ui340Resize',{preset:'wide'});await sleep(100);
 navigate('accounts');assert($('#scopeFilter')&&$('#resource33')&&$('[data-delaccount]'),'actual account controls retained');await shot('accounts');
 navigate('settings');settings();assert($('#createBackup')&&$('#enterMode'),'actual settings controls retained');
 assert(!$('[data-v4-settings-pane="chat"]').hidden&&$('[data-v4-settings-pane="advanced"]').hidden,'advanced settings intentionally collapsed on entry');
 assert($('#enterMode').getBoundingClientRect().height>0&&$('#pageCap').getBoundingClientRect().height===0,'ordinary controls exposed; advanced inputs not focusable/visible on entry');
 $('[data-v4-settings="storage"]').click();assert($('#createBackup').getBoundingClientRect().height>0&&$('#snapshots')&&$('[data-v4-settings-pane="chat"]').hidden,'backup category exposes original controls without changing preferences');
 $('[data-v4-settings="advanced"]').click();assert(!$('[data-v4-settings-pane="advanced"]').hidden,'advanced controls deliberately revealed');
 settingsRowLayout('pageCap',true);settingsRowLayout('parallel',true);await shot('settings');
 const prevCap=Number(db.prefs.pageCap)||0,chosen=prevCap===8?5:8;
 $('#pageCap').value=String(chosen);$('#pageCap').dispatchEvent(new Event('change',{bubbles:true}));
 await until(()=>db.prefs.pageCap===chosen,'real settings change handler');
 await write();assert(JSON.parse(await call('load')).prefs.pageCap===chosen,'synthetic settings select persisted');
 $('#pageCap').value=String(prevCap);$('#pageCap').dispatchEvent(new Event('change',{bubbles:true}));await until(()=>db.prefs.pageCap===prevCap,'restore synthetic setting');
 await call('ui340Resize',{preset:'narrow'});await sleep(100);
 settingsRowLayout('pageCap',false);settingsRowLayout('parallel',false);
 $('#pageCap').scrollIntoView({block:'center'});await sleep(80);
 fullyVisible($('#pageCap'),$('.cnt'),'narrow actual settings select reachable');await shot('narrow-settings');
 const beforeGroupCount=db.chats.length;groupEditor();
 assert(($('#roster').compareDocumentPosition($('#gname'))&Node.DOCUMENT_POSITION_FOLLOWING)!==0&&getComputedStyle($('#gopts')).display==='none','member picker precedes optional name; advanced collapsed by default');
 const invites=$$('[data-invite]');invites[0].click();invites[1].click();
 assert($('#gcount').textContent.includes('2')&&$$('[data-detail]:not([hidden])').length===2,'selected members retain role controls');
 $('#v4GroupAdvanced').click();
 assert($('#v4GroupAdvanced').getAttribute('aria-expanded')==='true'&&getComputedStyle($('#gopts')).display!=='none'&&[...$('#kind').options].map(x=>x.value).sort().join()===Object.keys(kinds).sort().join()&&$('#host')&&$('#shared')&&$('#autoSummary'),'all 11 modes plus host, shared material and summary controls retained');
 $('#kind').value='round';$('#kind').dispatchEvent(new Event('change',{bubbles:true}));$('#rounds').value='3';$('#rounds').dispatchEvent(new Event('change',{bubbles:true}));
 $('#v4GroupAdvanced').click();$('#v4GroupAdvanced').click();assert($('#kind').value==='round'&&$('#rounds').value==='3','advanced collapse preserves configured mode and rounds');
 closePop();assert(db.chats.length===beforeGroupCount,'cancelled group editor did not create a conversation');
 await call('ui340Resize',{preset:'wide'});await sleep(100);
 const previousDark=db.prefs.dark;
 db.prefs.dark=true;appearance();enter(g);
 await shot('light-pref');
 const lightState={pref:db.prefs.dark,night:document.body.classList.contains('night'),main:getComputedStyle($('main')).backgroundImage,composer:getComputedStyle($('.writebox')).backgroundImage};
 assert(db.prefs.dark===true&&!document.body.classList.contains('night')&&!document.documentElement.classList.contains('night')&&ui340LightSurface($('main'))&&ui340LightSurface($('.writebox')),'old dark preference still renders actual light surfaces '+JSON.stringify(lightState));
 await write();const oldPreference=JSON.parse(await call('load'));assert(oldPreference.prefs.dark===true,'old dark preference remains persisted without migration');
 db.prefs.dark=previousDark;appearance();await write();
 assert(dispatch31Stats().active===0&&dispatch31Stats().queued===0,'no residual dispatch');
 endTest('PASS ui340 local WebView2: actual studio composition, original Muse/SVG, real fixture scope approval Cancel0/one recipient, running/settled task, IME/Enter/Ctrl+Enter/Shift+Enter, draft isolation and bounded growth, actual task/member/template/artifact/setting/account entries, wide/normal/narrow/short settings and scope footer hit-tested real actions, nonoverlapping controls, light-only screenshots and old dark preference preserved; synthetic keyboard/fixture only');
}
