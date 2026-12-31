// Independent actual Windows fixture, no real accounts or network.
// Exercises the production automatic account quota row and separate transient reader.
async function official411Checks(){
 const native=call,trace=[],bad=[];const check=(v,m)=>{if(!v)throw Error('official411: '+m)};
 const wait=async(pred,label,limit=650)=>{for(let i=0;i<limit;i++){if(await pred())return;await sleep(80)}throw Error('official411 timeout '+label)};
 const info=await native('init');check(mode==='--official411'&&info.version==='4.1.4','exact isolated mode/version');
 const inspect=id=>native('directQuotaFixture',{id,scene:'inspect'});
 const page=id=>native('direct410Inspect',{id});
 const scene=(id,scene)=>native('directQuotaFixture',{id,scene});
 const row=id=>$('[data-official-account="'+id+'"]');
 const quota=id=>row(id)?.querySelector('.official411-quota');
 const part=(id,name)=>quota(id)?.querySelector('[data-official-quota-part="'+name+'"]')?.textContent||'';
 const visible=el=>!!el&&el.isConnected&&!el.closest('[hidden],[inert]')&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
 const click=async(el,label)=>{check(el&&el.isConnected,label+' exists');el.scrollIntoView({block:'nearest'});await sleep(60);const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,at=document.elementFromPoint(x,y);check(visible(el)&&(at===el||el.contains(at)),label+' hittable');for(const stage of ['mouseMoved','mousePressed','mouseReleased'])await native('ui341Pointer',{stage,x,y});await sleep(80)};
 const noAttach=()=>check(!$('#draft')&&!$('#send')&&!$('#connect'),'no copied private composer or attach control');
 const comparePage=(q,b,label)=>check(q.viewExists&&q.distinctFromRelay&&q.profile===b.profile&&q.path===b.path&&q.draft===b.draft&&q.navigationCount===b.navigationCount,label+' exact direct website controller state');
 call=async(op,args={})=>{
  trace.push({op,id:args.id||'',manual:args.manual===true});
  if(/^(providerChat|page|open|bind|autoBind|login|checkReply|send|privateSessionPrepare|privateSessionCommit|prepare|quota342Read|quota342Refresh|quota343Auto)$/.test(op)){bad.push(op);throw Error('unexpected old or external RPC '+op)}
  return native(op,args)
 };
 try{
  await home();check(screen==='official','normal launch directly website');
  const [a,b]=db.accounts;check(a&&b&&!a.provider&&!b.provider,'two synthetic accounts');noAttach();
  await native('ui3416Resize',{preset:'review'});await wait(async()=>{const v=await page(a.id);return v.visible&&v.fixtureReady},'direct first page ready');
  await wait(()=>quota342Record(a)?.source==='official-subscription'&&quota342Record(a).value===3,'actual automatic first account quota');
  await wait(()=>!official411Running&&official411Queue.size===0,'initial eligible accounts queued serially and fully settled');
  await wait(async()=>{const q=await inspect(a.id);return q.transientOpen===false},'first transient disposed');
  check(quota342Record(b)?.source==='official-subscription'&&(await inspect(b.id)).posts===1,'other eligible account auto-read without opening its visible website');
  const first=await inspect(a.id);check(first.posts===1&&first.profileMatches&&first.distinctFromRelay&&first.maxConcurrent===1,'one verified actual synthetic subscription read, exact profile, no relay');
  check(!linked.size&&(await page(a.id)).relayCount===0,'automatic quota did not bind legacy/private/group relay');
  check(part(a.id,'weekly').includes('97%')&&!quota(a.id).textContent.includes('接入'),'weekly remaining beneath actual row, no obsolete attachment condition');
  check(!quota(b.id).textContent.includes('接入'),'unknown peer never implies attach prerequisite');
  await native('direct410Fixture',{id:a.id,path:'side',draft:'DIRECT_A_DRAFT_411'});const aPage=await page(a.id);
  check(aPage.path==='/official410.html?side=1'&&aPage.draft==='DIRECT_A_DRAFT_411','first website side and draft before repeat reads');
  // A newly opened, different account has a different confirmed profile and exact extra quota.
  const c=makeAccount(99);c.name='合成额外额度账号';await scene(c.id,'topup-exact');
  db.accounts.push(c);ensureDirect(db);official410List();await click(row(c.id),'open different synthetic account');
  await wait(()=>quota342Record(c)?.extraUsedPct===0&&quota342Record(c)?.extraTokenText?.includes('10 亿'),'second account real synthetic extra quota persisted');
  await wait(async()=>!(await inspect(c.id)).transientOpen,'second transient disposed');
  const cq=await inspect(c.id);check(cq.posts===1&&cq.profileMatches&&cq.distinctFromRelay&&cq.maxConcurrent===1,'second quota one sequential request and exact profile');
  check(part(c.id,'weekly').includes('97%')&&part(c.id,'extra').includes('10')&&part(c.id,'extra').includes('亿'),'two visible compact numbers under second row');
  check((quota342Record(c).resetAt||quota342Record(c).resetDateLabel)&&part(c.id,'reset').includes('周重置'),'official exact reset information visibly retained');
  check(!linked.size&&!quota(c.id).textContent.includes('接入'),'never attaches for quota');
  const initialA=JSON.stringify(a.quota347),initialC=JSON.stringify(c.quota347);
  const originals={a:direct(a.id),c:direct(c.id)};
  originals.a.draft='LOCAL_A_411';originals.c.draft='LOCAL_C_411';message(originals.a,'me','LOCAL_HISTORY_411');
  const group=thread(true,[a.id,c.id],'合成群安全边界');group.draft='GROUP_DRAFT_411';db.chats.push(group);
  const g=slot(group,a.id),cg=slot(group,c.id);check(new Set([g,cg,a.id,c.id]).size===4,'group independent slot allocation');
  const projection=()=>JSON.stringify([originals.a,originals.c,group].map(x=>({id:x.id,slots:x.slots,ids:x.ids,msgs:x.msgs,draft:x.draft,roles:x.roles,attachment:x.attachment})));
  const before=projection();await write();
  await click($('[data-nav="groups"]'),'group list');await click($('[data-thread="'+group.id+'"]'),'group entry');
  await native('open',{id:g,profile:a.id,name:'合成群 A',group:'1',privateSession:'0'});
  await native('testTab',{id:g,path:'1'});
  slots.set(g,{chat:group.id,account:a.id,status:'待接入',used:Date.now()});opens.add(g);
  await native('testFixtureBind',{id:g});await native('hide');await wait(()=>linked.has(g),'existing actual synthetic group binding');
  check(!linked.has(a.id)&&!linked.has(c.id),'group binding never becomes direct or main');
  await click($('[data-nav="official"]'),'return official browser');
  await click(row(a.id),'return first account');await wait(async()=>{const q=await page(a.id);return q.visible&&q.draft===aPage.draft},'first website unchanged after group');
  const stable=await page(a.id);comparePage(stable,aPage,'group navigation');check(stable.relayCount===1&&!stable.relayBound,'one group relay disjoint from direct controller');
  check(projection()===before,'group/local exact history, drafts, slots, roles intact');
  await native('ui3416Capture',{screen:'official411-rows'});
  // Native direct reader fails closed on auth, public action ambiguity and invalid response.
  const cases=[['missing',false],['ambiguous',false],['auth-form',false],['denied',true],['rate',true],['malformed',true],['resource-shift',false]];
  for(const [name,posts] of cases){
   await scene(a.id,'reset');await scene(a.id,name);
   const r=await native('directQuotaRead',{id:a.id,manual:true});
   const q=await inspect(a.id);
   check(r.account===a.id&&r.slot==='refresh'&&r.status!=='ok'&&!('value'in r),name+' returns no fabricated quota');
   check(q.posts===(posts?1:0)&&q.maxConcurrent<=1&&!q.transientOpen,name+' exact request limit and transient released '+JSON.stringify({posts:q.posts,status:r.status}));
   comparePage(await page(a.id),aPage,name);check(linked.has(g)&&!linked.has(a.id),name+' group binding preserved');
   check(JSON.stringify(a.quota347)===initialA&&JSON.stringify(c.quota347)===initialC,name+' no direct native result bypasses cache ownership');
  }
  await scene(a.id,'reset');await scene(a.id,'normal-other');
  await native('busy',{value:'1'});
  try{const r=await native('directQuotaRead',{id:a.id,manual:true});const q=await inspect(a.id);check(r.status!=='ok'&&r.attempted!==true&&q.posts===0&&!q.transientOpen,'active group rejects before transient/request')}
  finally{await native('busy',{value:'0'})}
  await scene(a.id,'reset');await scene(a.id,'normal-other');
  const result=await native('directQuotaRead',{id:a.id,manual:true});check(result.status==='ok'&&result.account===a.id&&result.value===11&&(await inspect(a.id)).posts===1,'successful isolated native direct refresh exact other fixture value');
  const repeated=await native('directQuotaRead',{id:a.id,manual:true});check(repeated.status!=='ok'&&repeated.attempted!==true,'native immediate repeated query rate denied');
  comparePage(await page(a.id),aPage,'verified refresh and cooldown');
  // A real in-flight synthetic transient read is canceled by account switch;
  // any already attempted request remains at most one and cannot write either cache.
  await scene(a.id,'reset');await scene(a.id,'slow');
  const slowRead=native('directQuotaRead',{id:a.id,manual:true});
  await wait(async()=>(await inspect(a.id)).transientOpen,'slow transient read opened');
  await click(row(c.id),'switch account during transient read');
  const late=await slowRead,lateProof=await inspect(a.id);
  check(late.status!=='ok'&&!('value'in late)&&lateProof.posts<=1&&!lateProof.transientOpen,'late result canceled, bounded, transient closed');
  check(JSON.stringify(a.quota347)===initialA&&JSON.stringify(c.quota347)===initialC&&linked.has(g),'no stale account switch mutation');
  await click(row(a.id),'return after slow cancel');await wait(async()=>{const q=await page(a.id);return q.visible&&q.draft===aPage.draft},'preserved website after cancellation');comparePage(await page(a.id),aPage,'slow cancellation');
  // Clear only synthetic local test cache time to exercise presentation of expiry.
  const original=a.quota347;a.quota347={...original,at:Date.now()-16*60000};official410List();
  check(/上次/.test(part(a.id,'weekly'))&&part(a.id,'weekly').includes('97%')&&/过期|待更新/.test(quota(a.id).textContent),'expired weekly last-known number preserved and explicitly not current/refilled');
  check(part(c.id,'extra').includes('10')&&part(c.id,'extra').includes('亿'),'other account cached extra unaffected');
  await native('ui3416Capture',{screen:'official411-stale'});a.quota347=original;official410List();
  check(projection()===before&&linked.has(g)&&!bad.length,'original group and local drafts/history/binding unchanged, no unauthorized old RPC or send');
  check(trace.some(x=>x.op==='directQuotaRead'&&x.id===a.id)&&trace.some(x=>x.op==='directQuotaRead'&&x.id===c.id),'actual automatic pipeline exercised for two account rows');
  check(!quota(a.id).textContent.includes('接入')&&!quota(c.id).textContent.includes('接入'),'obsolete attach status absent');
  endTest('PASS official411 Windows synthetic: automatic direct account quota row, exact weekly/extra/reset, per-account isolated profile and transient disposal, no relay binding, group protection, malformed/auth/ambiguous/rate blocked, native cooldown, expired cache truth, no real network');
 }finally{call=native}
}
