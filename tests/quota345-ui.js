// --quota345 only: anonymous comparison of real fixture controllers and normal synthetic website UI.
async function quota345UiChecks(){
 const init=await call('init');assert(mode==='--quota345'&&init.version==='3.4.16','3.4.7 isolated reader mode');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b,c]=db.accounts,aid=a.id,bid=b.id,cid=c.id;
 a.name=b.name='同名隔离账号';
 const native=call,seen=[];const card=x=>$('#main [data-quota341-key="'+x.id+'"]');
 const shot=async screen=>{await sleep(100);await native('quota345Capture',{screen})};
 const open=async x=>{await openMember(direct(x.id),x.id);await native('testTab',{id:x.id,path:'1'});const p=await native('prepare',{id:x.id,profile:x.id});assert(p.area==='editor','fixture editor ready');await native('testFixtureBind',{id:x.id,automatic:'1'})};
 const override=scene=>native('quota345PerturbFixture',{id:cid,scene});
 call=async(op,args={})=>{
  if(op==='quota343Auto'){seen.push(args.id);return native(op,{...args,case:args.id===bid?'public-login':'direct-settings-expand'});}
  return native(op,args);
 };
 try{
  quota342Pending=true;for(const x of [a,b,c])await open(x);
  assert(linked.has(aid)&&linked.has(bid)&&linked.has(cid),'actual native fixture bindings');
  // Metadata comparisons use actual SDK values; simulate a mismatch to exercise each stop before any URL opens.
  for(const [scene,reason] of [['bound-environment','environment-mismatch'],['bound-path','profile-path-mismatch'],['bound-private','private-profile'],['bound-name','profile-mismatch'],['reader-environment','environment-mismatch'],['reader-path','profile-path-mismatch'],['reader-private','private-profile'],['reader-name','profile-mismatch']]){
   await override(scene);const r=await native('quota343Auto',{id:cid,slot:cid,trigger:'bind',case:'direct-settings-expand'});
   assert(r.status!=='ok'&&r.reason===reason&&r.attempted===false&&!('value' in r),'metadata mismatch rejected before website '+scene);
  }
  await override('clear');
  await native('batchFixture',{id:aid,scene:'draft'});await native('hide');navigate('accounts');
  const original=await native('quota342ExistingFixture',{id:aid});assert(original.bound&&original.draft,'original bound draft');
  await shot('diagnostic');quota342Pending=false;
  for(let i=0;i<250&&(quota343Queued.size||quota343Running||!a.quota343Attempt||!b.quota343Attempt);i++)await sleep(100);
  assert(seen.length===2&&!seen.includes(cid),'old synthetic startup cap two, no third automatic navigation');
  assert(a.quota342?.value===3&&a.quota343Attempt?.status==='ok'&&card(a).textContent.includes('97%'),'unique real evidence Settings expand normal path commits fixture only');
  assert(!b.quota342&&b.quota343Attempt?.status==='auth'&&b.quota343Attempt.attempted===true,'public username webauthn login landing stops explicitly, no fake quota');
  assert(JSON.stringify(original)===JSON.stringify(await native('quota342ExistingFixture',{id:aid})),'existing chat draft/slot/owner unchanged');
  const health=await native('quota343HealthFixture'),successful=health.attempts.find(x=>x.validated&&x.cacheCommitted),login=health.attempts.find(x=>x.result==='auth'&&x.attempted);
  assert(successful&&successful.boundOrigin==='fixture'&&successful.readerOrigin==='fixture'&&successful.boundIdentity.environmentMatch&&successful.boundIdentity.nonPrivate&&successful.readerIdentity.environmentMatch&&successful.readerIdentity.profileNameMatch&&successful.readerIdentity.profilePathMatch&&successful.readerIdentity.nonPrivate,'actual metadata/identity boolean match');
  assert(successful.readerLayout.settingsExpand===1&&successful.publicAssets&&!successful.publicAssets.found&&!successful.publicAssets.unique,'normal UI works without attempting a hidden action');
  assert(login&&login.readerLayout.login&&login.readerLayout.loginAutocomplete&&login.readerLayout.loginLabel&&login.readerLayout.loginHeading&&!login.validated&&!login.cacheCommitted,'public exact login detection booleans, no quota commit');
  assert(health.attempts.filter(x=>x.trigger==='startup'&&x.attempted).length===2,'native test cap2 retained despite preflight metadata rejects');
  await shot('official');manageAccount(b);await shot('login');
  for(const scene of ['global-main-nav','direct-settings-expand']){
    const r=await native('quota342RefreshFixture',{id:cid,case:scene});assert(r.status==='ok'&&r.value===3,'known normal control '+scene);
  }
  for(const scene of ['global-main-chat','unlabeled-menu','direct-settings-unsafe','direct-settings-nosemantics','direct-settings-shortcut-unsafe','direct-settings-shortcut-wrongname','public-login']){
    const r=await native('quota342RefreshFixture',{id:cid,case:scene});assert(r.status!=='ok'&&!('value' in r),'no unsafe or inferred click '+scene);
  }
  const disk=JSON.parse(await native('load'));assert(disk.accounts.find(x=>x.id===aid)?.quota342?.value===3&&!disk.accounts.find(x=>x.id===bid)?.quota342&&!disk.accounts.find(x=>x.id===cid)?.quota342,'only correct profile persisted');
 }finally{quota342Pending=false;call=native;await override('clear').catch(()=>{})}
 endTest('PASS quota345 public SSR login, actual same-profile environment/path/private matches plus simulated mismatch refusals, exact Settings expand/global-main nav normal paths, no hidden subscription action invocation, known anonymous resource/layout diagnostics, correct account commit and unchanged existing draft.');
}
