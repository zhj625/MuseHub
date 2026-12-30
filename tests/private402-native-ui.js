// Synthetic native compare-and-hide proof; invoked only by the private3415 Windows suite.
async function private402NativeDockChecks(main,peer,a,b,native,assertOldNative){
 const until=async(pred,label,tries=120)=>{for(let i=0;i<tries;i++){if(await pred())return;await sleep(30)}throw Error('private402 native '+label)};
 const snapshot=()=>native('private402FixtureDock',{action:'snapshot'});
 const readiness=expectedDock=>native('privateSessionReadiness',{profile:a.id,expectedDock});
 const tentative=()=>newPrivateSession(a.id).id;
 const prepare=(id,expectedDock,dockVersion)=>native('privateSessionPrepare',{id,profile:a.id,name:'Synthetic compare-hide',expectedDock,dockVersion});
 const dockTo=async owner=>{
  await native('open',{id:owner.id,profile:owner.id,name:'Synthetic retained main',group:'0',privateSession:'0'});
  await native('private402FixtureDock',{action:'focus-shell'});
  await until(()=>docked===owner.id,'dock event');
  const f=await snapshot();
  assert(f.shown===owner.id&&f.paneVisible,'native exact visible pane');
  return f
 };
 const unchanged=async(f,label)=>{
  const now=await snapshot();
  assert(now.shown===f.shown&&now.version===f.version&&now.paneVisible===f.paneVisible&&now.views===f.views,label+' dock/controller unchanged');
  await assertOldNative(label)
 };
 const noProvisional=async id=>{
  const q=await native('private3415Inspect',{id});
  assert(!q.viewExists&&!q.bound&&(!q.sends||q.sends===0),'no provisional controller/binding/send')
 };
 const block=async(id,expectedDock,version,label)=>{
  const q=await prepare(id,expectedDock,version);
  assert(q?.status!=='ready'&&q?.phase==='before-create',label+' refused before possible create');
  await noProvisional(id);return q
 };
 assert(current()===main&&main.ids[0]===a.id&&peer.ids[0]===b.id,'local explicit target and other owner intact');
 const beforeChatCount=db.chats.length,original=await dockTo(b);
 const ready=await readiness(b.id);
 assert(ready.status==='ready'&&ready.dockVersion===original.version,'ready local version, no hide');
 await unchanged(original,'readiness has no effect');
 const wrong=await readiness(a.id);assert(wrong.status==='changed','wrong expected current dock rejected');
 await block(tentative(),a.id,ready.dockVersion,'wrong slot');await unchanged(original,'wrong slot no hide');
 await block(tentative(),b.id,'0','wrong version');await unchanged(original,'wrong version no hide');
 // Actual native work guard; synthetic pending binding counter is held across the await.
 const hold=native('private402FixtureDock',{action:'hold-binding'});
 try{
  await until(async()=>(await snapshot()).bindingOperations>0,'pending binding observed');
  assert((await readiness(b.id)).status==='busy','native pending binding busy');
  const rejected=await block(tentative(),b.id,ready.dockVersion,'pending binding');
  assert(rejected.status==='busy','pending binding returns busy before create');
  await unchanged(original,'pending binding no hide')
 }finally{await hold}
 // Native host busy flag is also part of work fencing; no stop/cancel of old work.
 await native('busy',{value:'1'});
 try{
  assert((await readiness(b.id)).status==='busy','native existing work busy');
  assert((await block(tentative(),b.id,ready.dockVersion,'active existing work')).status==='busy','existing task not interrupted');
  await unchanged(original,'existing native work no hide')
 }finally{await native('busy',{value:'0'})}
 // Another pane selection advances openVersion. Return to the same slot; its old version is still stale.
 await dockTo(a);
 const fresh=await dockTo(b);
 assert(fresh.version!==ready.dockVersion,'real pane reopen advances native version');
 await block(tentative(),b.id,ready.dockVersion,'stale same slot');await unchanged(fresh,'stale same slot no hide');
 const now=await readiness(b.id);
 assert(now.status==='ready'&&now.dockVersion===fresh.version,'fresh exact expected visible other-account pane');
 const id=tentative();
 await native('private3415Fixture',{scene:'normal'});
 const prepared=await prepare(id,b.id,now.dockVersion);
 if(prepared?.status!=='ready')throw Error('private402 positive compare-hide rejected '+JSON.stringify({status:prepared?.status,reason:prepared?.reason,phase:prepared?.phase}));
 try{
  await until(()=>docked==='','empty dock acknowledged by event');
  const hidden=await snapshot();
  assert(hidden.shown===''&&!hidden.paneVisible&&BigInt(hidden.version)===BigInt(now.dockVersion)+1n&&prepared.dockEmpty===true&&prepared.dockVersion===hidden.version,'exact one native ClosePane and explicit empty dock ack before create');
  const q=await native('private3415Inspect',{id});
  assert(q.viewExists&&!q.bound&&q.distinctFromMain&&q.owner===a.id&&q.clicks===1&&q.sends===0,'one synthetic new controller click, still uncommitted, no sends');
  await assertOldNative('positive hide preserves both original controller/token identities')
 }finally{await native('privateSessionCancel',{id,profile:a.id,lease:prepared.lease})}
 await until(async()=>!(await native('private3415Inspect',{id})).viewExists,'cancel provisional cleanup');
 assert(db.chats.length===beforeChatCount,'native-only fixture never persisted local conversation');
 const empty=await readiness('');
 assert(empty.status==='ready','empty native dock readiness restored');
 await block(tentative(),b.id,now.dockVersion,'old compare-hide replay');
 const final=await snapshot();
 assert(final.shown===''&&!final.paneVisible&&final.version===empty.dockVersion,'stale replay cannot hide again or advance version');
 await assertOldNative('native cancel/replay preserves original data and zero sends');
 return true
}
