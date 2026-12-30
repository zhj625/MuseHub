// 3.4.7 direct exact local mock WebView subscription action. No real account/network.
async function quota347UiChecks(){
 const init=await call('init');assert(mode==='--quota347'&&init.version==='4.0.2','3.4.8 direct isolated mode');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b,c]=db.accounts,aid=a.id,bid=b.id,cid=c.id;a.name=b.name='同名隔离账号';
 const native=call,seen=[];
 const shot=async screen=>{await sleep(100);await native('quota347Capture',{screen})};
 const open=async x=>{await openMember(direct(x.id),x.id);await native('testTab',{id:x.id,path:'1'});const p=await native('prepare',{id:x.id,profile:x.id});assert(p.area==='editor','actual synthetic editor ready');await native('testFixtureBind',{id:x.id,automatic:'1'})};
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
  // Exact real local WebView race after native reservation. The changed
  // resource set must reject the old lease before any subscription POST.
  await fixture(c,'reset-case');await fixture(c,'resource-shift');
  const shifted=await read(c),shiftReceipt=(await native('quota343HealthFixture')).attempts.at(-1),unused=await fixture(c,'permit-inspect');
  assert(shifted.status==='cancelled'&&shifted.reason==='resource-changed'&&shifted.attempted===false&&!('value'in shifted),'real late resource-set change cancels before POST');
  assert((await fixture(c,'inspect')).posts===0&&shiftReceipt.reason==='resource-changed'&&!shiftReceipt.requestAttempted&&!shiftReceipt.validated&&!shiftReceipt.cacheCommitted,'late resource change no actual request or write');
  assert(!unused.seen&&unused.cooldown,'only proven unused native permission restored, ordinary cooldown retained');
  const stillCooling=await read(c);assert(stillCooling.status==='throttled'&&(await fixture(c,'inspect')).posts===0,'no blind immediate retry or cooldown bypass');
  const marker=await fixture(c,'marker-guard');assert(marker.otherPreserved&&marker.ownReleased,'exact own unused marker may be released, nonmatching marker preserved');
  // Clear only the synthetic local time gate, not the actual once-per-account
  // budget, then a separate explicit test bind must still be available.
  await fixture(c,'clear-rate-test');await fixture(c,'normal');
  const stableAgain=await read(c);assert(stableAgain.status==='ok'&&stableAgain.attempted===true&&(await fixture(c,'inspect')).posts===1&&(await fixture(c,'permit-inspect')).seen,'new explicit stable lookup after cooldown consumes exactly one retained permission');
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

 // 3.4.11 explicit buttons on actual WebView shell reuse the same native quota fixture.
 const requests=[],otherOps=[];let outstanding=0,maxOutstanding=0;
 const until=async(pred,label,tries=200)=>{for(let i=0;i<tries;i++){if(await pred())return;await sleep(35)}throw Error('3411 timeout: '+label)};
 const reset=async(x,scene)=>{await fixture(x,'reset-case');quota342RefreshLast.delete(x.id);await fixture(x,scene)};
 const openDetail=()=>{if($('#studioInspector')?.hidden)$('#workspace40DetailsToggle').click()};
 const openMore=()=>{if($('#workspace40HeaderMenu')?.hidden)$('#workspace40MoreToggle').click()};
 const side=()=>{openDetail();return $('#studioQuotaQuerySide')},sideStatus=()=>$('#studioQuotaQueryStatusSide');
 const settle=()=>until(()=>!quota342QueueRunning&&!quota342Pending,'query queue settles');
 call=async(op,args={})=>{
  if(op==='quota342Refresh'){
   requests.push({id:args.id,slot:args.slot});outstanding++;maxOutstanding=Math.max(maxOutstanding,outstanding);
   try{return await native(op,args)}finally{outstanding--}
  }
  if(['open','providerChat','page','bind','autoBind','send','login'].includes(op))otherOps.push(op);
  return native(op,args);
 };
 try{
  await native('ui340Resize',{preset:'wide'});await native('hide');
  await reset(a,'normal-other');await reset(b,'normal');await reset(c,'normal');
  assert(linked.has(aid)&&linked.has(bid)&&linked.has(cid),'existing three exact synthetic authorized bindings');
  const dm=direct(aid);dm.draft='保留的合成草稿';enter(dm);await sleep(80);
  assert(side()&&!side().disabled&&side().textContent.includes('查询额度'),'private side button available');
  const baselineDraft=$('#draft').value,baseRequests=requests.length;
  side().click();side().click();
  await settle();
  assert(requests.length===baseRequests+1&&requests[baseRequests].id===aid&&requests[baseRequests].slot===aid,'private actual click/duplicate queries only one exact bound account');
  assert((await fixture(a,'inspect')).posts===1&&(await fixture(b,'inspect')).posts===0&&(await fixture(c,'inspect')).posts===0,'private one actual same-profile local POST only');
  assert(a.quota347?.value===11&&$('#draft').value===baselineDraft&&current()===dm,'private success updates current account and preserves draft/conversation');
  assert(sideStatus()?.textContent.trim().length>0,'private explicit completion feedback');
  await shot('query-private');
  const ext={...makeAccount(db.accounts.length),name:'合成外部接口',provider:true},unbound=makeAccount(db.accounts.length);
  unbound.name='合成未接入账号';db.accounts.push(ext,unbound);ensureDirect(db);
  const group=thread(true,[aid,bid,ext.id,unbound.id],'查询范围 · 合成群');group.draft='群草稿保留';db.chats.push(group);
  await reset(a,'slow');await reset(b,'normal-other');await reset(c,'normal');
  enter(group);await sleep(75);assert(side()&&!side().disabled,'eligible group query available');
  const groupBegin=requests.length;side().click();await waitPost();side().click();
  assert(quota342QueueRunning&&side().disabled,'group duplicate click disabled during sequential queue');
  await shot('query-group',40);
  await settle();
  assert(JSON.stringify(requests.slice(groupBegin).map(x=>[x.id,x.slot]))===JSON.stringify([[aid,aid],[bid,bid]])&&maxOutstanding===1,'actual group only member accounts, one request in flight, explicit existing bound slots');
  assert((await fixture(a,'inspect')).posts===1&&(await fixture(b,'inspect')).posts===1&&(await fixture(c,'inspect')).posts===0,'group local POST for two exact selected own profiles, outside untouched');
  assert(a.quota347.value===3&&b.quota347.value===11&&!unbound.quota347&&!ext.quota347&&$('#draft').value===group.draft,'group correct cache results, unbound/provider no fabricated quota, draft safe');
  assert(sideStatus()?.textContent.trim().length>0,'group explicit completion feedback');
  // Switching a current session while a request is pending cannot start the next group member or accept a late result.
  await reset(a,'slow');await reset(b,'normal');await reset(c,'normal');
  const beforeSwitch=JSON.stringify(a.quota347),switchStart=requests.length;side().click();await waitPost();enter(direct(cid));await settle();
  assert(requests.length===switchStart+1&&requests[switchStart].id===aid&&(await fixture(b,'inspect')).posts===0&&JSON.stringify(a.quota347)===beforeSwitch,'switch cancels group continuation and preserves prior cache');
  // Unbound / blocked local operations never reach the existing refresh RPC.
  const beforeUnbound=requests.length;enter(direct(unbound.id));side().click();await sleep(100);
  assert(requests.length===beforeUnbound&&!quota342QueueRunning&&!unbound.quota347,'unbound account cannot open or read new official view');
  enter(direct(aid));quota342Pending=true;side().click();await sleep(90);quota342Pending=false;
  assert(requests.length===beforeUnbound,'busy current operation blocks explicit chat query');
  // Explicit compact popup uses the same captured single scope and direct native path.
  await reset(b,'normal');enter(direct(bid));await native('ui340Resize',{preset:'narrow'});await sleep(160);
  openMore();$('#studioQuotaTop').click();await sleep(100);
  assert($('#popup').open&&$('#studioQuotaQueryModal')&&!$('#studioQuotaQueryModal').disabled,'narrow quota modal explicit query button');
  await shot('query-narrow');
  const narrowStart=requests.length;$('#studioQuotaQueryModal').click();await settle();
  assert(requests.length===narrowStart+1&&requests[narrowStart].id===bid&&requests[narrowStart].slot===bid&&(await fixture(b,'inspect')).posts===1&&b.quota347.value===3,'narrow same exact native read');
  assert(current()===direct(bid)&&!quota342QueueRunning&&(await fixture(c,'inspect')).posts===0&&otherOps.length===0,'no separate open/send/bind/provider or other account side effect: '+otherOps.join(','));
 }finally{quota342Pending=false;call=native}

 // 3.4.12 exact optional fields ride the same actual single local subscription response.
 const resetBreakdown=async(x,scene)=>{await fixture(x,'reset-case');quota342RefreshLast.delete(x.id);await fixture(x,scene)};
 const finishBreakdown=async()=>{for(let i=0;i<220;i++){if(!quota342QueueRunning&&!quota342Pending)return;await sleep(45)}throw Error('3.4.12 scoped query timeout')};
 const block=(scope,id,which)=>$(scope+' [data-studio-quota-account="'+id+'"] [data-quota3412-block="'+which+'"]');
 const queryOne=async(x,scene)=>{await resetBreakdown(x,scene);enter(direct(x.id));await sleep(60);openDetail();const btn=$('#studioQuotaQuerySide');assert(btn&&!btn.disabled,'actual existing scoped read button still available');btn.click();await finishBreakdown();assert((await fixture(x,'inspect')).posts===1,'one existing local subscription request only')};
 await native('ui340Resize',{preset:'wide'});await native('hide');
 await queryOne(a,'topup-exact');
 const qa=a.quota347;
 assert(qa?.source==='official-subscription'&&qa.kind==='usedPct'&&qa.value===3&&qa.resetAt===1800000000000,'exact weekly and reset epoch through native original response');
 assert(qa.planLabel==='免费版'&&qa.extraUsedPct===0&&qa.extraTokenText.includes('10 亿个词元')&&qa.extraNoExpiry===true,'exact optional plan, separate topup percent, explicit token label and never-expire semantics persisted');
 const w1=block('#studioQuotaSide',aid,'weekly'),x1=block('#studioQuotaSide',aid,'extra');
 assert(w1&&x1&&w1.textContent.includes('免费版')&&w1.textContent.includes('3%')&&w1.textContent.includes('97%')&&w1.querySelector('.quota349-progress')?.value===3,'official style weekly exact used and complementary remaining');
 assert(x1.textContent.includes('0%')&&x1.textContent.includes('10 亿个词元')&&x1.textContent.includes('从不过期')&&x1.querySelector('.quota3412-extra-meter')?.value===0,'independent extra amount from explicit official label and exact zero-used progress');
 assert(/重置/.test(w1.textContent)&&/\d/.test(w1.textContent),'exact weekly reset shown without affecting add-on');
 await shot('breakdown-private');
 // Old responses without extra fields keep valid weekly data and honestly show unknown extra.
 await queryOne(b,'topup-missing');
 assert(b.quota347?.source==='official-subscription'&&!Number.isFinite(b.quota347.extraUsedPct)&&!b.quota347.extraTokenText,'missing extra not inferred or copied from another account');
 const unknownExtra=block('#studioQuotaSide',bid,'extra');
 assert(unknownExtra&&!unknownExtra.querySelector('.quota3412-extra-meter')&&/未知|未提供|未取得|未确认/.test(unknownExtra.textContent),'missing extra renders explicit unknown with no bar');
 await queryOne(c,'topup-date-only');
 const qc=c.quota347;
 assert(qc?.source==='official-subscription'&&qc.resetAt==null&&qc.resetDateLabel?.includes('1月4日'),'date-only exact official label persisted without invented epoch');
 const dateWeek=block('#studioQuotaSide',cid,'weekly');
 assert(dateWeek&&dateWeek.textContent.includes('1月4日')&&!/小时后|分钟后|天后|剩余\s*\d+\s*(?:小时|分钟|天)/.test(dateWeek.textContent),'date-only displayed with no artificial sub-day countdown');
 // Confirm independent cache writes survive actual isolated storage.
 const persisted=JSON.parse(await native('load'));
 const diskA=persisted.accounts.find(x=>x.id===aid)?.quota347,diskB=persisted.accounts.find(x=>x.id===bid)?.quota347,diskC=persisted.accounts.find(x=>x.id===cid)?.quota347;
 assert(diskA?.extraUsedPct===0&&diskA.extraTokenText===qa.extraTokenText&&!Number.isFinite(diskB?.extraUsedPct)&&diskC?.resetDateLabel===qc.resetDateLabel,'native persisted optional fields remain per-account and backward compatible');
 const peekCounts=await Promise.all([a,b,c].map(x=>fixture(x,'inspect'))),g12=thread(true,[aid,bid,cid],'额度两区 · 合成群');db.chats.push(g12);enter(g12);await sleep(80);openDetail();
 assert(block('#studioQuotaSide',aid,'extra')?.textContent.includes('10 亿个词元')&&!block('#studioQuotaSide',bid,'extra')?.querySelector('.quota3412-extra-meter')&&block('#studioQuotaSide',cid,'weekly')?.textContent.includes('1月4日'),'group each account uses only its own independent weekly and extra cache');
 await shot('breakdown-group');
 enter(direct(cid));await native('ui340Resize',{preset:'narrow'});await sleep(160);openMore();$('#studioQuotaTop').click();await sleep(120);
 assert($('#popup').open&&$('#studioQuotaQueryModal')&&block('#studioQuotaModal',cid,'weekly')?.textContent.includes('1月4日')&&block('#studioQuotaModal',cid,'extra'),'narrow retains query and both independently labelled blocks');
 await shot('breakdown-narrow');closePop();
 const afterCounts=await Promise.all([a,b,c].map(x=>fixture(x,'inspect')));
 assert(JSON.stringify(peekCounts)===JSON.stringify(afterCounts),'repaints, group and narrow read existing cache only, no extra request');
 endTest('PASS quota347 actual isolated WebView direct normal subscription request, complete unique reference, one POST, strict quota only/raw agreement skipped, correct profiles committed, denied/429/unknown 0 writes, user switch/input cancellation, original draft and legacy visible source unchanged.');
}