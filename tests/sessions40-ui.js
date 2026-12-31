// Actual isolated Windows WebView2 with native pointer/keyboard, synthetic records only.
async function sessions400Checks(){
 const init=await call('init');assert(mode==='--sessions400'&&init.version==='4.1.3','isolated sessions400 mode/version');
 await home();db.prefs.autoOpen=false;db.prefs.autoLink=false;
 while(db.accounts.length<12)db.accounts.push(makeAccount(db.accounts.length));ensureDirect(db);
 const [a,b]=db.accounts;assert(a&&b&&db.accounts.length===12,'12 synthetic accounts');
 a.name=b.name='同名合成账号';a.group='合成研发 Alpha';b.group='合成运营 Beta';
 const main=privateMain(db,a.id),peer=privateMain(db,b.id);
 const child=newPrivateSession(a.id,'独立合成会话'),second=newPrivateSession(a.id,'独立合成二号');
 db.chats.push(child,second);db.v=4;
 const extraChildren=db.accounts.slice(1,6).map((x,i)=>{const c=newPrivateSession(x.id,'测试子会话 '+(i+1));c.when=100+i;return c});db.chats.push(...extraChildren);
 const group=thread(true,[a.id,b.id],'合成团队');db.chats.push(group);
 assert(db.chats.length===20,'12 accounts and 20 conversations (12 mains, 7 children, 1 group)');
 main.draft='SYNTH_MAIN_DRAFT_400';peer.draft='SYNTH_PEER_DRAFT_400';child.draft='SYNTH_CHILD_DRAFT_400';
 child.quote='SYNTH_QUOTE';message(child,'me','唯一历史检索词 SESSION400',{status:'1 条回复'});
 message(main,'me','原主会话历史',{status:'1 条回复'});
 // Legacy enter(c) explicitly sets hidden=false even when an ordinary visible fixture omitted it.
 // Normalize the fixture BEFORE the exact raw-byte projection, so the assertion remains strict (including hidden).
 for(const c of db.chats){assert(!c.hidden,'all new fixture conversations visible');c.hidden=false}
 const snap=c=>({id:c.id,ids:c.ids,title:c.title,msgs:c.msgs,draft:c.draft,quote:c.quote,attachment:c.attachment,slots:c.slots,roles:c.roles,epoch:c.epoch,hidden:c.hidden,manual:c.manual});
 const checked=[...db.chats],fixed=checked.map(c=>structuredClone(snap(c)));
 const assertIntact=label=>{for(let i=0;i<checked.length;i++){const actual=snap(checked[i]),expected=fixed[i];const changed=Object.keys(expected).filter(k=>JSON.stringify(expected[k])!==JSON.stringify(actual[k]));assert(!changed.length,label+' conversation '+i+' changed fields: '+changed.join(','));assert(JSON.stringify(actual)===JSON.stringify(expected),label+' exact original conversation projection '+i)}assert(privateSlot(main,a.id)===a.id&&privateSlot(child,a.id)===child.id&&privateSlot(peer,b.id)===b.id,label+' all slot identities intact')};
 const native=call,unexpected=[];
 const until=async(pred,label,tries=100)=>{for(let i=0;i<tries;i++){if(pred())return;await sleep(40)}throw Error('sessions400 timeout: '+label)};
 const row=c=>$('[data-thread="'+c.id+'"]');
 const menu=c=>$('[data-v4-session-menu="'+c.id+'"]');
 const fold=x=>$('[data-v4-session-fold="account:'+x.id+'"]');
 const scope=x=>$('[data-v4-session-scope="'+x+'"]');
 const resize=async preset=>{await native('ui3416Resize',{preset});await sleep(250)};
 const capture=async screen=>{await sleep(100);await native('ui3416Capture',{screen})};
 const click=async(el,label)=>{
  assert(el&&el.isConnected,label+' present');el.scrollIntoView({block:'nearest',inline:'nearest'});await sleep(90);
  const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,at=document.elementFromPoint(x,y);
  assert(r.width>0&&r.height>0&&!el.disabled&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(at===el||el.contains(at)),label+' actual hittable control');
  await native('ui341Pointer',{stage:'mouseMoved',x,y});await native('ui341Pointer',{stage:'mousePressed',x,y});await native('ui341Pointer',{stage:'mouseReleased',x,y});await sleep(70)
 };
 const key=async k=>{await native('ui3416Key',{key:k,stage:'keyDown'});await native('ui3416Key',{key:k,stage:'keyUp'});await sleep(50)};
 const query=async text=>{const q=$('#query');await click(q,'search field');q.value=text;q.dispatchEvent(new Event('input',{bubbles:true}));await sleep(70)};
 try{
  call=async(op,args={})=>{
   if(/^(open|prepare|autoBind|bind|privateSessionPrepare|privateSessionCommit|quota342Refresh|quota343Auto|quota342Read|page|send|providerChat|login)$/.test(op)){unexpected.push(op);throw Error('external operation forbidden in sessions400: '+op)}
   return native(op,args)
  };
  await resize('review');enter(main);await sleep(150);
  assert(fold(a)&&fold(b)&&fold(a)!==fold(b),'same-name rows use distinct account identities');
  assert(row(main)&&row(child)&&row(second)&&row(peer)&&row(group),'main, separate child, peer and group rows');
  assert(Math.abs(innerWidth-1366)<=4&&Math.abs(innerHeight-768)<=6,'actual 1366x768 density viewport');
  $('#list').scrollTop=0;await sleep(120);const rail=$('#list').getBoundingClientRect();const visible=$$('#list .v4-session-row>.item').filter(el=>{const r=el.getBoundingClientRect();return r.height>0&&r.top>=rail.top-1&&r.bottom<=rail.bottom+1}).length;
  assert(visible>5,'more than five complete conversation rows, actual density='+visible+' rail height='+Math.round(rail.height));
  await capture('sessions400-list');
  await click(fold(a),'collapse first account');
  assert(!row(main)&&!row(child)&&!row(second)&&row(peer)&&fold(a).getAttribute('aria-expanded')==='false','collapse scoped by account ID only');
  await query('唯一历史检索词');assert(row(child)&&!row(peer)&&!row(main),'search reveals matching collapsed child by message');
  await query('');assert(!row(child)&&row(peer),'clearing search restores the chosen fold state');
  await click(fold(a),'expand first account');assert(row(main)&&row(child)&&row(second),'expand has all children restored');
  await click(menu(child),'child local menu');await click($('#v4SessionRename'),'rename entry');
  $('#v4SessionName').value='产品研究计划';await click($('#v4SessionRenameSave'),'save local alias');
  await until(()=>v4SessionAlias(child)==='产品研究计划'&&!$('#popup').open,'rename saved');
  assert(row(child).textContent.includes('产品研究计划')&&child.title==='独立合成会话','alias shows, actual native title stable');
  await click(menu(child),'child menu');await click($('#v4SessionPin'),'pin child');
  await until(()=>child.pinned&&!$('#popup').open,'pin saved');
  assert(v4SessionGrouped(v4SessionVisibleRows(db.chats,'')).at(0).account.id===a.id,'pin promotes exact account group');
  await click(menu(child),'child menu for archive');await click($('#v4SessionArchive'),'archive child');
  await until(()=>v4SessionArchived(child)&&!$('#popup').open,'archive persisted locally');
  assert(v4SessionView==='archived'&&row(child)&&!row(main)&&!row(peer)&&!row(second),'explicit archived view and exact scoped child');
  const archivedDisk=migrate(JSON.parse(await native('load'))),archivedSaved=archivedDisk.chats.find(c=>c.id===child.id);
  assert(archivedSaved&&archivedSaved.pinned&&v4SessionArchived(archivedSaved,archivedDisk)&&v4SessionAlias(archivedSaved,archivedDisk)==='产品研究计划','archive and pin persisted through actual native load and migration');
  await capture('sessions400-archive');
  await click(scope('active'),'active view');assert(!row(child)&&row(main)&&row(peer)&&row(second),'archived child excluded; main peers retained');
  await click(scope('archived'),'archive view');await click(menu(child),'archived child menu');assert($('#v4SessionArchive').textContent.includes('恢复'),'visible restore command');
  await click($('#v4SessionArchive'),'restore child');await until(()=>!v4SessionArchived(child)&&!$('#popup').open,'restore saved');
  assert(v4SessionView==='active'&&row(child)&&row(main)&&row(peer),'restore to active view');
  await query('产品研究计划');assert(row(child)&&!row(peer)&&!row(main),'new alias searchable');await query('');
  const reloaded=migrate(JSON.parse(await native('load'))),saved=reloaded.chats.find(c=>c.id===child.id);
  assert(saved&&saved.title===child.title&&saved.draft===child.draft&&saved.pinned&&v4SessionAlias(saved,reloaded)==='产品研究计划'&&!v4SessionArchived(saved,reloaded),'actual native local save persisted metadata and original data');
  enter(child);await resize('390');
  if(!document.body.classList.contains('drawer'))await click($('#back'),'open narrow drawer');
  await until(()=>document.body.classList.contains('drawer'),'narrow drawer expanded');await sleep(150);
  assert($('#main').inert===true&&fold(a)&&row(child),'real narrow controls and background inert');
  await capture('sessions400-narrow');
  await click(menu(child),'narrow accessible menu');await until(()=>$('#popup').open,'modal open');
  await key('Escape');await until(()=>!$('#popup').open,'native Escape dismisses menu before drawer');assert(document.body.classList.contains('drawer'),'drawer remains open after menu escape');
  await key('Escape');await until(()=>!document.body.classList.contains('drawer'),'native Escape closes drawer');
  assert(current()===child&&$('#draft').value===child.draft,'narrow navigation carries original current draft');
  assertIntact('session organization');assert(!unexpected.length,'zero official requests or native binding operations');
  endTest('PASS sessions400 actual isolated WebView2: density '+visible+'/20 complete rows at 1366x768; same-name account grouping, native pointer collapse/expand, search hidden match, alias and pin, explicit reversible archive, native save/read, narrow menu Escape/draft and identities; zero external requests')
 }finally{call=native}
}
