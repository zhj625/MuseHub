// Actual isolated Windows acceptance for truthful quota history and bounded recovery.
// Native fixture controls operate only on synthetic profiles/local webpages.
async function official412Checks(){
 const native=call,trace=[],bad=[];const check=(v,m)=>{if(!v)throw Error('official412: '+m)};
 const wait=async(pred,label,limit=750)=>{for(let i=0;i<limit;i++){if(await pred())return;await sleep(80)}throw Error('official412 timeout '+label)};
 const info=await native('init');check(mode==='--official412'&&info.version==='4.1.4','exact isolated mode/version');
 const f=(id,scene)=>native('directQuotaFixture',{id,scene}),inspect=id=>f(id,'inspect'),page=id=>native('direct410Inspect',{id});
 const row=id=>$('[data-official-account="'+id+'"]'),quota=id=>row(id)?.querySelector('.official411-quota');
 const part=(id,name)=>quota(id)?.querySelector('[data-official-quota-part="'+name+'"]')?.textContent||'';
 const click=async(el,label)=>{check(el&&el.isConnected,label+' exists');el.scrollIntoView({block:'nearest'});await sleep(60);const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,at=document.elementFromPoint(x,y);check(r.width>0&&r.height>0&&(at===el||el.contains(at)),label+' hittable');for(const stage of ['mouseMoved','mousePressed','mouseReleased'])await native('ui341Pointer',{stage,x,y});await sleep(80)};
 const samePage=(q,b,label)=>check(q.viewExists&&q.distinctFromRelay&&q.profile===b.profile&&q.path===b.path&&q.draft===b.draft&&q.navigationCount===b.navigationCount,label+' direct website untouched');
 const auto=(id,renew=false)=>native('directQuotaRead',{id,...(renew?{renew:true}:{})});
 const commit=async(a,r)=>{
  check(r.status==='ok'&&r.account===a.id&&r.slot==='refresh'&&r.source==='official-subscription'&&r.attempted===true&&Number.isSafeInteger(r.ordinal),'exact native successful receipt to synthetic commit');
  const next={source:r.source,account:r.account,kind:r.kind,value:r.value,period:r.period,at:r.at,resetAt:r.resetAt??null,extraTokens:r.extraTokens??null,...quota3412Fields(r)};
  check(!!quota342RecordValue(a,next,'official-subscription')&&await quota342Save(a,next),'persist validated synthetic cache before receipt commit');
  check(await native('quota343Commit',{id:a.id,ordinal:r.ordinal,status:'committed'})===true,'exact native confirmed commit');
 };
 call=async(op,args={})=>{
  trace.push({op,id:args.id||'',renew:args.renew===true});
  if(/^(providerChat|page|open|bind|autoBind|login|checkReply|send|privateSessionPrepare|privateSessionCommit|prepare|quota342Read|quota342Refresh|quota343Auto)$/.test(op)){bad.push(op);throw Error('unexpected old or external RPC '+op)}
  return native(op,args)
 };
 try{
  await home();check(screen==='official','normal direct website startup');
  const [a,b,c]=db.accounts;check(a&&b&&c,'three synthetic accounts');
  await native('ui3416Resize',{preset:'review'});
  await wait(()=>quota342Record(a)?.value===3&&quota342Record(b)?.value===3&&quota342Record(c)?.value===3,'automatic three account values');
  await wait(()=>!official411Running&&official411Queue.size===0,'all initial automatic accounts fully settle');
  check(!linked.size&&!$('#draft')&&!$('#send')&&!$('#connect'),'quota never attaches or introduces the copied private composer');
  for(const x of [a,b,c]){const q=await inspect(x.id);check(q.totalPosts===1&&q.profileMatches&&q.distinctFromRelay&&!q.transientOpen&&q.maxConcurrent===1,'one exact synthetic POST, independent profile, disposed '+x.id)}
  await native('direct410Fixture',{id:a.id,path:'side',draft:'DIRECT_KEEP_412'});
  const directA=await page(a.id);check(directA.path==='/official410.html?side=1'&&directA.draft==='DIRECT_KEEP_412','first direct route and draft preserved baseline');
  const initialA=JSON.stringify(a.quota347);
  // A 16-minute-old verified snapshot keeps last-known numerical evidence.
  const staleOriginal=a.quota347;a.quota347={...staleOriginal,at:Date.now()-16*60000};official410List();
  check(/上次/.test(part(a.id,'weekly'))&&part(a.id,'weekly').includes('97%')&&/过期|待更新/.test(quota(a.id).textContent),'historical weekly kept explicitly stale, not silently refilled');
  check(part(b.id,'weekly').includes('97%')&&!part(b.id,'weekly').includes('上次'),'other fresh row independent');
  await native('ui3416Capture',{screen:'official412-stale'});a.quota347=staleOriginal;official410List();
  check(JSON.stringify(a.quota347)===initialA,'historical presentation never mutates original quota cache');
  // Renewal requires exact persisted success, is not a blanket second auto attempt.
  let n=await inspect(b.id);check(n.totalPosts===1&&!n.transientOpen,'one previous committed native receipt');
  let r=await auto(b.id,true);check(r.status!=='ok'&&r.attempted!==true&&(await inspect(b.id)).totalPosts===1,'early automatic renewal denied');
  await f(b.id,'advance-cycle-near');r=await auto(b.id,true);check(r.status!=='ok'&&r.attempted!==true&&(await inspect(b.id)).totalPosts===1,'native 29min renewal denied');
  await f(b.id,'advance-cycle');await f(b.id,'normal-other');
  // The user is focused in A, but B uses separate authorized transient browser and may safely renew.
  await f(a.id,'focus-direct');check((await inspect(a.id)).directFocus===true,'deterministic synthetic native direct A focus guard');
  r=await auto(b.id,true);check(r.status==='ok'&&r.value===11&&r.account===b.id,'other authorized profile renews while A focused');
  n=await inspect(b.id);check(n.totalPosts===2&&n.maxConcurrent===1&&!n.transientOpen,'exact one more synthetic request after confirmed due');
  samePage(await page(a.id),directA,'focused A during B renewal');check((await inspect(a.id)).directFocus===true,'B transient did not invalidate A focus guard');
  await commit(b,r);check(b.quota347.value===11&&JSON.stringify(a.quota347)===initialA,'only B cache updated with independent value');
  await f(a.id,'blur-direct');
  r=await auto(b.id,true);check(r.status!=='ok'&&r.attempted!==true&&(await inspect(b.id)).totalPosts===2,'committed B next cycle not immediately repeatable');
  // Resource set change with proven zero-POST: one later full recheck, stable success.
  await f(c.id,'reset');await f(c.id,'resource-shift');
  let h=await auto(c.id);check(h.status!=='ok'&&h.reason==='resource-changed'&&h.attempted===false&&h.retryAllowed===true&&(await inspect(c.id)).totalPosts===0,'first resource-change strictly zero POST authorizes one recheck');
  await f(c.id,'advance-preflight');await f(c.id,'normal-other');
  h=await auto(c.id);check(h.status==='ok'&&h.value===11&&(await inspect(c.id)).totalPosts===1,'one stable recheck can succeed after exact zero POST');
  // Until saved native commit, even aging cannot mint a renewal permit.
  await f(c.id,'advance-cycle');let noCommit=await auto(c.id,true);check(noCommit.status!=='ok'&&noCommit.attempted!==true&&(await inspect(c.id)).totalPosts===1,'uncommitted result cannot renew');
  await commit(c,h);check(c.quota347.value===11,'stable result persisted only to C');
  // Two unstable proofs spend at most the reserved stable recheck, not another loop.
  await f(c.id,'reset');await f(c.id,'resource-shift');
  h=await auto(c.id);check(h.reason==='resource-changed'&&h.attempted===false&&(await inspect(c.id)).totalPosts===0,'unstable proof one');
  await f(c.id,'advance-preflight');await f(c.id,'resource-shift');
  h=await auto(c.id);check(h.reason==='resource-changed'&&h.attempted===false&&h.retryAllowed!==true&&(await inspect(c.id)).totalPosts===0,'unstable proof second is terminal');
  await f(c.id,'advance-preflight');await f(c.id,'normal-other');
  h=await auto(c.id);check(h.status!=='ok'&&h.attempted!==true&&(await inspect(c.id)).totalPosts===0,'third automatic stable recheck not allowed');
  // Actual error/uncertain request and auth cannot acquire future renewal from a mere timer.
  const cases=[['denied',1],['rate',1],['malformed',1],['auth-form',0]];
  for(const [name,posts] of cases){
   await f(c.id,'reset');await f(c.id,name);h=await auto(c.id);let q=await inspect(c.id);
   check(h.status!=='ok'&&!('value'in h)&&q.totalPosts===posts&&!q.transientOpen,name+' rejected no fake cache');const previousProbes=q.probeCount;
   await f(c.id,'advance-cycle');await f(c.id,'advance-preflight');await f(c.id,'normal-other');
   let retry=await auto(c.id);let renewal=await auto(c.id,true);q=await inspect(c.id);
   check(retry.status!=='ok'&&renewal.status!=='ok'&&q.totalPosts===posts&&q.probeCount===previousProbes&&!q.transientOpen,name+' no repeat homepage probe or POST automatically after time advance');
  }
  // Group active still globally holds quota reads; ordinary direct focus alone did not.
  await f(c.id,'reset');await f(c.id,'normal');await native('busy',{value:'1'});
  try{h=await auto(c.id);check(h.status!=='ok'&&h.attempted!==true&&(await inspect(c.id)).totalPosts===0,'active group blocks before POST')}
  finally{await native('busy',{value:'0'})}
  samePage(await page(a.id),directA,'after all native quota operations');
  check(JSON.stringify(a.quota347)===initialA&&b.quota347.value===11&&c.quota347.value===11,'historical and refreshed account values independently retained');
  check(!linked.size&&!bad.length&&trace.filter(x=>x.op==='directQuotaRead').length>=3,'no attach/relay/send path');
  official410List();await native('ui3416Capture',{screen:'official412-renew'});
  endTest('PASS official412 Windows synthetic: stale last-known quota retained, independent confirmed >=30min renewal, other account while direct focused, bounded exact zero-POST resource recheck, terminal auth/429/failed/uncertain no replay, group busy guard, no direct draft/navigation or account mutation, no real requests');
 }finally{call=native}
}
