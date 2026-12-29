// Only called by --quota342. All accounts and page readings come from the isolated fixture.
async function quota342UiChecks(){
 const init=await call('init');assert(mode==='--quota342'&&init.version==='3.4.12','quota342 isolated fixture version');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b]=db.accounts,aid=a.id,bid=b.id;
 const setup=async(account,which)=>{const id=account.id;await call('quota342Fixture',{id,profile:id,case:which});slots.set(id,{account:id,chat:direct(id).id,status:'fixture',used:Date.now()});opens.add(id);quota342Last.delete(id);assert(docked===id,'fixture is same visible account');};
 const read=(a)=>call('quota342Read',{id:a.id,profile:a.id});
 const shot=async screen=>{await sleep(150);await call('quota342Capture',{screen})};
 const hide=async()=>{await call('hide');await sleep(70);navigate('accounts')};
 const card=(a)=>$('#main [data-quota341-key="'+a.id+'"]');
 a.quota341={source:'manual',kind:'count',value:7,period:'week',at:Date.now()-120000,resetAt:null};
 await setup(a,'used');const first=await read(a);
 assert(first.status==='ok'&&first.account===aid&&first.slot===aid&&first.kind==='usedPct'&&first.value===26.25&&first.period==='week','actual WebView DOM reading');
 assert((await read(a)).status==='throttled','native read rate limiter');
 assert((await call('quota342Read',{id:aid,profile:bid})).status==='not-visible','mismatched account profile rejects');
 await setup(a,'used');await quota342Read(a,aid,true);const prior=a.quota342;
 assert(prior?.source==='official-page'&&prior.account===aid&&prior.value===26.25&&a.quota341.value===7&&!b.quota342,'actual bridge writes only correct cache, keeps manual');
 await hide();assert(card(a).dataset.quotaState==='official'&&card(a).textContent.includes('73.75%')&&card(a).textContent.includes('记录 ')&&card(b).dataset.quotaState==='unknown','left/outside official display truthful');
 assert($('#left [data-quota341-key="'+aid+'"]').textContent.includes('73.75%'),'left visible official value');
 await shot('official');
 const state=JSON.parse(await call('load'));assert(state.accounts.find(x=>x.id===aid).quota342.value===26.25&&!state.accounts.find(x=>x.id===bid).quota342,'actual sandbox storage account isolation');
 await setup(b,'extra');const extra=await read(b);assert(extra.status==='ok'&&extra.value===30&&extra.extraTokens===17000,'weekly and additional tokens separate');
 assert((await read(a)).status==='not-visible','hidden previous account cannot read');
 await setup(b,'reset');const reset=await read(b);assert(reset.status==='ok'&&reset.resetAt===Date.parse('2029-07-03T14:20:00Z'),'explicit absolute reset only');
 await setup(b,'remaining');const rem=await read(b);assert(rem.status==='ok'&&rem.kind==='remainingPct'&&rem.value===12,'explicit remaining distinct');
 await setup(b,'limited');const limit=await read(b);assert(limit.status==='ok'&&limit.kind==='limited'&&limit.value===null,'explicit limit not an invented percentage');
 await setup(b,'paired');const pair=await read(b);assert(pair.status==='ok'&&pair.kind==='usedPct'&&pair.value===26.25,'dual exact values accepted');
 for(const which of ['ambiguous','malformed','private','not-usage','unlabeled','hidden','offscreen','mixed']){
  await setup(b,which);const bad=await read(b);assert(bad.status!=='ok'&&!('value' in bad),'reject '+which+' and never return raw content');
 }
 await setup(a,'ambiguous');await quota342Read(a,aid,true);
 assert(a.quota342.at===prior.at&&a.quota342.failedAt>=prior.at&&a.quota342.value===prior.value,'failed official reading preserves timestamp and marks stale');
 await hide();assert(card(a).dataset.quotaState==='stale'&&!card(a).textContent.includes('73.75%'),'stale external label does not advertise old balance as current');
 await shot('stale');
 a.quota341={...a.quota341,at:Date.now()};navigate('accounts');
 assert(card(a).dataset.quotaState==='manual'&&card(a).textContent.includes('7 次')&&card(a).textContent.includes('手记'),'more recent explicit manual fallback retained');
 await shot('manual');
 // An existing synthetic chat and its bound unsent draft must survive the independent reader.
 const c=db.accounts[2],cid=c.id;
 await openMember(direct(cid),cid);await call('testTab',{id:cid,path:'1'});await call('bind',{id:cid});
 await call('batchFixture',{id:cid,scene:'draft'});
 const before=await call('quota342ExistingFixture',{id:cid});
 assert(before.exists&&before.bound&&before.draft&&before.account===cid&&before.profile==='Muse_'+cid,'preexisting synthetic bound draft');
 const pending=call('quota342RefreshFixture',{id:cid,case:'used'});
 const overlap=await call('quota342RefreshFixture',{id:bid,case:'remaining'});
 assert(overlap.status==='throttled','one independent reader at a time');
 const auto=await pending;assert(auto.status==='ok'&&auto.account===cid&&auto.slot==='refresh'&&auto.value===26.25,'independent same-profile Menu→Settings→Usage tab; data exists only after explicit tab click');
 const after=await call('quota342ExistingFixture',{id:cid});
 assert(JSON.stringify(before)===JSON.stringify(after),'existing webpage navigation, bound draft, slots and profiles unchanged');
 const second=await call('quota342RefreshFixture',{id:bid,case:'remaining'});
 assert(second.status==='ok'&&second.account===bid&&second.kind==='remainingPct'&&second.value===12,'second selected profile remains distinct');
 for(const scene of ['direct','direct-no-tab','usage-link','settings-link','settings-trailing','settings-hash','settings-rolehash']){const q=await call('quota342RefreshFixture',{id:bid,case:scene});assert(q.status==='ok'&&q.value===26.25,'direct Usage or exact same-origin tab: '+scene);}
 const untouchedQuota=JSON.stringify(b.quota342),untouchedManual=JSON.stringify(b.quota341);
 for(const scene of ['auth','ambiguous','unrecognized','no-menu','blocked','usage-missing','usage-title','usage-ambiguous','usage-hidden','usage-subtitle','usage-unsafe','usage-payment','settings-evil','settings-manage','settings-account-management','settings-billing','settings-purchase','settings-unknown-query','settings-unknown-hash','settings-target','settings-subtitle','settings-submit','settings-meta','settings-dupe','settings-host-billing','settings-host-purchase','settings-form','settings-formaction','settings-button-target','settings-namespace','menu-submit','menu-form','menu-formaction','menu-target','menu-route','menu-subtitle','menu-namespace']){
  const bad=await call('quota342RefreshFixture',{id:bid,case:scene});
  assert(bad.status!=='ok'&&!('value' in bad),'dedicated reader stops safely at '+scene);
  assert(JSON.stringify(b.quota342)===untouchedQuota&&JSON.stringify(b.quota341)===untouchedManual,'unsafe or refused navigation never writes cache for '+scene);
 }
 const cancelled=call('quota342RefreshFixture',{id:bid,case:'no-menu'});
 await sleep(350);await call('quota342Cancel');
 assert((await cancelled).status==='cancelled','closing reader cancels in-flight run');
 assert(JSON.stringify(before)===JSON.stringify(await call('quota342ExistingFixture',{id:cid})),'cancel/other profile cannot alter existing chat');
 await hide();
 // Exercise the real single-account UI handler through the normal quota342Refresh bridge.
 manageAccount(a);await $('#quota342Read').onclick();
 assert(a.quota342?.source==='official-page'&&a.quota342.value===26.25&&!a.quota342.failedAt,'single-account automatic reader button persists official fixture');
 // Explicit checked queue uses same isolated reader serially; unselected account remains unchanged.
 navigate('accounts');for(const node of $$('[data-batch]'))node.checked=node.dataset.batch===aid||node.dataset.batch===bid;
 quota342RefreshLast.clear();
 const native=call,seen=[];let running=0,max=0;
 call=async(op,args={})=>{
   if(op!=='quota342Refresh')return native(op,args);
   seen.push(args.id);running++;max=Math.max(max,running);
   try{return await native('quota342RefreshFixture',{id:args.id,case:args.id===aid?'used':'remaining'});}finally{running--;}
 };
 try{await $('#quota342Selected').onclick();}finally{call=native}
 assert(seen.length===2&&seen.includes(aid)&&seen.includes(bid)&&!seen.includes(cid)&&max===1&&b.quota342.value===12,'only checked profiles refreshed in sequence');
 endTest('PASS quota342 Windows WebView2 fixture: visible official Usage semantic capture, exact fields and remaining, timestamp/source, actual account-bound persisted cache, manual fallback, read-rate and pane/account gate, malformed/hidden/chat/private refusal, old official snapshot marked stale; independent visible same-profile sequential Menu→Settings→Usage reader, direct Usage no extra click, ambiguous/missing/unsafe tab refusal, exact Settings URL and hostile controls/redirects blocked, cancellation, two selected profiles, existing bound draft untouched, no external network or real accounts.');
}