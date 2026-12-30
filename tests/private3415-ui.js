// Real isolated Win/WebView2 test. No real accounts, provider, or official requests.
async function private3415UiChecks(){
 const info=await call('init');assert(mode==='--private3415'&&info.version==='4.1.1','isolated private-session mode/version');
 await home();db.prefs.autoOpen=false;db.prefs.autoLink=true;
 const [a,b]=db.accounts;assert(a&&b,'synthetic account pair');
 a.name=b.name='同名合成账号'; // identity must never depend on display text
 const main=direct(a.id),peer=direct(b.id);assert(main&&peer&&main.id!==peer.id&&slot(main,a.id)===a.id,'migrated canonical main slots');
 const group=thread(true,[a.id,b.id],'合成隔离群');group.shared='SYNTH_GROUP_SCOPE';db.chats.push(group);slot(group,a.id);slot(group,b.id);
 main.draft='SYNTH_MAIN_DRAFT';main.quote='SYNTH_MAIN_QUOTE';
 const attachment=await call('fixtureFile');main.attachment=attachment;
 message(main,'me','SYNTH_MAIN_HISTORY',{status:'1 条回复'});message(main,a.id,'SYNTH_MAIN_REPLY',{name:a.name});
 peer.draft='SYNTH_PEER_DRAFT';
 a.quota347={source:'official-subscription',account:a.id,kind:'usedPct',period:'week',value:13,at:Date.now(),resetAt:null,extraTokens:null};
 b.quota347={source:'official-subscription',account:b.id,kind:'usedPct',period:'week',value:77,at:Date.now(),resetAt:null,extraTokens:null};
 const native=call,trace=[];let saveFail=false,commitFail=false,probeWrongLease=true;
 const until=async(pred,label,tries=700)=>{for(let i=0;i<tries;i++){if(await pred())return;await sleep(40)}throw Error('private3415 timeout: '+label)};
 const snap=c=>JSON.stringify({id:c.id,ids:c.ids,draft:c.draft,quote:c.quote,attachment:c.attachment,msgs:c.msgs,roles:c.roles,slots:c.slots,shared:c.shared,tasks:c.tasks,epoch:c.epoch});
 const fixedMain=snap(main),fixedPeer=snap(peer),fixedGroup=snap(group);
 const rows=()=>privateSessions(db,a.id);
 const inspected=async id=>native('private3415Inspect',{id});
 const pageFacts=q=>q?.page||q?.fixture||q;
 const clickCount=q=>Number(pageFacts(q)?.clicks);
 const sendCount=q=>Number(pageFacts(q)?.sends??pageFacts(q)?.posts);
 const scene=async name=>native('private3415Fixture',{scene:name});
 const shot=async screen=>{await sleep(100);await native('private3415Capture',{screen})};
 const onPage=(c)=>{enter(c);assert(current()===c,'selected exact local chat');};
 const busy=()=>privateSessionBusy();
 const settle=async()=>{await until(()=>!private402Requested(),'creation finished');await sleep(90)};
 const stageOps=(from,op)=>trace.slice(from).filter(x=>x.op===op);
 let nativeMainBefore=null,nativePeerBefore=null;
 function originalIntact(label){
  assert(direct(a.id)===main&&slot(main,a.id)===a.id&&linked.has(a.id)&&opens.has(a.id),label+' main remains bound');
  assert(direct(b.id)===peer&&slot(peer,b.id)===b.id&&linked.has(b.id)&&opens.has(b.id),label+' same-name other account remains bound');
  assert(snap(main)===fixedMain&&snap(peer)===fixedPeer&&snap(group)===fixedGroup,label+' original local data intact');
  assert(b.quota347.value===77&&a.quota347.value===13,label+' same-name quota remains by account');
 }
 async function assertOldNative(label){
  const current=await inspected(a.id);
  assert(current?.bound===true&&current?.hasToken===true,label+' native primary remains bound');
  if(nativeMainBefore?.viewGeneration!=null)assert(current.viewGeneration===nativeMainBefore.viewGeneration,label+' original view identity stable');
  if(nativeMainBefore?.bindingVersion!=null)assert(current.bindingVersion===nativeMainBefore.bindingVersion,label+' original native binding stable');
  if(nativeMainBefore?.tokenMarker!=null)assert(current.tokenMarker===nativeMainBefore.tokenMarker,label+' original binding marker stable');
  assert(Number.isFinite(sendCount(current))&&sendCount(current)===0,label+' main page never submitted a message');
  const other=await inspected(b.id);assert(other?.bound&&other?.hasToken&&sendCount(other)===0,label+' same-name peer native binding untouched');
  if(nativePeerBefore?.viewGeneration!=null)assert(other.viewGeneration===nativePeerBefore.viewGeneration,label+' other account native view stable');
  if(nativePeerBefore?.bindingVersion!=null)assert(other.bindingVersion===nativePeerBefore.bindingVersion,label+' other account native token stable');
 }
 try{
   // Open the existing main account with its normal local fixture; generic automatic
   // binding (even on an apparently ready editor) must not attach a main slot.
   onPage(main);await openMember(main,a.id);await native('testTab',{id:a.id,path:'1',write:'1'});await native('hide');
   let automaticDenied=false;try{const q=await native('autoBind',{id:a.id});automaticDenied=q===false||q?.status==='blocked'||q?.status==='manual-required'}catch{automaticDenied=true}
   assert(automaticDenied&&!linked.has(a.id),'main generic autoBind genuinely rejected');
   await native('testFixtureBind',{id:a.id});await native('hide');
   await until(()=>linked.has(a.id),'primary manually fixture-bound');
   nativeMainBefore=await inspected(a.id);assert(nativeMainBefore.bound&&nativeMainBefore.hasToken,'actual native primary binding established');
   // Positive second same-name account binding ensures no accidental borrowing.
   onPage(peer);await openMember(peer,b.id);await native('testTab',{id:b.id,path:'1',write:'1'});await native('hide');await native('testFixtureBind',{id:b.id});await native('hide');
   await until(()=>linked.has(b.id),'unrelated same-name account explicitly bound');nativePeerBefore=await inspected(b.id);
   assert(nativePeerBefore.bound&&nativePeerBefore.hasToken,'peer native binding established');
   onPage(main);await write();
   assert($('#connect').textContent.includes('手动接入'),'main UI is manual only');
   assert($('#studioPrivateNew')&&!$('#studioPrivateNew').disabled,'actual new private CTA available');
   await shot('main');await private402NativeDockChecks(main,peer,a,b,native,assertOldNative);
   call=async(op,args={})=>{
     let t;if(['privateSessionPrepare','privateSessionCommit','privateSessionCancel','page','send','providerChat','autoBind','open','bind'].includes(op)){t={op,id:args.id,profile:args.profile,action:args.action};trace.push(t)}
     if(op==='save'&&saveFail){const state=JSON.parse(args.json);if(state.chats.some(x=>x.id===privateSessionPending?.id)){saveFail=false;throw Error('synthetic controlled save failure')}}
     if(op==='privateSessionCommit'&&commitFail){commitFail=false;return {status:'uncertain',message:'Synthetic commit result uncertain; do not retry'}}
     const result=await native(op,args);
     if(op==='privateSessionPrepare'&&t){t.status=result?.status;t.hasServerIdentity=result?.hasServerIdentity;t.phase=result?.phase;t.reason=result?.reason;t.preflightPolls=result?.preflightPolls;
       if(probeWrongLease&&result?.status==='ready'){
         probeWrongLease=false;
         const foreign=await native('privateSessionCommit',{id:args.id,profile:b.id,lease:result.lease});
         const wrong=await native('privateSessionCommit',{id:args.id,profile:a.id,lease:'0'.repeat(32)});
         const provisional=await inspected(args.id);
         assert(foreign?.status!=='bound'&&wrong?.status!=='bound'&&provisional.viewExists&&!provisional.bound,'actual wrong account/lease cannot commit valid provisional slot');
       }
     }
     return result
   };
   async function launch(label,{expected=null,duplicate=false,fromMain=true,reason=null,phase=null,settling=false,menu=false}={}){
     if(fromMain)onPage(main);
     await scene(label);const before=rows().length,baseIndex=trace.length,btn=$('#studioPrivateNew');assert(btn&&!btn.disabled,label+' new CTA enabled');
     btn.click();
     if(duplicate){assert(private402Requested(),'first UI click synchronously reserves creation intent');$('#studioPrivateNew')?.click();await startPrivateSession(a.id)}
     await until(()=>busy()||rows().length>before||stageOps(baseIndex,'privateSessionPrepare').length>0,label+' start observed');
     await settle();
     assert(stageOps(baseIndex,'privateSessionPrepare').length===1,label+' exactly one preparation despite repeated clicks');
     if(expected===false){
       assert(rows().length===before&&stageOps(baseIndex,'privateSessionCommit').length===0,label+' no local saved chat or bind');
       const preparedId=stageOps(baseIndex,'privateSessionPrepare')[0].id;await until(async()=>!(await inspected(preparedId)).viewExists,label+' provisional view disposed');
       const negative=await inspected(preparedId);assert(!negative.bound&&!negative.hasToken&&sendCount(negative)===0,label+' native cleanup, no binding or sends');
       const clicks=clickCount(negative);assert(clicks===0||clicks===1,label+' never repeats new-chat action');
       const prepared=stageOps(baseIndex,'privateSessionPrepare')[0];
       if(['missing','ambiguous','login'].includes(label)||phase==='before-create')assert(clicks===0,label+' no unsafe action');
       if(reason)assert(prepared.reason===reason,label+' exact anonymous reason got '+prepared.reason);
       if(phase){
         assert(prepared.phase===phase,label+' exact failure stage got '+prepared.phase);
         const wording=$('#notice').textContent;
         assert(phase==='before-create'?wording.includes('未执行官网新建对话'):wording.includes('可能已发生')&&wording.includes('不要直接再次新建'),label+' accurate visible failure wording '+wording)
       }
       originalIntact(label);return null
     }
     assert(rows().length===before+1,label+' one exact independent local row');
     const child=rows().at(-1),prepare=stageOps(baseIndex,'privateSessionPrepare')[0];
     assert(prepare.status==='ready'&&prepare.hasServerIdentity===(label!=='blank'),label+' exact server identity evidence, blank does not invent one');
     assert(child.privateSession===true&&!child.group&&child.ids.length===1&&child.ids[0]===a.id&&child.id===prepare.id&&prepare.profile===a.id&&child.id!==a.id&&child.id!==main.id&&slot(child,a.id)===child.id,'unique child slot and same selected profile');
     assert(current()===child&&linked.has(child.id)&&opens.has(child.id)&&slots.get(child.id)?.chat===child.id&&slots.get(child.id)?.account===a.id,'actual child binding and automatic selection');
     assert(child.msgs.length===0&&!child.draft&&!child.quote&&!child.attachment&&!child.shared,'new local chat empty/no inherited context');
     assert(stageOps(baseIndex,'privateSessionCommit').length===1,'one commit only');originalIntact(label);
     const q=await inspected(child.id);assert(q?.bound&&q?.hasToken&&q?.distinctFromMain===true,'actual separate native view, token and owner');assert(q.owner===a.id||q.ownerMatches===true,'native same exact selected account profile');
     assert(clickCount(q)===1&&sendCount(q)===0&&!pageFacts(q).hasHistory&&!pageFacts(q).hasDraft,'official fixture new control clicked once, no message sent and fresh editor empty');
     if(settling){assert(prepare.preflightPolls>1&&pageFacts(q).settled===true&&pageFacts(q).prematureClicks===0,label+' actual transient preflight settled before one click, polls '+prepare.preflightPolls)}
     if(menu)assert(pageFacts(q).menuClicks===1,label+' exactly one acknowledged menu click before exactly one create');
     const draftOrigin={id:uid(),epoch:child.epoch,text:'SYNTH_CHILD_PROMPT',author:'me'};
     const prompt=promptFor(child,{plan:[a.id],pos:0,origin:draftOrigin,kind:'only'},uid());
     assert(prompt.includes('SYNTH_CHILD_PROMPT')&&!/SYNTH_MAIN_|SYNTH_PEER_|SYNTH_GROUP_/.test(prompt),'prompt uses only child conversation context');
     assert(db.v===4&&JSON.parse(await native('load')).chats.some(x=>x.id===child.id&&x.privateSession===true),'native durable independent v4 chat');
     assert($('#studioQuotaSide [data-studio-quota-account="'+a.id+'"]')&&$('#studioQuotaSide').textContent.includes('13%')&&!$('#studioQuotaSide').textContent.includes('77%'),'same account quota shared, not peer');
     await assertOldNative(label);return child
   }
   const child=await launch('normal',{duplicate:true});await shot('child');
   const childSnapshot=snap(child);
   // Parent button returns to the same local old chat without opening or rebinding it.
   const beforeBack=trace.length;$('#studioPrivateMain').click();await until(()=>current()===main,'return main');
   assert(stageOps(beforeBack,'open').length===0&&stageOps(beforeBack,'bind').length===0&&$('#draft').value===main.draft,'return main restores exact draft without reconnect');
   originalIntact('return main');await assertOldNative('return main');
   // Child is independently selectable from message list. A second creation can
   // be a new blank website route with no allocated server conversation ID.
   await native('ui340Resize',{preset:'narrow'});await sleep(170);
   const hit=e=>{if(!e||e.disabled)return false;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return r.width>0&&r.height>0&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(document.elementFromPoint(x,y)===e||e.contains(document.elementFromPoint(x,y)))};
   assert(hit($('#studioPrivateNew')),'narrow actual new CTA hit target');await shot('narrow');
   const second=await launch('blank');assert(second.id!==child.id&&second.title!==child.title&&snap(child)===childSnapshot,'second independent no-server-ID child, first retained');
   const fresh=await inspected(second.id);assert(pageFacts(fresh).pathIsBlank===true,'new official blank route proven without fabricated server ID');
   await native('ui340Resize',{preset:'wide'});await shot('second');
   // Persisted state reopening/migration retains one canonical primary and both independent child slots.
   const persisted=JSON.parse(await native('load')),reopened=migrate(persisted);
   assert(reopened.v===4&&privateMain(reopened,a.id)?.id===main.id&&privateSessions(reopened,a.id).length===2&&privateSessions(reopened,a.id).every(x=>privateSlot(x,a.id)===x.id),'same persisted main/children slot identities on migration; not claiming process restart');
   assert(reopened.chats.find(x=>x.id===main.id).draft===main.draft,'old main draft durable');
   // Actual one-click UI waits without terminating current work; original pane
   // stays visible until the local gate naturally clears, then one native hide+create.
   onPage(main);await native('open',{id:a.id,profile:a.id,name:'Synthetic retained main',group:'0',privateSession:'0'});await native('private402FixtureDock',{action:'focus-shell'});await until(()=>docked===a.id,'actual original dock visible');
   await scene('normal');const queuedBefore=rows().length,queuedTrace=trace.length;preparing.add(main.id);
   try{ $('#studioPrivateNew').click();await sleep(320);assert(private402Queued&&!busy()&&docked===a.id&&stageOps(queuedTrace,'privateSessionPrepare').length===0,'one UI click queued without hiding or blocking existing work');assert(!$('#studioPrivateCancel').hidden&&$('#studioPrivateStatus').textContent.includes('等待'),'waiting status and cancellation visible'); }finally{preparing.delete(main.id)}
   await settle();assert(rows().length===queuedBefore+1&&stageOps(queuedTrace,'privateSessionPrepare').length===1&&stageOps(queuedTrace,'privateSessionCommit').length===1&&docked===''&&current()===rows().at(-1),'same one click auto continues after natural completion');const queueProof=await inspected(rows().at(-1).id);assert(clickCount(queueProof)===1&&sendCount(queueProof)===0,'actual WebView one create and zero sends after auto hide');originalIntact('queued one click');await assertOldNative('queued auto hide original intact');
   // Verify negative real WebView scenes on fresh provisional views, never touching the original.
   for(const name of ['same-editor','same-identity','old-history','old-draft','ambiguous-editor','challenge-after','blank-no-change'])await launch(name,{expected:false,phase:'possible-create'});
   await launch('missing',{expected:false,phase:'before-create',reason:'new-control-missing'});
   await launch('ambiguous',{expected:false,phase:'before-create',reason:'new-control-ambiguous'});
   await launch('login',{expected:false,phase:'before-create'});
   const transientControl=await launch('preflight-control-ready',{settling:true});
   const transientBusy=await launch('preflight-busy-ready',{settling:true});
   const transientMenu=await launch('preflight-menu-delayed',{settling:true,menu:true});
   assert(transientControl&&transientBusy&&transientMenu&&new Set([transientControl.id,transientBusy.id,transientMenu.id]).size===3,'three settled preparations created three distinct native child slots');
   for(const [name,reason] of [['disabled','new-control-missing'],['hidden','new-control-missing'],['history-label','new-control-missing'],['initial-draft','draft-or-attachment'],['preflight-draft-busy','draft-or-attachment'],['preflight-modal','modal-visible'],['preflight-modal-busy','modal-visible'],['preflight-busy','page-busy'],['preflight-ambiguous-editor','editor-ambiguous'],['preflight-missing-editor','editor-missing'],['preflight-unrecognized-editor','editor-unrecognized']])await launch(name,{expected:false,phase:'before-create',reason});
   // Trusted UI cancellation and navigation during a slow official new-chat request.
   onPage(main);await scene('delayed');let before=rows().length,i=trace.length;$('#studioPrivateNew').click();
   await until(()=>busy(),'cancel pending');assert($('#studioPrivateCancel')&&!$('#studioPrivateCancel').hidden,'visible cancellation CTA');$('#studioPrivateCancel').click();await settle();
   assert(rows().length===before&&stageOps(i,'privateSessionPrepare').length===1&&stageOps(i,'privateSessionCancel').length>=1&&stageOps(i,'privateSessionCommit').length===0,'cancel prevents save/bind');originalIntact('cancel');
   onPage(main);await scene('delayed');before=rows().length;i=trace.length;$('#studioPrivateNew').click();await until(()=>busy(),'switch pending');enter(peer);await settle();
   assert(current()===peer&&rows().length===before&&stageOps(i,'privateSessionPrepare').length===1&&stageOps(i,'privateSessionCommit').length===0,'switch cancels, no late navigation/commit');originalIntact('switch');
   // Busy and nonprivate contexts must not create anything.
   onPage(main);i=trace.length;preparing.add(main.id);const waiting=startPrivateSession(a.id);try{await sleep(320);assert(private402Queued&&!busy()&&stageOps(i,'privateSessionPrepare').length===0,'busy account preparation queued without actual create');await cancelPrivateSessionCreate();await waiting}finally{preparing.delete(main.id)}
   assert(stageOps(i,'privateSessionPrepare').length===0&&!busy()&&!private402Queued,'cancel waiting has no native create');
   onPage(group);i=trace.length;assert(!$('#studioPrivateNew'),'no group create button');await startPrivateSession(a.id);assert(!stageOps(i,'privateSessionPrepare').length,'group no automatic batch child creation');
   // Local save failure may leave a website-created blank tab but must not commit, retry, or leave a false local row.
   onPage(main);await scene('normal');before=rows().length;i=trace.length;saveFail=true;$('#studioPrivateNew').click();await until(()=>busy(),'save error pending');await settle();saveFail=false;
   assert(rows().length===before&&stageOps(i,'privateSessionPrepare').length===1&&stageOps(i,'privateSessionCommit').length===0,'failed local save no attach, no fake row/retry');assert($('#notice').textContent.includes('本地记录未保存')&&$('#notice').textContent.includes('不要直接再次新建'),'verified website create but unsaved accurate wording');originalIntact('save failure');
   // A successful save followed by uncertain commit retains exactly one known local row, unbound/review-only.
   onPage(main);await scene('normal');before=rows().length;i=trace.length;commitFail=true;$('#studioPrivateNew').click();await until(()=>busy(),'commit error pending');await settle();commitFail=false;
   assert(rows().length===before+1&&stageOps(i,'privateSessionCommit').length===1&&current()===main,'uncertain commit saved once, no retry or surprise switch');
   const uncertain=rows().at(-1);assert(!linked.has(uncertain.id)&&!opens.has(uncertain.id)&&uncertain.msgs.length===0,'uncertain child not silently bound');assert($('#notice').textContent.includes(uncertain.title)&&$('#notice').textContent.includes('已保存在消息列表')&&$('#notice').textContent.includes('不要再次新建'),'saved local record directs user to same explicit manual attachment without second create');originalIntact('uncertain commit');
   // Even an explicitly reopened existing child remains manual-only; the ordinary
   // group autoBind RPC cannot turn its now-ready editor into a silent reattachment.
   onPage(uncertain);await openMember(uncertain,a.id);await native('testTab',{id:uncertain.id,path:'1'});await native('hide');
   let childDenied=false;try{const q=await native('autoBind',{id:uncertain.id});childDenied=q===false||q?.status==='blocked'||q?.status==='manual-required'}catch{childDenied=true}
   assert(childDenied&&!linked.has(uncertain.id),'reopened child generic autoBind genuinely denied');
   onPage(main);originalIntact('reopened child manual only');
   // Wrong profile/colliding slot is rejected before fresh action.
   let rejected=false;try{const q=await native('privateSessionPrepare',{id:a.id,profile:b.id,name:'synthetic wrong profile'});rejected=q?.status!=='ready'}catch{rejected=true}
   assert(rejected,'wrong profile and existing primary slot cannot become provisional child');
   assert(!trace.some(x=>x.op==='send'||x.op==='providerChat'||x.op==='page'&&x.action==='send'),'zero actual message sends in this entire fixture');
   await assertOldNative('final primary');await shot('failed');
   // Preserve local synthetic chronology and original attachment; storage/real restart
   // regression is separately run by the dedicated recovery suite.
   const final=JSON.parse(await native('load'));assert(final.v===4&&privateMain(final,a.id)?.id===main.id&&final.chats.find(x=>x.id===main.id)?.quote===main.quote,'existing primary persisted unchanged');
   endTest('PASS private3415 isolated Windows: manual main only, real new local child and separate native slot, normal/blank verified editor, exactly one click, duplicate/cancel/switch/busy/guard/save/commit failures no resend or false bind, same-name account isolation, queued visible pane waits then natural one-click auto-hide and create, native exact version CAS and no-stop busy guard, old main/group/history/drafts/attachment and quota preserved, v4 persisted migration, narrow CTA, 3 transient readiness fixtures waited before exactly one create/menu, categorical hard-stop preflight and separate possible/saved failure messages, zero real network/messages');
 }finally{call=native;saveFail=commitFail=false}
}