// Actual isolated WebView2 UI scope and drawer regression. All accounts are synthetic;
// only actual DOM event handlers are exercised, with network/open dispatch intercepted.
async function ui3416Checks(){
 const init=await call('init');assert(mode==='--ui3416'&&init.version==='4.0.1','isolated new UI mode/version');
 await home();db.prefs.autoOpen=false;db.prefs.autoLink=true;
 while(db.accounts.length<7)db.accounts.push(makeAccount(db.accounts.length));ensureDirect(db);
 const [a,b,c,p,e,f,g]=db.accounts;
 const titles=['合成目标 Alpha','合成目标 Beta','合成旁支 Gamma','合成目标 Provider','合成旁支 Idle','合成目标 Dormant','合成旁支 Other'];
 db.accounts.forEach((x,i)=>{x.name=titles[i];x.group='合成分类';x.role='测试成员';x.note=''});p.provider=true;
 const mains=db.accounts.map(x=>direct(x.id));assert(mains.every(Boolean),'one canonical main per synthetic account');
 const main=mains[0],peer=mains[1];main.draft='SYNTH_MAIN_DRAFT_UI3416';peer.draft='SYNTH_OTHER_DRAFT_UI3416';
 message(main,'me','SYNTH_MAIN_HISTORY_UI3416',{status:'1 条回复'});message(main,a.id,'SYNTH_MAIN_REPLY_UI3416',{name:a.name});
 const child=newPrivateSession(a.id,'新对话 UI3416');child.draft='SYNTH_CHILD_DRAFT_UI3416';db.chats.push(child);db.v=4;
 message(child,'me','SYNTH_CHILD_HISTORY_UI3416',{status:'1 条回复'});
 const childSlot=slot(child,a.id);assert(childSlot===child.id&&slot(main,a.id)===a.id&&childSlot!==a.id,'independent child model slot');
 const snap=q=>JSON.stringify({id:q.id,msgs:q.msgs,draft:q.draft,ids:q.ids,slots:q.slots,quote:q.quote,attachment:q.attachment});
 const originalMain=snap(main),originalChild=snap(child),originalPeer=snap(peer);
 // Existing fixture main statuses only; no actual account WebView is opened by this suite.
 for(const [x,s] of [[a,'已接入'],[b,'待登录或验证'],[c,'已接入'],[g,'网页异常']]){
   slots.set(x.id,{chat:direct(x.id).id,account:x.id,status:s,used:Date.now()});
   if(s==='已接入')linked.add(x.id)
 }
 const native=call,origBatch=startBatch,origQuota=quota342Refresh;
 const batchTrace=[],quotaTrace=[],unexpected=[];
 const wait=async(pred,label,tries=180)=>{for(let i=0;i<tries;i++){if(await pred())return;await sleep(25)}throw Error('ui3416 timeout: '+label)};
 const vis=el=>{if(!el||!el.isConnected||el.closest('[hidden],[inert]'))return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&s.display!=='none'&&s.visibility!=='hidden'};
 const hit=el=>{if(!vis(el)||el.disabled)return false;const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  return x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(el===document.elementFromPoint(x,y)||el.contains(document.elementFromPoint(x,y)))};
 const click=async(el,label='control')=>{
   assert(el&&el.isConnected,label+' present');el.scrollIntoView({block:'nearest',inline:'nearest'});await sleep(70);
   assert(hit(el),label+' actual visible hittable control');const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   await native('ui341Pointer',{stage:'mouseMoved',x,y});await native('ui341Pointer',{stage:'mousePressed',x,y});await native('ui341Pointer',{stage:'mouseReleased',x,y});
   await sleep(50);
 };
 const key=async k=>{await native('ui3416Key',{key:k,stage:'keyDown'});await native('ui3416Key',{key:k,stage:'keyUp'});await sleep(40)};
 const resize=async preset=>{await native('ui3416Resize',{preset});await sleep(250)};
 const shot=async screen=>{await sleep(100);await native('ui3416Capture',{screen})};
 const same=(x,y)=>JSON.stringify([...new Set(x)].sort())===JSON.stringify([...new Set(y)].sort());
 const row=x=>$('[data-batch="'+x.id+'"]');
 const cards=()=>$$('[data-batch]').filter(x=>!x.closest('.record')?.hidden).map(x=>x.dataset.batch);
 const left=()=>$$('#list [data-thread]').filter(x=>!x.hidden&&!x.closest('[hidden]')).map(x=>byId(x.dataset.thread)?.ids[0]).filter(Boolean);
 const checked=()=>$$('[data-batch]:checked').map(x=>x.dataset.batch);
 const scope=async ids=>{await wait(()=>same(cards(),ids)&&same(left(),ids),'both panes same exact filtered IDs')};
 const search=async term=>{const q=$('#query');await click(q,'actual search input');q.value=term;q.dispatchEvent(new Event('input',{bubbles:true}));await sleep(100)};
 const state=async value=>{const el=$('#scopeFilter');assert(el,'actual state select exists');el.scrollIntoView({block:'nearest'});await sleep(65);assert(vis(el),'state select reachable');el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));await sleep(100)};
 const ensureOld=label=>assert(snap(main)===originalMain&&snap(child)===originalChild&&snap(peer)===originalPeer&&slot(main,a.id)===a.id&&slot(child,a.id)===childSlot,label+' originals/drafts/identities retained');
 const drawerOpen=()=>document.body.classList.contains('drawer');
 const closeBtn=()=>$('#studioDrawerClose');
 const focusInside=()=>{const x=document.activeElement;return !!(x&&vis(x)&&!x.disabled&&(x.closest('#left')||x.closest('#nav'))&&!x.closest('#main'))};
 const checkDrawer=()=>assert(drawerOpen()&&$('#main').inert===true&&closeBtn()&&vis(closeBtn())&&$('#back')?.getAttribute('aria-expanded')==='true','drawer accessible state and background inert');
 const checkClosed=()=>assert(!drawerOpen()&&!$('#main').inert&&(!closeBtn()||!vis(closeBtn()))&&($('#back')?.getAttribute('aria-expanded')==='false'||!$('#back')),'drawer closed/background released');
 try{
   call=async(op,args={})=>{if(/^(open|prepare|autoBind|bind|privateSessionPrepare|privateSessionCommit|quota342Refresh|quota343Auto|quota342Read|page|send|providerChat|login)$/.test(op)){unexpected.push(op);throw Error('network/connection forbidden in this UI fixture: '+op)}return native(op,args)};
   startBatch=async(targets,opts={})=>{batchTrace.push({ids:targets.map(x=>x.id),auto:!!opts.auto,name:opts.name});return {total:targets.length,done:0,skipped:0,failed:0}};
   quota342Refresh=async(account)=>{quotaTrace.push(account.id);return 'ok'};
   await resize('wide');navigate('accounts');
   const all=db.accounts.map(x=>x.id),eligible=all.filter(id=>id!==p.id);
   await scope(all);assert(row(p).disabled&&row(p).hidden,'provider visibly listed, checkbox ineligible');
   // A prior selected account will be hidden by the text search, not silently deselected.
   await click(row(c),'select prior visible other account');
   assert(checked().includes(c.id),'other account initially selected');
   await search('合成目标');await scope([a.id,b.id,p.id,f.id]);
   assert(row(c).checked&&row(c).closest('.record').hidden,'filtered-out selection is retained but protected');
   assert(!$('#pickAll').checked&&!$('#pickAll').indeterminate,'hidden-only selection is not a visible half-selection');
   assert($('#openPicks').disabled,'hidden-only selection cannot run visible batch');
   await shot('account-search');
   await click($('#pickAll'),'select current filtered results');
   assert($('#pickAll').checked&&!$('#pickAll').indeterminate,'all visible eligible results checked');
   assert(same(checked(),[a.id,b.id,c.id,f.id])&&!row(p).checked,'preserve hidden checked, exclude provider');
   const scopeLabel=$('#accountBatchScope');
   assert(scopeLabel&&scopeLabel.getAttribute('aria-live')==='polite'&&/隐藏|筛选/.test(scopeLabel.textContent)&&scopeLabel.textContent.includes('1'),'hidden selection scope explicitly announced');
   let t=batchTrace.length;await click($('#openPicks'),'open selected visible accounts');await wait(()=>batchTrace.length===t+1,'batch handler actual click captured');
   assert(same(batchTrace.at(-1).ids,[a.id,b.id,f.id])&&!batchTrace.at(-1).auto,'only 3 visible eligible account IDs; no primary auto attach');
   t=quotaTrace.length;await click($('#quota342Selected'),'query only visible selected accounts');await wait(()=>quotaTrace.length===t+3&&!quota342QueueRunning,'quota handler actual click captured');
   assert(same(quotaTrace.slice(t),[a.id,b.id,f.id]),'quota uses same visible explicit selection as batch');
   await state('ready');await scope([a.id]);
   assert(row(c).checked&&row(b).checked&&row(f).checked&&$('#pickAll').checked&&!$('#pickAll').indeterminate,'name+state intersection one of one checked; hidden remain');
   await shot('account-selection');
   t=batchTrace.length;await click($('#openPicks'),'single state/search intersection batch');await wait(()=>batchTrace.length===t+1,'intersection exact click captured');
   assert(same(batchTrace.at(-1).ids,[a.id]),'intersection only one visible matching account');
   await click($('#pickAll'),'deselect currently visible result only');
   assert(!row(a).checked&&row(b).checked&&row(c).checked&&row(f).checked&&!$('#pickAll').indeterminate&&$('#openPicks').disabled,'uncheck current visible only, hidden preserved');
   t=quotaTrace.length;if(!$('#quota342Selected').disabled)await click($('#quota342Selected'),'hidden-only quota button safely rejects');
   assert(quotaTrace.length===t,'hidden-only selections never invoke quota handlers');
   await search('');await scope([a.id,c.id]);
   assert(row(c).checked&&!row(a).checked&&$('#pickAll').indeterminate&&!$('#pickAll').checked,'return to two ready accounts correctly half-checked');
   await click($('#pickAll'),'select two current ready accounts');assert($('#pickAll').checked&&!$('#pickAll').indeterminate,'both current ready accounts selected');
   await state('all');await scope(all);
   await search('不存在的合成名称_UI3416');await scope([]);
   assert($('#pickAll').disabled&&$('#openPicks').disabled,'zero matching results safely disable scoped controls');
   t=batchTrace.length;await click($('#openEvery'),'explicit all accounts remains global');await wait(()=>batchTrace.length===t+1,'explicit all click captured');
   assert(same(batchTrace.at(-1).ids,eligible)&&!batchTrace.at(-1).auto,'global all still all six eligible, not filtered, no auto bind');
   assert(!unexpected.length,'all actual UI handlers made zero real page/protocol/request calls');
   // Narrow independent child drawer; native key/pointer on actual WebView.
   enter(child);assert(current()===child&&$('#draft').value===child.draft,'child local draft selected');
   await resize('320');assert(innerWidth>=300&&innerWidth<=340,'actual narrow 320-ish client');
   const opener=$('#back');assert(hit(opener),'actual header back visible before drawer');
   const keyboardProof={innerWidth,dpr:devicePixelRatio,docHasFocus:document.hasFocus(),beforeFocus:false,afterFocus:false,events:[]};
   const observe=e=>keyboardProof.events.push({type:e.type,key:e.key||'',target:e.target?.id||e.target?.tagName||'',trusted:e.isTrusted,defaultPrevented:e.defaultPrevented});
   for(const type of ['keydown','keyup','click'])document.addEventListener(type,observe);
   keyboardProof.beforeFocus=document.activeElement===opener;opener.focus();keyboardProof.afterFocus=document.activeElement===opener;
   assert(keyboardProof.afterFocus,'actual narrow opener accepts focus '+JSON.stringify(keyboardProof));
   try{
     await key('Enter');
     try{await wait(drawerOpen,'keyboard opens narrow drawer')}catch(e){
       keyboardProof.finalFocus=document.activeElement?.id||document.activeElement?.tagName||'';keyboardProof.expanded=opener.getAttribute('aria-expanded');keyboardProof.drawer=drawerOpen();keyboardProof.hasFocusAfter=document.hasFocus();
       throw Error(e.message+' '+JSON.stringify(keyboardProof));
     }
   }finally{for(const type of ['keydown','keyup','click'])document.removeEventListener(type,observe)}
   await sleep(200);
   checkDrawer();assert(document.activeElement===closeBtn()&&hit(closeBtn()),'opening focuses reachable internal close');
   await shot('drawer-child');
   // Tab and Shift+Tab must repeatedly wrap only actual visible controls, never
   // the main draft/header behind the drawer. Browser native key events.
   const forward=new Set(),reverse=new Set();
   for(let n=0;n<22;n++){await key('Tab');assert(focusInside(),'native Tab stayed inside visible drawer controls');forward.add(document.activeElement)}
   for(let n=0;n<22;n++){await key('ShiftTab');assert(focusInside(),'native Shift+Tab stayed inside visible drawer controls');reverse.add(document.activeElement)}
   assert(forward.size>2&&reverse.size>2,'both keyboard directions reached multiple actual controls');
   await key('Escape');await wait(()=>!drawerOpen(),'native Escape closes 320 drawer');checkClosed();assert(document.activeElement===$('#back'),'Escape focus restored to visible current opener');
   ensureOld('320 keyboard');await shot('drawer-closed');
   await resize('390');assert(innerWidth>=370&&innerWidth<=410,'actual narrow 390-ish client');
   await click($('#back'),'physical narrow open');await wait(drawerOpen,'390 drawer open');await sleep(200);checkDrawer();
   assert(document.activeElement===closeBtn()&&hit(closeBtn()),'390 internal close focus/hit');
   // Native Escape should dismiss the dialog first if opened from drawer.
   await click($('#add'),'open unified new menu from drawer');await wait(()=>$('#popup').open&&$('#shell40NewGroup'),'actual new menu open');await click($('#shell40NewGroup'),'open original local group editor');await wait(()=>$('#popup').open&&$('#gname'),'local group editor modal open');
   await key('Escape');await wait(()=>!$('#popup').open,'first Escape closes popup');checkDrawer();
   assert(focusInside(),'popup returns focus inside still-open drawer');
   await key('Escape');await wait(()=>!drawerOpen(),'second Escape closes drawer');checkClosed();
   // Closing through actual internal button and selecting another private row.
   await click($('#back'),'390 drawer reopen');await wait(drawerOpen,'reopen');await sleep(200);await click(closeBtn(),'internal close button');await wait(()=>!drawerOpen(),'internal close');checkClosed();assert(document.activeElement===$('#back'),'internal close restores opener');
   await click($('#back'),'open drawer for selecting main');await wait(drawerOpen,'drawer select main');await sleep(200);
   const mainRow=$('#left [data-thread="'+main.id+'"]');assert(mainRow?.dataset.privateSession==='main','main row carries main identity');
   await click(mainRow,'actual main row selection');await wait(()=>current()===main&&!drawerOpen(),'select main closes drawer');checkClosed();assert($('#draft').value===main.draft,'main draft recovered');ensureOld('select main');await shot('drawer-main');
   await click($('#back'),'open drawer selecting independent child');await wait(drawerOpen,'drawer select child');await sleep(200);
   const childRow=$('#left [data-thread="'+child.id+'"]');assert(childRow?.dataset.privateSession==='child','child row carries independent identity');
   await click(childRow,'actual child row selection');await wait(()=>current()===child&&!drawerOpen(),'select child closes drawer');assert($('#draft').value===child.draft,'child draft recovered');ensureOld('select child');
   // Resize while drawer is open; release inertness/focus to visible desktop control.
   await click($('#back'),'drawer before desktop resize');await wait(drawerOpen,'drawer before resize');await sleep(200);await resize('wide');
   assert(innerWidth>825,'actual desktop resize');checkClosed();assert(focusInside()&&document.activeElement!==closeBtn(),'desktop recovery focuses visible valid nav/list control');
   assert(current()===child&&$('#draft').value===child.draft,'resize preserves current child/draft');ensureOld('resize');await shot('drawer-resize');
   assert(!document.body.classList.contains('night')&&getComputedStyle($('#nav .logo')).backgroundImage.includes('data:image/webp;base64,'),'existing original Muse artwork and light-only UI');
   assert(!unexpected.length,'zero real account/site/page/message requests');
   endTest('PASS ui3416 local actual WebView2: account name/state scopes equal in both panes; visible-only batch and quota handlers, hidden selections retained/announced, provider excluded, correct checked/half/no-results, global all unchanged; native narrow 320/390 drawer close/focus, Tab/ShiftTab, modal Escape order, main/child independent state/drafts, desktop resize and original light/asset; zero real requests');
 }finally{call=native;startBatch=origBatch;quota342Refresh=origQuota}
}