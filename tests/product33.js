// 3.3 local fixture only. Never use actual accounts, websites or real APIs.
function product33OpenWorkflow(){
 const t=$('#workspace40ToolsToggle'),m=$('#workspace40ToolsMenu');assert(t&&m&&t.getClientRects().length,'actual portable workflow menu trigger reachable');
 if(m.hidden)t.click();const b=$('#workflow32');assert(!m.hidden&&b&&!b.disabled&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden','original portable workflow action visible');b.click()
}
async function product33Checks(){
 assert(mode==='--product33','product33 mode required');
 await product33CompatChecks();
 await home();
 const [a,b,d]=db.accounts.map(m=>m.id),dm=direct(a),g=thread(true,[a,b],'合成工作流群');
 g.kind='parallel';db.chats.unshift(g);
 async function link(c,id){
   enter(c);const k=slot(c,id);
   await openMember(c,id);await call('testTab',{id:k,path:'1',write:'1'});
   await call('bind',{id:k});await call('hide');
   assert(linked.has(k),'isolated local fixture link');return k
 }
 async function count(k){return Number(JSON.parse(await call('batchFixture',{id:k,scene:'check'})))}
 async function until(pred,label,tries=160){
   for(let i=0;i<tries;i++){if(await pred())return;await sleep(35)}
   throw Error('product33 timeout: '+label)
 }
 const origin=c=>c.msgs.findLast(p=>p.author==='me');
 const dmSlot=await link(dm,a),ga=await link(g,a),gb=await link(g,b);
 const slots33=[dmSlot,ga,gb],nativeCall=call,nativeConfirm=window.confirm,sendLog=[];
 let providerId=null,copyCount=0,resourceSample=null;
 // In the already isolated Host, guard fixture routes and inspect exact
 // synthetic payloads only. The provider fixture gate is exercised natively.
 call=async function(op,args={}){
   if(op==='copy')copyCount++;
   if(op==='providerChat')assert(providerId&&args.id===providerId,'only synthetic example.invalid provider');
   if(op==='page'&&args.action==='send'){
     assert(slots33.includes(args.id),'only local fixture slots');sendLog.push({id:args.id,prompt:args.prompt})
   }
   return nativeCall(op,args)
 };
 try{
   const localCounts=async()=>JSON.stringify(await Promise.all(slots33.slice(0,3).map(count)));
   const accounts=JSON.stringify(db.accounts);
   const beforeTemplate=await localCounts();
   await product33TemplateCase({g,a,b,localCounts,counts:beforeTemplate,accounts,copyCount:()=>copyCount});
   resourceSample=await product33ResourceCase({dm,a,dmSlot,count,until});
   await product33BrowserManualCase({dm,a,dmSlot,count,until,origin});
   await product33HistoryCase({g,a,b,ga,gb,count,sendLog,origin,until});
   // Create a synthetic C# provider configuration only, in this sandbox.
   const pf=await call('providerFixture',{decision:'yes'});assert(pf.submits===0,'provider fixture available before any submit');
   navigate('accounts');$('#addProvider').click();
   $('#apiName').value='合成接口成员';$('#apiModel').value='fixture';$('#apiURL').value='https://example.invalid/v1/chat/completions';$('#apiKey').value='FAKE_TOKEN_FOR_OFFLINE_ONLY';
   await $('#apiSave').onclick();providerId=db.accounts.at(-1).id;
   assert(find(providerId)?.provider&&!JSON.stringify(db).includes('FAKE_TOKEN_FOR_OFFLINE_ONLY'),'provider secret separate from application model');
   const descriptor=adapter33Describe(providerId,providerId,false);
   assert(descriptor.kind==='openai-compatible'&&descriptor.configured&&!descriptor.connected&&descriptor.configuredModel==='fixture'&&descriptor.model==='configured-unverified'&&descriptor.readBack==='none'&&descriptor.attachments==='none','provider capability is configured, not verified online');
   const mixed=thread(true,[b,providerId],'合成接口审批群');mixed.kind='parallel';db.chats.unshift(mixed);
   const mixedBrowser=await link(mixed,b);slots33.push(mixedBrowser);enter(mixed);
   const cancelledBefore=await call('providerFixture',{decision:'cancel'});
   assert(await sendText(mixed,'接口合成取消',{plan:[providerId],kind:'parallel'}),'queued synthetic api approval');await idle(mixed);
   const cancelled=origin(mixed),cancelledAfter=await call('providerFixture',{});
   assert(cancelledAfter.approvals===cancelledBefore.approvals+1&&cancelledAfter.submits===cancelledBefore.submits&&cancelledAfter.exact,'native approval cancel has zero provider submissions');
   assert(cancelled.receipts?.[providerId]?.outcome==='not_sent'&&!deliveryUnknown(cancelled,providerId),'cancel explicitly not sent');
   const approvedBefore=await call('providerFixture',{decision:'yes'});
   assert(await sendText(mixed,'接口合成确认',{plan:[providerId],kind:'parallel'}),'approved synthetic provider task');await idle(mixed);
   const approved=origin(mixed),approvedAfter=await call('providerFixture',{});
   assert(approvedAfter.approvals===approvedBefore.approvals+1&&approvedAfter.submits===approvedBefore.submits+1&&approvedAfter.exact,'native exact approval then one simulated API submit');
   assert(approved.receipts[providerId].outcome==='received'&&mixed.msgs.some(p=>p.batch===approved.id&&p.author===providerId&&p.text==='模拟接口回复'),'provider response recorded by existing receipt path');
   assert(await count(mixedBrowser)===0,'only explicitly selected API member submitted');
   const saved=JSON.parse(await call('load')),savedMixed=saved.chats.find(c=>c.id===mixed.id);
   assert(savedMixed.msgs.find(p=>p.id===cancelled.id).receipts[providerId].outcome==='not_sent'&&savedMixed.msgs.find(p=>p.id===approved.id).receipts[providerId].outcome==='received','actual C# state retains both API outcomes');
   assert(saved.v===3,'restricted state disk schema retained');
   assert(dispatch31Stats().active===0&&dispatch31Stats().queued===0,'no residual dispatch');
 }finally{call=nativeCall;window.confirm=nativeConfirm}
 endTest('PASS product33 local WebView2 fixture: browser/API/manual contracts, provider native approval cancel/one simulated submit, portable template preview and explicit mapping, aggregate queue and memory diagnostics, protected history equivalence; synthetic 16/32 dispatch and compatibility checks; RESOURCE33 '+JSON.stringify(resourceSample));
}
async function product33TemplateCase(x){
 const {g,a,b,localCounts,counts,accounts,copyCount}=x,privateText='SYNTH_PRIVATE_LOCAL_ROLE',projectText='SYNTH_PRIVATE_PROJECT_MATERIAL';
 const p=project32Project('合成工作流资料');project32Item(p,null,'本地资料',projectText,{kind:'manual',label:'合成来源'});
 g.shared='SYNTH_PRIVATE_GROUP_RULE';g.roles[a]={role:'本地角色',brief:privateText};g.roles[b]={role:'保留角色',brief:'保留职责'};
 await write();
 enter(g);product33OpenWorkflow();assert($('#template33ExportCurrent'),'portable export entry');$('#template33ExportCurrent').click();
 assert($$('[data-template33-role]:checked').length===0&&$$('[data-template33-brief]:checked').length===0,'role and brief text opt-in, default unchecked');
 $('#template33Preview').click();
 const raw=$('#template33Raw').value,exported=template33Parse(raw,template33LocalTerms());
 assert(exported.members.length===2&&exported.members.every(v=>Object.keys(v).length===0),'default portable format has no role text');
 assert(![a,b,find(a).name,find(b).name,privateText,projectText,g.shared,'FAKE_TOKEN_FOR_OFFLINE_ONLY'].some(value=>raw.includes(value)),'export has no local ID, names, prompt, project or credential');
 assert(copyCount()===0&&await localCounts()===counts,'preview (not copied) performs no send');
 closePop();
 // A valid generic template is still only a preview until each ordered
 // member is explicitly mapped and the user confirms the application.
 const incoming=JSON.stringify({...exported,mode:'review',members:[{role:'复核员'},{}]});
 const before=JSON.stringify({kind:g.kind,rounds:g.rounds,host:g.host,roles:g.roles,ids:g.ids,shared:g.shared});
 function imported(){enter(g);product33OpenWorkflow();$('#template33Import').click();$('#template33Paste').value=incoming;$('#template33Parse').click()}
 imported();
 assert($('#template33Apply')&&$$('[data-template33-member]').every(v=>v.value===''),'mapping preview starts blank');
 assert(JSON.stringify({kind:g.kind,rounds:g.rounds,host:g.host,roles:g.roles,ids:g.ids,shared:g.shared})===before,'parse preview is non-mutating');
 closePop();assert(await localCounts()===counts&&g.kind==='parallel','cancelled import no send or setting change');
 imported();
 await $('#template33Apply').onclick();
 assert($('#err').textContent.includes('成员')&&g.kind==='parallel','missing mapping refused');
 $('[data-template33-member="0"]').value=b;$('[data-template33-member="1"]').value=a;
 await $('#template33Apply').onclick();assert(g.kind==='parallel','reversed mapping refused');
 $('[data-template33-member="0"]').value=a;$('[data-template33-member="1"]').value=b;
 await $('#template33Apply').onclick();
 assert(g.kind==='review'&&g.roles[a].role==='复核员'&&g.roles[a].brief===privateText&&g.roles[b].role==='保留角色','explicit exact order applies only declared fields');
 assert(g.shared==='SYNTH_PRIVATE_GROUP_RULE'&&g.ids.join()===a+','+b&&JSON.stringify(db.accounts)===accounts&&project32Latest(p.items[0]).body===projectText,'template cannot alter account/login/roster/project data');
 const saved=JSON.parse(await call('load')),savedGroup=saved.chats.find(c=>c.id===g.id);
 assert(savedGroup.kind==='review'&&savedGroup.roles[a].role==='复核员','actual C# save after explicit mapping');
 assert(await localCounts()===counts&&copyCount()===0,'template import/export preview performs zero sends and no clipboard write');
 // Remove synthetic private fixture text from the group before subsequent
 // adapter tests. The tests never use any real secret or account information.
 g.shared='';g.roles={};g.kind='parallel';await write();
}
async function product33ResourceCase(x){
 const {dm,a,dmSlot,count,until}=x;
 const holder={};let release,sample;
 const active=dispatch31(a,dmSlot,holder,()=>true,()=>new Promise(resolve=>{release=resolve}));
 assert(typeof release==='function','synthetic active account lock acquired');
 const before=await count(dmSlot);
 try{
   enter(dm);assert(await sendText(dm,'资源排队合成样例'),'real UI queue behind hold');
   await until(()=>dispatch31Stats().queued>0,'resource actual queue');
   const stats=dispatch33Stats(),snap=resource33Snapshot();
   assert(stats.active>=1&&stats.queued>=1&&stats.active<=stats.max&&snap.dispatch.queued===stats.queued&&snap.tasks.total>=1,'local diagnostics observe actual pending dispatch');
   assert(!JSON.stringify(snap).includes(a)&&!JSON.stringify(snap).includes(find(a).name),'aggregate has no account identifier/name');
   navigate('accounts');assert($('#resource33'),'resource UI entry');await $('#resource33').onclick();
   assert($('#resource33Scope')&&$('#resource33Refresh')&&$('#resource33Host')&&$('#popup').textContent.includes('全局发送队列'),'aggregate diagnostic panel shown');
   const real=resource33HostView(await call('resource33'));
   sample={webviews:real.webviews,browserProcesses:real.browserProcesses,browserWorkingSetBytes:real.browserWorkingSetBytes,hostWorkingSetBytes:real.hostWorkingSetBytes,processCoverage:real.processCoverage};
   assert(real.webviews!==null&&real.webviews>=1&&real.hostWorkingSetBytes!==null&&real.hostWorkingSetBytes>0,'actual Host aggregate memory and webview snapshot');
   if(real.processCoverage==='webview2')assert(real.browserProcesses>0&&real.browserWorkingSetBytes!==null&&real.browserWorkingSetBytes>0,'complete WebView2 process sample');
   else assert(real.browserWorkingSetBytes===null,'incomplete coverage explicitly unknown');
   assert($('#resource33Host').textContent.includes('主进程工作集')&&$('#resource33Host').textContent.includes('WebView2'),'host resource coverage is visible');
   await $('#resource33Refresh').onclick();assert(await count(dmSlot)===before,'resource refresh performs no actual send');
   // Actual dialog regression: one controlled stuck read, then a fresh real
   // Host aggregate read. The original late sample cannot paint the retry.
   const resourceCall=call;let probes=0,resolveOld,releaseNew,freshHost;
   const newGate=new Promise(resolve=>{releaseNew=resolve});
   call=(op,args={})=>{
     if(op!=='resource33')return resourceCall(op,args);
     if(++probes===1)return new Promise(resolve=>{resolveOld=resolve});
     return Promise.resolve(resourceCall(op,args)).then(raw=>{freshHost=raw;return newGate.then(()=>raw)});
   };
   try{
     const first=$('#resource33Refresh').onclick();
     await until(()=>probes===1,'stuck aggregate read requested');
     const overlapping=$('#resource33Refresh').onclick();await sleep(40);
     assert(probes===1,'overlapping modal refresh shares its original native probe');
     await Promise.all([first,overlapping]);
     assert(probes===1&&$('#resource33Host').textContent.includes('本次未能取得主机采样'),'timeout shows unknown and never retries automatically');
     const retry=$('#resource33Refresh').onclick();
     await until(()=>probes===2,'explicit retry starts a fresh Host probe');
     const retryBox=$('#resource33Host');
     resolveOld({...real,webviews:999,browserProcesses:999});
     await sleep(45);
     assert(retryBox.textContent.includes('读取中')&&!retryBox.textContent.includes('999'),'late original sample cannot overwrite the pending retry');
     const duplicate=$('#resource33Refresh').onclick();await sleep(40);
     assert(probes===2,'late original result does not detach the new shared probe');
     releaseNew();await Promise.all([retry,duplicate]);
     const shown=$('#resource33Host').textContent,expectedBox=document.createElement('div');
     expectedBox.innerHTML=resource33HostHtml(freshHost);
     assert(probes===2&&resource33HostView(freshHost).webviews!==null&&shown===expectedBox.textContent&&!shown.includes('本次未能取得主机采样'),'new actual Host sample shown exactly, stale sample excluded');
     assert(await count(dmSlot)===before,'timed-out and retried resource diagnostics do not send');
   }finally{releaseNew();resolveOld?.(real);call=resourceCall}
   closePop();enter(dm);await $('#stop').onclick();
   assert(!jobs.has(dm.id)&&dispatch31Stats().queued===0&&await count(dmSlot)===before,'queued actual task cancelled with zero sends, hold still active');
 }finally{release();await active}
 await until(()=>dispatch31Stats().active===0,'resource hold released');
 assert(dispatch31Stats().queued===0&&dispatch33Stats().timing.dropped.samples>=1,'resource timing and cancelled sample recorded');
 return sample;
}
async function product33BrowserManualCase(x){
 const {dm,a,dmSlot,count,until,origin}=x;
 const bm=adapter33Describe(a,dmSlot,false),manual=adapter33Describe(a,dmSlot,true);
 assert(bm.kind==='browser-muse'&&bm.connected&&bm.model==='unknown'&&bm.receipt==='turn-marker'&&bm.readBack==='verified-marker','browser adapter capabilities are honest');
 assert(manual.kind==='manual'&&manual.send==='manual'&&manual.receipt==='human-evidence'&&manual.readBack==='none'&&!manual.connected,'manual adapter metadata distinct');
 const before=await count(dmSlot);
 enter(dm);assert(await sendText(dm,'网页适配器合成样例'),'browser adapter accepted');await idle(dm);
 const p=origin(dm),reply=dm.msgs.find(m=>m.batch===p.id);
 assert(await count(dmSlot)===before+1&&p.receipts[a].outcome==='received'&&reply.turn===p.receipts[a].code,'browser adapter performs one genuine fixture dispatch and marker receipt');
 dm.manual=true;assert(await sendText(dm,'手动适配器合成样例'),'manual task accepted');
 const mp=origin(dm);await until(()=>!!$('#manualReply'),'manual reply UI');
 $('#manualReply').value='合成手工证据';$('#manualReply').dispatchEvent(new Event('input',{bubbles:true}));await $('#accept').onclick();await idle(dm);dm.manual=false;
 const mr=dm.msgs.find(m=>m.batch===mp.id);
 assert(await count(dmSlot)===before+1&&mr.manualEvidence&&mr.status.startsWith('手动录入')&&!mr.turn,'manual adapter never uses browser or formal receipt');
}
async function product33HistoryCase(x){
 const {g,a,b,ga,gb,count,sendLog,origin}=x;
 const marker='SYNTH_RESTRICTED_HISTORY_MARKER',project=project32Project('合成历史范围'),item=project32Item(project,null,'合成引用','仅限批准对象的本地资料',{kind:'manual',label:'合成来源'});
 enter(g);g.kind='parallel';g.mentions=[a];assert(project32Select(g,[{projectId:project.id,projectVersion:1,itemId:item.id,version:1}]),'explicit project scope');
 const priorConfirm=window.confirm;window.confirm=s=>String(s).includes('确认本次引用');
 const n=await count(gb);
 try{
   $('#draft').value=marker;$('#draft').oninput();await $('#send').onclick();await idle(g);
 }finally{window.confirm=priorConfirm}
 const p=origin(g),reply=g.msgs.find(m=>m.batch===p.id);
 assert(p.project32Contexts?.[0]?.recipients.join()===a&&reply.project32Audience?.join()===a&&await count(gb)===n,'actual restricted fixture receipt preserves approved audience');
 const original=history33Performance.enabled,code=uid();
 function prompt(enabled,id,allowed){
   history33Performance.enabled=enabled;
   return promptFor(g,{plan:[id],allowed,pos:0,kind:'only',origin:{id:uid(),text:'新合成问题',epoch:g.epoch}},code)
 }
 try{
   for(const [id,allowed] of [[a,[a]],[b,[b]],[a,[a,b]]]){
     const old=prompt(false,id,allowed),next=prompt(true,id,allowed);
     assert(old===next,'history optimized prompt exactly equals legacy privacy-filtered prompt');
     assert(next.includes(marker)===(id===a&&allowed.length===1),'restricted historic origin never reaches unapproved or mixed audience');
   }
 }finally{history33Performance.enabled=original}
 assert(sendLog.at(-1).id===ga,'scope sends only to approved local fixture');
 const saved=JSON.parse(await call('load')),row=saved.chats.find(c=>c.id===g.id).msgs.find(m=>m.id===reply.id);
 assert(saved.v===3&&row.project32Audience.join()===a,'disk persists exact restricted audience and v3 marker');
}
