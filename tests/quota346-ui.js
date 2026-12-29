// --quota346 only; actual native synthetic bound webpages, no official navigation.
async function quota346UiChecks(){
 const init=await call('init');assert(mode==='--quota346'&&init.version==='3.4.15','3.4.7 bound lease isolated mode');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b,c]=db.accounts,aid=a.id,bid=b.id,cid=c.id;a.name=b.name='同名隔离账号';
 const native=call,seen=[];
 const card=x=>$('#main [data-quota341-key="'+x.id+'"]');
 const shot=async screen=>{await sleep(100);await native('quota346Capture',{screen})};
 const open=async x=>{await openMember(direct(x.id),x.id);await native('testTab',{id:x.id,path:'1'});const p=await native('prepare',{id:x.id,profile:x.id});assert(p.area==='editor','fixture editor prepared');await native('testFixtureBind',{id:x.id,automatic:'1'})};
 const configure=(x,scene)=>native('quota346BoundFixture',{id:x.id,scene});
 const perturb=(scene,x=c)=>native('quota346PerturbFixture',{scene,id:x.id});
 const read=(x,slot=x)=>native('quota343Auto',{id:x.id,slot:slot.id,trigger:'bind'});
 const rejected=async(reason)=>{const r=await read(c);assert(r.status!=='ok'&&r.reason===reason&&r.attempted===false&&!('value' in r),'native/DOM guard '+reason)};
 call=async(op,args={})=>{if(op==='quota343Auto')seen.push(args.id);return native(op,args)};
 try{
  quota342Pending=true;for(const x of [a,b,c])await open(x);
  assert([a,b,c].every(x=>linked.has(x.id)),'actual native bound fixture accounts');
  await native('batchFixture',{id:aid,scene:'draft'});await native('hide');navigate('accounts');
  await configure(a,'normal');await configure(b,'existing');await configure(c,'generation');
  const old=await native('quota342ExistingFixture',{id:aid});assert(old.bound&&old.draft,'original synthetic draft and binding');
  await rejected('generation-active');await configure(c,'foreign');await rejected('foreign-popup');
  await configure(c,'normal');await perturb('focus');await rejected('user-active');await perturb('busy');await rejected('busy');await perturb('clear');
  const wrong=await read(b,a);assert(wrong.reason==='owner-mismatch'&&wrong.attempted===false,'same name other profile not read');
  await shot('guard');
  quota342Pending=false;
  for(let i=0;i<240&&(quota343Queued.size||quota343Running||!a.quota343Attempt||!b.quota343Attempt);i++)await sleep(100);
  assert(seen.length===2&&!seen.includes(cid),'synthetic startup cap two');
  assert(a.quota342?.value===3&&a.quota343Attempt?.status==='ok'&&card(a).textContent.includes('97%'),'existing bound account automatically committed official fixture value');
  assert(b.quota342?.value===11&&card(b).textContent.includes('89%'),'existing user-opened Usage passively read');
  const own=await configure(a,'inspect'),user=await configure(b,'inspect');
  assert(!own.dialog&&!own.menu&&own.opened===1&&own.closed===1&&own.clicked===2,'owned exact menu and settings closed once, no extra clicks');
  assert(user.dialog&&user.opened===1&&user.closed===0&&user.clicked===0,'user-owned settings left in place, no click');
  assert(JSON.stringify(old)===JSON.stringify(await native('quota342ExistingFixture',{id:aid})),'original draft/tab/slot/owner unchanged');
  let health=await native('quota343HealthFixture');
  const commits=health.attempts.filter(x=>x.validated&&x.cacheCommitted);
  assert(commits.length===2&&commits.every(x=>x.readPath==='bound'&&x.sameView&&x.navigationCount===0)&&commits.some(x=>x.cleanup==='closed'&&!x.passive&&x.hiddenAtActive===true)&&commits.some(x=>x.cleanup==='existing-kept'&&x.passive),'anonymous native validation and correct cache commitment, no navigation');
  await shot('official');
  // Independent isolated cases on the unused third ID. Each signed-in fixture binding is genuine.
  quota342Pending=true;await configure(c,'normal');await native('open',{id:cid,profile:cid,name:'visible synthetic account'});
  const visibleBefore=await configure(c,'inspect'),deferred=await read(c),visibleAfter=await configure(c,'inspect');
  assert(visibleBefore.nativeVisible&&visibleBefore.nativeShown&&deferred.attempted===false&&!('value' in deferred)&&visibleAfter.clicked===0&&!visibleAfter.dialog,'visible exact original view defers automatic clicks without spending budget');
  await native('hide');
  await configure(c,'ambiguous');const bad=await read(c);assert(bad.status==='ambiguous-nav'&&!('value' in bad),'ambiguous setting menu item refused');assert(!(await configure(c,'inspect')).dialog,'ambiguous menu never opened Settings');
  await perturb('reset-case');await configure(c,'route-metadata');const route=await read(c);assert(route.status!=='ok'&&!('value' in route)&&!(await configure(c,'inspect')).dialog,'ordinary route metadata forbidden in bound popup');
  await perturb('reset-case');await native('batchFixture',{id:cid,scene:'draft'});await configure(c,'navigate-attempt');const beforeNav=await native('quota342ExistingFixture',{id:cid});
  const nav=await read(c),afterNav=await native('quota342ExistingFixture',{id:cid}),navHealth=await native('quota343HealthFixture');
  assert(nav.status!=='ok'&&nav.reason==='source-changed'&&!('value' in nav)&&beforeNav.bound&&beforeNav.draft&&JSON.stringify(beforeNav)===JSON.stringify(afterNav)&&(await configure(c,'inspect')).exists,'programmatic navigation blocked before binding/editor/draft changes');
  assert(navHealth.attempts.some(x=>x.navigationBlocked===true&&x.navigationDecision==='blocked'&&x.hiddenAtActive===true&&x.navigationCount>0&&!x.validated&&!x.cacheCommitted),'anonymous blocked navigation, no commit');
  await perturb('reset-case');await configure(c,'close-missing');const unavailable=await read(c);assert(unavailable.reason==='cleanup-unavailable'&&!('value' in unavailable),'unverified own-close does not commit');assert((await configure(c,'inspect')).dialog,'no guessed close action');
  await perturb('reset-case');await configure(c,'slow');
  const beforeSwitch=await native('quota342ExistingFixture',{id:cid}),switchRead=read(c);await sleep(450);
  await native('open',{id:aid,profile:aid,name:'other synthetic account'});const switched=await switchRead,afterSwitch=await native('quota342ExistingFixture',{id:cid});
  assert(switched.status!=='ok'&&switched.reason==='user-active'&&!('value' in switched)&&beforeSwitch.bound&&afterSwitch.bound&&afterSwitch.draft&&beforeSwitch.step===afterSwitch.step&&afterSwitch.selected===aid,'same host account switch abandons exact lease, old binding and draft remain');
  await native('hide');await sleep(1450);
  await perturb('reset-case');await configure(c,'slow');activeId=direct(aid).id;navigate('inbox');await sleep(80);
  const editor=$('#draft');assert(editor,'local composer exists');editor.value='fixture-before';editor.setSelectionRange(editor.value.length,editor.value.length);
  quota342Pending=false;const shellRead=quota342Refresh(c,{slot:cid,trigger:'bind'});await sleep(450);await perturb('shell-input');
  const shellStopped=await shellRead;assert(shellStopped.status==='cancelled'&&shellStopped.reason==='user-active'&&$('#draft').value==='fixture-beforeQ'&&(await native('quota342ExistingFixture',{id:cid})).draft,'trusted local beforeinput cancels automatic read without consuming draft or new cache');
  quota342Pending=true;navigate('accounts');await sleep(1450);
  await perturb('reset-case');await configure(c,'slow');
  const pending=read(c);await sleep(470);await perturb('focus');const stopped=await pending;assert(stopped.status!=='ok'&&!('value' in stopped),'focus/user intervention stops with no cache');await perturb('clear');await sleep(1450);
  await perturb('reset-case');await configure(c,'slow');const pending2=read(c);await sleep(450);await native('quota342Cancel');const canceled=await pending2;assert(canceled.status!=='ok'&&!('value' in canceled),'explicit cancel stops with no cache');
  await sleep(1450);await perturb('reset-case');await configure(c,'slow');const pending3=read(c);await sleep(450);await perturb('withdraw');const withdrawn=await pending3;assert(withdrawn.status!=='ok'&&!('value' in withdrawn),'revoked binding stops same-view reader and does not close new user UI');
  await shot('bound');
  const disk=JSON.parse(await native('load'));assert(disk.accounts.find(x=>x.id===aid)?.quota342?.value===3&&disk.accounts.find(x=>x.id===bid)?.quota342?.value===11&&!disk.accounts.find(x=>x.id===cid)?.quota342,'only validated selected profiles persisted');
 }finally{quota342Pending=false;call=native;await perturb('clear').catch(()=>{})}
 endTest('PASS quota346 native real-bound synthetic documents, safe exact local UI lease and own-close, passive existing modal, user/generation/other modal guards, cancel/withdraw, no navigation, unchanged draft, separate profile cache committed.');
}