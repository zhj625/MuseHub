// 3.4.7 direct exact local mock WebView subscription action. No real account/network.
async function quota347UiChecks(){
 const init=await call('init');assert(mode==='--quota347'&&init.version==='3.4.10','3.4.8 direct isolated mode');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b,c]=db.accounts,aid=a.id,bid=b.id,cid=c.id;a.name=b.name='同名隔离账号';
 const native=call,seen=[];
 const shot=async screen=>{await sleep(100);await native('quota347Capture',{screen})};
 const open=async x=>{await openMember(direct(x.id),x.id);await native('testTab',{id:x.id,path:'1'});const p=await native('prepare',{id:x.id,profile:x.id});assert(p.area==='editor','actual synthetic editor ready');await native('autoBind',{id:x.id})};
 const fixture=(x,scene)=>native('quota347ObserveFixture',{id:x.id,scene});
 const read=x=>native('quota343Auto',{id:x.id,slot:x.id,trigger:'bind'});
 const waitPost=async()=>{for(let i=0;i<100;i++){const h=await native('quota343HealthFixture');if(h.attempts.some(x=>x.result==='pending'&&x.requestAttempted))return;await sleep(70)}throw Error('direct request not started');};
 call=async(op,args={})=>{if(op==='quota343Auto')seen.push(args.id);return native(op,args)};
 try{
  quota342Pending=true;for(const x of [a,b,c])await open(x);
  await native('batchFixture',{id:aid,scene:'draft'});await native('hide');navigate('accounts');
  const old=await native('quota342ExistingFixture',{id:aid});assert(old.bound&&old.draft,'actual synthetic draft/binding');
  await fixture(a,'budget151');await fixture(b,'budget200');await fixture(c,'missing');
  assert((await fixture(a,'inspect')).gets===151&&(await fixture(b,'inspect')).gets===200,'actual mapped fixture WebView static script loaded');
  quota342Pending=false;
  for(let i=0;i<500&&(quota343Queued.size||quota343Running||!a.quota343Attempt||!b.quota343Attempt);i++)await sleep(100);
  assert(seen.length===2&&!seen.includes(cid),'native synthetic cap two');
  assert(a.quota347?.source==='official-subscription'&&a.quota347.value===3&&b.quota347?.value===11,'real local WebView direct RSC projected correct accounts');
  assert((await fixture(a,'inspect')).posts===1&&(await fixture(b,'inspect')).posts===1,'one browser POST per exact direct read');
  const health=await native('quota343HealthFixture'),ok=health.attempts.filter(x=>x.validated&&x.cacheCommitted);
  assert(ok.length===2&&ok.every(x=>x.readPath==='direct-subscription'&&x.scanComplete&&x.uniqueReference&&x.requestAttempted&&x.directInvocation&&x.entryVerified&&x.responseClass==='rsc-success'),'native direct validation and matching local persistence');
  assert(ok.some(x=>x.assetEvidence.checked===151&&x.assetEvidence.eligibleCount===151)&&ok.some(x=>x.assetEvidence.checked===200&&x.assetEvidence.eligibleCount===200),'actual 151/200 complete, repeated identical reference deduplicated');
  assert(JSON.stringify(old)===JSON.stringify(await native('quota342ExistingFixture',{id:aid})),'direct local same-profile call leaves original draft/slot/step unchanged');
  // Separate old visible snapshot survives, so rollback retains its old source and value.
  a.quota342={source:'official-page',account:aid,kind:'usedPct',value:22,period:'week',at:a.quota347.at-1000,resetAt:null,extraTokens:null};await write();
  assert(quota342Record(a).source==='official-subscription'&&a.quota342.value===22,'new direct result separate from old visible source');await shot('observed');
  quota342Pending=true;
  // Unknown/ambiguous public assets never send a subscription request.
  const missing=await read(c);assert(missing.status!=='ok'&&!('value' in missing)&&(await fixture(c,'inspect')).posts===0,'missing public reference no POST');
  await fixture(c,'reset-case');await fixture(c,'ambiguous');const ambiguous=await read(c);assert(ambiguous.status!=='ok'&&!('value' in ambiguous)&&(await fixture(c,'inspect')).posts===0,'ambiguous reference no POST');
  for(const [scene,status] of [['denied','auth'],['rate','throttled'],['malformed','unrecognized']]){
   await fixture(c,'reset-case');await fixture(c,scene);const r=await read(c);
   assert(r.status===status&&!('value' in r)&&(await fixture(c,'inspect')).posts===1,'single rejected/unknown direct request no cache '+scene);
  }
  await fixture(c,'reset-case');await fixture(c,'budget257');const overflow=await read(c);assert(overflow.status!=='ok'&&!('value'in overflow)&&(await fixture(c,'inspect')).posts===0&&(await fixture(c,'inspect')).gets===257,'257 actual unique public resources stop before scan GET or subscription POST');
  const overflowHealth=(await native('quota343HealthFixture')).attempts.find(x=>x.assetEvidence?.eligibleCount===257);assert(overflowHealth?.assetEvidence?.truncated===true&&overflowHealth.assetEvidence.checked===0&&!overflowHealth.requestAttempted&&!overflowHealth.cacheCommitted,'anonymous exact overlimit and no request/cache');
  const wrong=await native('quota343Auto',{id:bid,slot:cid,trigger:'bind'});assert(wrong.reason==='owner-mismatch'&&!('value' in wrong),'same-name different exact slot denied');
  await shot('guard');
  await fixture(c,'reset-case');await fixture(c,'slow');const pending=read(c);await waitPost();await native('open',{id:aid,profile:aid,name:'different synthetic account'});const switched=await pending;
  assert(switched.status!=='ok'&&!('value' in switched)&&(await fixture(c,'inspect')).posts<=1,'actual host account switch cancels without new request');
  await native('hide');await sleep(1500);
  await fixture(c,'reset-case');await fixture(c,'slow');activeId=direct(aid).id;navigate('inbox');await sleep(80);const draft=$('#draft');assert(draft,'local composer');draft.value='fixture-before';draft.setSelectionRange(draft.value.length,draft.value.length);
  quota342Pending=false;const typed=quota342Refresh(c,{slot:cid,trigger:'bind'});await waitPost();await fixture(c,'shell-input');const canceled=await typed;
  assert(canceled.status==='cancelled'&&$('#draft').value==='fixture-beforeQ'&&(await fixture(c,'inspect')).posts<=1,'trusted local input cancels pending request with user text intact');
  quota342Pending=true;navigate('accounts');await shot('fallback');
  const disk=JSON.parse(await native('load'));assert(disk.accounts.find(x=>x.id===aid)?.quota347?.value===3&&disk.accounts.find(x=>x.id===aid)?.quota342?.value===22&&disk.accounts.find(x=>x.id===bid)?.quota347?.value===11&&!disk.accounts.find(x=>x.id===cid)?.quota347,'exact direct source values separate, old visible preserved, rejected peer not stored');
 }finally{quota342Pending=false;call=native}
 endTest('PASS quota347 actual isolated WebView direct normal subscription request, complete unique reference, one POST, strict quota only/raw agreement skipped, correct profiles committed, denied/429/unknown 0 writes, user switch/input cancellation, original draft and legacy visible source unchanged.');
}