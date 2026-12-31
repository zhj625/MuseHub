// Independent acceptance: ordinary home path in synthetic-only Windows WebView2.
// All website data and screenshots below are synthetic; no real sign-in, chat, or request.
async function official410Checks(){
 const native=call,trace=[],bad=[];
 const check=(v,m)=>{if(!v)throw Error('official410: '+m)};
 const info=await native('init');check(mode==='--official410'&&info.version==='4.1.3','isolated exact version/mode');
 const wait=async(pred,label,limit=300)=>{for(let i=0;i<limit;i++){if(await pred())return;await sleep(80)}throw Error('official410 timeout: '+label)};
 const inspect=id=>native('direct410Inspect',{id});
 const geometry=async(id,label)=>{
  const q=await inspect(id),r=$('#official410Viewport').getBoundingClientRect(),d=q.deskBounds,b=q.bounds;
  check(q.visible&&d&&b&&d.w>0&&d.h>0,label+' native bounds available');
  const sx=d.w/innerWidth,sy=d.h/innerHeight;
  check(Math.abs(b.x-d.x-r.x*sx)<=2&&Math.abs(b.y-d.y-r.y*sy)<=2&&Math.abs(b.w-r.width*sx)<=2&&Math.abs(b.h-r.height*sy)<=2,label+' native view overlays exactly only viewport '+JSON.stringify({b,d,r:r.toJSON()}));
 };
 const visible=el=>!!el&&el.isConnected&&!el.closest('[hidden],[inert]')&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility!=='hidden';
 const click=async(el,label)=>{
  check(el&&el.isConnected,label+' exists');el.scrollIntoView({block:'nearest',inline:'nearest'});await sleep(60);
  const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,at=document.elementFromPoint(x,y);
  check(visible(el)&&!el.disabled&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(el===at||el.contains(at)),label+' actual shell hit target');
  for(const stage of ['mouseMoved','mousePressed','mouseReleased'])await native('ui341Pointer',{stage,x,y});
  await sleep(80)
 };
 const resize=async preset=>{await native('ui3416Resize',{preset});await sleep(250)};
 const screenshot=async(screen)=>{await native('ui3416Capture',{screen})};
 const nav=k=>$('[data-nav="'+k+'"]'),row=id=>$('[data-official-account="'+id+'"]');
 call=async(op,args={})=>{
   trace.push({op,id:args.id||''});
   if(/^(providerChat|page|open|bind|autoBind|login|checkReply|send|privateSessionPrepare|privateSessionCommit|prepare|quota\d+(Read|Refresh|Auto))$/.test(op)){
     bad.push(op);throw Error('Unapproved RPC '+op)
   }
   return native(op,args)
 };
 try{
   await home();check(screen==='official','ordinary home directly opens website workspace');
   const [a,b]=db.accounts;check(a&&b&&!a.provider&&!b.provider,'two synthetic Muse accounts');
   await resize('review');
   await wait(async()=>{const s=await inspect(a.id);return s.viewExists&&s.visible&&s.path==='/official410.html'&&s.navigationCount===1&&s.fixtureReady},'initial first website');
   check(official410Account===a.id&&visible($('#official410Viewport')),'direct viewport and current account');
   check(!visible($('#draft'))&&!visible($('#send'))&&!visible($('#connect')),'no duplicate private editor, send, attach');
   check(!linked.has(a.id)&&!linked.has(b.id),'direct startup is not relay binding');
   const pa=await inspect(a.id);check(pa.distinctFromRelay&&!pa.relayBound&&pa.relayCount===0,'first website never a relay controller');
   await native('direct410Fixture',{id:a.id,path:'side',draft:'OFFICIAL_SYNTH_A_410'});
   await wait(async()=>{const q=await inspect(a.id);return q.draft==='OFFICIAL_SYNTH_A_410'},'first direct view own draft');
   // Exact synthetic right pane: baseline relative/absolute/relative/relative flex chain.
   const pane=async()=>{const q=await inspect(a.id);return q.pane||{}};
   const paneAction=action=>native('direct410PaneFixture',{id:a.id,action});
   const near=(a,b)=>Math.abs(a-b)<=5;
   await wait(async()=>{const p=await pane();return near(p.outerW,360)&&!p.stylePresent},'review remains original width');
   await native('direct410PaneResize',{preset:'desktop'});
   await wait(async()=>{const p=await pane();return p.stylePresent&&near(p.outerW,480)&&near(p.innerW,p.outerW)&&p.centerW>=720&&p.centerRight<=p.outerX+3},'desktop unique 480px pane and non-overlap');
   const desktop=await pane();check(desktop.markerCount>=1&&desktop.scrollW<=desktop.viewport+2,'desktop no horizontal overflow');
   check((await inspect(a.id)).draft==='OFFICIAL_SYNTH_A_410','desktop widening preserves original draft');
   await paneAction('close');
   await wait(async()=>{const p=await pane();return p.outerW===0&&!p.stylePresent&&p.markerCount===0},'closed pane clears owned style');
   await paneAction('open');
   await wait(async()=>{const p=await pane();return p.stylePresent&&near(p.outerW,480)},'reopen exact pane');
   await paneAction('site-style');
   await wait(async()=>{const p=await pane();return !p.stylePresent&&near(p.outerW,342)&&p.outerInline},'website inline width wins');
   await paneAction('remount');
   await wait(async()=>{const p=await pane();return p.stylePresent&&near(p.outerW,480)},'remounted exact pane revalidated');
   // Ambiguous geometry is conservatively rejected; the baseline pane is
   // restored before constructing a second overlapping candidate.
   await paneAction('close');await wait(async()=>!(await pane()).stylePresent,'closed before ambiguity');
   await paneAction('open');await paneAction('ambiguous');
   await sleep(900);
   check(!(await pane()).stylePresent,'two overlapping matching panes must not be changed');
   await paneAction('reset');
   await resize('review');
   await wait(async()=>{const p=await pane();return near(p.outerW,360)&&!p.stylePresent&&p.markerCount===0},'responsive review restores original');
   check((await inspect(a.id)).draft==='OFFICIAL_SYNTH_A_410','all local geometry actions preserve original draft');
   // Same visible labels must not substitute one account for another.
   a.name=b.name='同名合成账号';
   const main=direct(a.id),peer=direct(b.id),child=newPrivateSession(a.id,'历史独立合成会话');
   db.chats.push(child);db.v=4;
   main.draft='LOCAL_A_DRAFT';peer.draft='LOCAL_B_DRAFT';child.draft='LOCAL_CHILD_DRAFT';
   message(main,'me','LOCAL_A_HISTORY');message(child,'me','LOCAL_CHILD_HISTORY');
   const group=thread(true,[a.id,b.id],'合成协作群');group.draft='GROUP_LOCAL_DRAFT';db.chats.push(group);
   // Existing v4.0.4 enter()->wake()->slot() lazily initializes every group
   // member. Initialize all before the immutable snapshot, like a saved group.
   const groupSlot=slot(group,a.id),peerSlot=slot(group,b.id);
   check(new Set([groupSlot,peerSlot,a.id,b.id,child.id,main.id,peer.id,group.id]).size===8,'group members use distinct independent slot identities');
   for(const c of [main,peer,child,group])c.hidden=false;
   const snapshot=()=>JSON.stringify([main,peer,child,group].map(c=>({id:c.id,msgs:c.msgs,draft:c.draft,ids:c.ids,slots:c.slots,epoch:c.epoch,roles:c.roles,attachment:c.attachment,quote:c.quote})));
   const before=snapshot();await write();
   const assertState=label=>{
    const baseline=JSON.parse(before),actual=JSON.parse(snapshot());
    const changed=baseline.flatMap((c,i)=>Object.keys(c).filter(key=>JSON.stringify(c[key])!==JSON.stringify(actual[i][key])).map(key=>i+':'+key));
    check(snapshot()===before,label+'; changed fields: '+changed.join(','));
   };
   // Switch by the actual account control, no native attach action.
   await click(row(b.id),'other account');await wait(async()=>{const q=await inspect(b.id);return q.visible&&q.path==='/official410.html'&&q.navigationCount===1&&q.fixtureReady},'second website');
   check(!(await inspect(a.id)).visible&&official410Account===b.id,'first hidden, exact selected account');
   const pb=await inspect(b.id);check(pb.viewExists&&pb.distinctFromRelay&&pb.draft==='','second has own blank draft');
   check(pa.profile==='Muse_'+a.id&&pb.profile==='Muse_'+b.id&&pa.profile!==pb.profile,'separate WebView profile identities');
   await native('direct410Fixture',{id:b.id,path:'home',draft:'OFFICIAL_SYNTH_B_410'});
   await click(row(a.id),'return to first same-label account');
   await wait(async()=>{const q=await inspect(a.id);return q.visible&&q.draft==='OFFICIAL_SYNTH_A_410'},'first draft survives switch');
   const afterA=await inspect(a.id);
   const afterB=await inspect(b.id);check(afterA.path==='/official410.html?side=1'&&afterB.path==='/official410.html'&&afterB.draft==='OFFICIAL_SYNTH_B_410'&&afterB.navigationCount===1,'first side and second home/draft remain independent');
   check(afterA.profile===pa.profile&&afterA.navigationCount===pa.navigationCount,'profile not silently replaced');
   await geometry(a.id,'review desktop width');
   // Explicit quota modal must remain above the webview and its cache untouched.
   a.quota347={source:'official-subscription',account:a.id,kind:'usedPct',value:37.5,period:'week',at:Date.now(),resetAt:Date.now()+604800000,extraUsedPct:0,extraTokenText:'剩余 10 亿个词元',extraNoExpiry:true};
   await click($('#official410Quota'),'private quota');
   await wait(()=>$('#popup').open,'quota dialog opened');
   await wait(async()=>!(await inspect(a.id)).visible,'website yields to quota dialog');
   check($('#popup').textContent.includes('37.5%')&&$('#popup').textContent.includes('62.5%')&&$('#popup').textContent.includes('剩余 10 亿个词元'),'exact local quota cache in dual presentation');
   closePop();await wait(async()=>{const q=await inspect(a.id);return q.visible&&q.draft==='OFFICIAL_SYNTH_A_410'},'website restored after quota');
   await native('direct410PaneResize',{preset:'desktop'});
   await wait(async()=>{const p=await pane();return p.stylePresent&&near(p.outerW,480)&&p.centerW>=720},'desktop capture widened pane');
   await screenshot('official410-wide');
   await native('direct410Capture',{id:a.id,name:'official410-wide'});
   await resize('review');
   // Group is the existing local collaboration composer, never the visible direct view.
   await click(nav('groups'),'group navigation');
   await wait(async()=>!(await inspect(a.id)).visible,'website hidden in groups');
   const groupRow=$('[data-thread="'+group.id+'"]');
   await click(groupRow,'existing group selection');
   check(current()===group&&visible($('#draft'))&&visible($('#mode'))&&visible($('#at'))&&$('#draft').value===group.draft,'original group composer, member and mode controls');
   // Explicit loopback relay is intentionally authorized in synthetic fixture only, not by private view.
   await native('open',{id:groupSlot,profile:a.id,name:'合成群中账号 A',group:'1',privateSession:'0'});
   await native('testTab',{id:groupSlot,path:'1'});
   await native('hide');
   const groupDirect=await inspect(a.id);
   check(groupDirect.distinctFromRelay&&!groupDirect.visible&&groupDirect.draft==='OFFICIAL_SYNTH_A_410'&&groupDirect.path===afterA.path&&groupDirect.relayCount===1&&!groupDirect.relayBound&&groupDirect.navigationCount===afterA.navigationCount,'same-account group relay cannot mutate direct composer or navigation');
   assertState('group entry leaves old chats and drafts intact');
   await screenshot('official410-group');
   // Legacy local history remains discoverable and usable, never automatically rebound.
   await click(nav('inbox'),'legacy local records');await click($('[data-thread="'+child.id+'"]'),'old independent local session');
   check(current()===child&&$('#draft').value==='LOCAL_CHILD_DRAFT'&&$('#timeline').textContent.includes('LOCAL_CHILD_HISTORY'),'legacy draft and history retained');
   assertState('no legacy data mutation');
   check(!linked.has(child.id)&&!linked.has(a.id),'no legacy binding mutation');
   check(!(await inspect(a.id)).visible,'legacy work area is not overlaid');
   await screenshot('official410-legacy');
   await click(nav('official'),'return to website');
   await wait(async()=>{const q=await inspect(a.id);return q.visible&&q.draft==='OFFICIAL_SYNTH_A_410'},'group/legacy return exact website');
   for(const size of ['390','320']){
     await resize(size);await wait(async()=>{const q=await inspect(a.id);return q.visible&&visible($('#official410Viewport'))},'narrow website '+size);
     const r=$('#official410Viewport').getBoundingClientRect();
     check(Math.abs(innerWidth-Number(size))<=4&&r.width>=innerWidth-16&&r.height>200&&document.documentElement.scrollWidth<=innerWidth+1,'actual narrow full website fits '+size);
     await geometry(a.id,size+' native fixture');
     await click($('#back'),'narrow account drawer');await wait(async()=>!(await inspect(a.id)).visible,'website yields to drawer');
     await click(row(b.id),'narrow account switch');await wait(async()=>{const q=await inspect(b.id);return q.visible&&q.draft==='OFFICIAL_SYNTH_B_410'},'second direct view restored narrow');
     await click($('#back'),'narrow account drawer again');await wait(async()=>!(await inspect(b.id)).visible,'second hides drawer');
     await click(row(a.id),'narrow return first');await wait(async()=>{const q=await inspect(a.id);return q.visible&&q.draft==='OFFICIAL_SYNTH_A_410'},'first restored narrow');
   }
   await screenshot('official410-narrow');await native('direct410Capture',{id:a.id,name:'official410-narrow'});
   const loaded=migrate(JSON.parse(await native('load')));
   for(const c of [main,peer,child,group]){
    const saved=loaded.chats.find(x=>x.id===c.id);
    check(saved&&saved.draft===c.draft&&JSON.stringify(saved.msgs)===JSON.stringify(c.msgs),'persisted legacy/group original '+c.id)
   }
   assertState('all old content unchanged');
   check(!bad.length,'zero unapproved relay, bind, send, login or real quota requests');
   check(trace.filter(x=>x.op==='directShow').length>=3&&trace.some(x=>x.op==='directHide'),'actual direct and hide RPC exercised');
   endTest('PASS official410 Windows synthetic: ordinary direct home, no duplicate private composer/attach; same-name profiles and separate route/drafts; direct view not relay; quota/modal, group, legacy, actual 390/320 click/drawer/layout; exact local persistence; zero real requests.')
 }finally{call=native}
}