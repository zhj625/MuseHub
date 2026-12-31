// Real isolated WinForms/WebView2 shell: synthetic accounts only. New private
// action is intercepted at the existing safe implementation boundary.
async function shell400Checks(){
 const assert4=(v,m)=>{if(!v)throw Error('shell400: '+m)};
 const init=await call('init');assert4(init.mode==='--shell400'&&init.version==='4.1.3','exact shell test mode/version');
 await home();db.prefs.autoOpen=false;
 while(db.accounts.length<3)db.accounts.push(makeAccount(db.accounts.length));ensureDirect(db);
 const fixture=db.accounts.slice(0,3),[a,b,p]=fixture;p.provider=true;
 const originalCall=call,originalCreate=startPrivateSession,trace=[],unexpected=[];
 const main=direct(a.id),peer=direct(b.id);
 main.draft='SYNTH_MAIN_DRAFT_SHELL400';peer.draft='SYNTH_OTHER_DRAFT_SHELL400';
 const state=()=>JSON.stringify(db.chats.map(c=>({id:c.id,msgs:c.msgs,draft:c.draft,ids:c.ids,slots:c.slots,group:c.group})));
 const old=state();
 const click=async(el,description)=>{
  assert4(el&&el.isConnected,description+' exists');el.scrollIntoView({block:'nearest',inline:'nearest'});await sleep(60);
  const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;assert4(r.width>0&&r.height>0&&(el===document.elementFromPoint(x,y)||el.contains(document.elementFromPoint(x,y))),description+' visible and hittable');
  await originalCall('ui341Pointer',{stage:'mouseMoved',x,y});await originalCall('ui341Pointer',{stage:'mousePressed',x,y});await originalCall('ui341Pointer',{stage:'mouseReleased',x,y});await sleep(60)
 };
 try{
  call=async(op,args={})=>{if(/^(open|prepare|autoBind|bind|privateSessionPrepare|privateSessionCommit|quota342Refresh|quota343Auto|quota342Read|page|send|providerChat|login)$/.test(op)){unexpected.push(op);throw Error('forbidden real-account operation '+op)}return originalCall(op,args)};
  startPrivateSession=async id=>{trace.push({id,origin:current()?.id,screen});return false};
  await originalCall('ui3416Resize',{preset:'review'});enter(main);
  assert4(!$('#nav [data-nav=people]')&&$('#nav [data-nav=accounts]'),'one unified account navigation');
  navigate('people');assert4(screen==='accounts','legacy Contacts routes remain functional');
  await click($('#add'),'new from account center');assert4($('#shell40NewPrivate')&&$('#shell40NewGroup')&&$('#shell40NewAccount'),'same three new choices');
  await originalCall('ui3416Capture',{screen:'shell400-new'});
  await click($('#shell40NewPrivate'),'new private choice');
  const select=$('#shell40PrivateAccount');assert4(select&&[...select.options].every(o=>o.value!==p.id),'provider not offered for web private session');
  select.value=b.id;await click($('#shell40CreatePrivate'),'create explicitly selected private');
  assert4(trace.length===1&&trace[0].id===b.id&&trace[0].origin===peer.id&&trace[0].screen==='inbox','calls dedicated independent session operation only after local navigation');
  assert4(state()===old,'main/other drafts and slot IDs intact');
  await click($('#add'),'new from inbox');await click($('#shell40NewGroup'),'new group');assert4($('#popup').open&&$('#popup h2').textContent.includes('群'),'existing group editor accessible');closePop();
  await click($('#add'),'new from inbox again');await click($('#shell40NewAccount'),'add account');assert4($('#popup').open&&$('#nickname'),'existing account editor accessible');closePop();
  const key=async k=>{await originalCall('ui3416Key',{key:k,stage:'keyDown'});await originalCall('ui3416Key',{key:k,stage:'keyUp'});await sleep(70)};
  await key('CtrlK');assert4(document.activeElement===$('#query'),'Ctrl+K focuses local search');
  await key('CtrlShiftN');assert4($('#shell40NewPrivate')&&$('#popup').open,'Ctrl+Shift+N opens same explicit new menu');closePop();
  $('#draft')?.focus();await key('CtrlShiftA');assert4(screen==='inbox','account shortcut never hijacks typing');
  $('#add')?.focus();await key('CtrlShiftA');assert4(screen==='accounts'&&document.activeElement===$('#query'),'Ctrl+Shift+A focuses account search from noneditor');
  enter(main);const details=$('#shell40Workspaces');assert4(details&&!details.open,'low frequency workspace tools collapsed');
  await click(details.querySelector('summary'),'show workspace options');assert4(details.open&&$('#project32Center')&&$('#artifact32Center')&&$('#archive'),'old workspace entry points retained');
  await originalCall('ui3416Capture',{screen:'shell400-workspaces'});
  await click($('#project32Center'),'actual visible project center');assert4($('#popup').open&&$('#popup').textContent.includes('项目空间'),'existing project action opens real modal from disclosure');closePop();
  await originalCall('ui3416Resize',{preset:'390'});studioDrawerOpen();await click($('#add'),'new from narrow drawer');assert4($('#popup').open&&$('#shell40NewAccount'),'same choices on narrow window');closePop();studioDrawerClose();
  assert4(!unexpected.length&&state()===old,'zero real requests and no original chat state changes');
  endTest('PASS shell400: unified account/new menu; explicit independent-only action; old group/account/workspace entry points; search/new/account shortcuts; narrow drawer; no real account network');
 }finally{call=originalCall;startPrivateSession=originalCreate}
}
