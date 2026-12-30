// Local fixture only. No actual site, external provider, credentials or real data.
// Reach the original handlers through the actual 4.0 visible disclosures.
function product32RevealMenu(toggle,menu,action){
 const t=$(toggle),m=$(menu);assert(t&&m&&t.getClientRects().length,'actual menu trigger reachable '+toggle);
 if(m.hidden)t.click();const b=$(action);
 assert(!m.hidden&&b&&!b.disabled&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden','original menu action visible '+action);return b
}
function product32OpenWorkflow(){product32RevealMenu('#workspace40ToolsToggle','#workspace40ToolsMenu','#workflow32').click()}
function product32WorkspaceAction(id){
 if(studioDrawerNarrow()&&!studioDrawerShown())studioDrawerOpen();
 const d=$('#shell40Workspaces'),s=d?.querySelector('summary');assert(s&&s.getClientRects().length,'actual More Workspaces disclosure reachable');
 if(!d.open)d.open=true;const b=$(id);assert(d.open&&b&&!b.disabled&&b.getClientRects().length,'original workspace action visible '+id);return b
}
async function product32Checks(){
 assert(mode==='--product32','product32 mode required');
 await product32CompatChecks();
 await home();
 const [a,b,d]=db.accounts.map(m=>m.id),dm=direct(a);
 assert(a&&b&&d,'synthetic members');
 const g=thread(true,[a,b],'项目样例群'),h=thread(true,[a,d],'无项目样例群');
 g.kind=h.kind='parallel';db.chats.unshift(h,g);
 const originalAccounts=JSON.stringify(db.accounts);
 async function link(c,id){
   enter(c);const k=slot(c,id);
   await openMember(c,id);
   await call('testTab',{id:k,path:'1',write:'1'});
   await call('bind',{id:k});await call('hide');
   assert(linked.has(k),'isolated fixture link');return k
 }
 async function count(k){return Number(JSON.parse(await call('batchFixture',{id:k,scene:'check'})))}
 async function until(pred,label,tries=160){
   for(let i=0;i<tries;i++){if(await pred())return;await sleep(35)}
   throw Error('product32 timeout: '+label)
 }
 const origin=c=>c.msgs.findLast(p=>p.author==='me');
 const taskFor=(c,p)=>db.taskRuntime31?.tasks?.find(t=>t.chatId===c.id&&t.originId===p.id&&t.epoch===p.epoch);
 const dmSlot=await link(dm,a),ga=await link(g,a),gb=await link(g,b),ha=await link(h,a),hd=await link(h,d);
 const allSlots=[dmSlot,ga,gb,ha,hd];
 async function counts(){return JSON.stringify(await Promise.all(allSlots.map(count)))}
 const nativeCall=call,dispatches=[];
 // Capture exact actual submit payloads solely to the local fixture. Nothing
 // in this suite is allowed to call a real external provider.
 call=async function(op,args={}){
   if(op==='providerChat')throw Error('Unexpected external provider in fixture');
   if(op==='page'&&args.action==='send'){
     assert(allSlots.includes(args.id),'fixture-only target');
     dispatches.push({id:args.id,prompt:args.prompt})
   }
   return nativeCall(op,args)
 };
 const nativeConfirm=window.confirm;
 try{
   // Product cases appended after coordination with their UI/API owners.
   await product32ProjectCase({g,h,dm,a,b,d,ga,gb,ha,hd,dmSlot,count,counts,dispatches,origin,taskFor,until,link});
   await product32RoleCase({g,h,dm,a,b,d,counts,originalAccounts});
   await product32ArtifactCase({g,h,dm,a,b,d,ga,gb,dmSlot,count,counts,origin,taskFor,until});
   assert(JSON.stringify(db.accounts)===originalAccounts,'templates do not alter account metadata');
   assert(dispatch31Stats().active===0&&dispatch31Stats().queued===0,'no residual dispatch');
 }finally{call=nativeCall;window.confirm=nativeConfirm}
 endTest('PASS product32 local WebView2 fixture: explicit project context and isolation, existing workflow modes, role templates, local artifact acceptance and persisted sources; compatibility checks');
}
async function product32ProjectCase(x){
 const {g,h,dm,a,b,ga,gb,counts,dispatches,origin,link}=x;
 const selected='SYNTH_PROJECT_SELECTED_V1',revised='SYNTH_PROJECT_SELECTED_V2',excluded='SYNTH_PROJECT_NOT_SELECTED';
 enter(g);assert($('#project32Center'),'project center entry');
 await product32WorkspaceAction('#project32Center').onclick();
 $('#project32Name').value='合成项目空间';await $('#project32Add').onclick();
 const p=db.projects32.projects.at(-1);
 assert(p.versions.length===1&&p.items.length===0,'project saved locally');
 async function addItem(title,body){
   $('#projectNewItem').click();$('#project32Title').value=title;$('#project32Body').value=body;$('#project32Source').value='本地合成样例';
   await $('#project32ItemKeep').onclick();return p.items.at(-1)
 }
 const item=await addItem('选中资料',selected);
 const other=await addItem('排除资料',excluded);
 assert(p.items.length===2&&item.versions.length===1&&other.versions.length===1,'two versioned local items');
 closePop();enter(g);
 function choose(){
   product32RevealMenu('#workspace40MoreToggle','#workspace40HeaderMenu','#more').click();assert($('#project32ScopeMenu'),'scope menu entry');$('#project32ScopeMenu').click();
   const boxes=$$('[data-project-ref]');assert(boxes.length===2,'scope lists both items');
   boxes.forEach((box,i)=>box.checked=i===0);
   $('#projectScopeKeep').click();
   assert(project32Active(g)?.refs.length===1&&$('#project32Pending')?.textContent.includes('1'),'visible one-item pending scope');
 }
 function draft(s){$('#draft').value=s;$('#draft').oninput()}
 const baseline=await counts(),length=g.msgs.length;
 choose();
 // Authorize only the actual named member through the existing mention UI.
 $('#at').click();$('[data-at="'+a+'"]').checked=true;$('[data-at="'+b+'"]').checked=false;$('#pickAt').click();
 draft('显式项目范围样例');
 let confirmations=[];
 window.confirm=s=>{confirmations.push(String(s));return false};
 await $('#send').onclick();
 assert(confirmations.length===1&&confirmations[0].includes(selected)&&!confirmations[0].includes(excluded)&&confirmations[0].includes('实际收件人：'+find(a).name),'exact selected text and actual recipient confirmation');
 assert(await counts()===baseline&&g.msgs.length===length&&project32Active(g),'cancel sends nothing and keeps selection');
 // Change the selected item via UI, invalidating the prior authorization reference.
 project32Open(p);$('#projectItem'+item.id).click();$('#project32Body').value=revised;await $('#project32ItemKeep').onclick();closePop();enter(g);
 assert(item.versions.length===2&&item.versions[0].body===selected,'old item version retained');
 confirmations=[];window.confirm=s=>{confirmations.push(String(s));return true};
 await $('#send').onclick();
 assert(confirmations.length===0&&await counts()===baseline&&g.msgs.length===length,'stale scope blocked before actual send');
 choose();
 await $('#send').onclick();await idle(g);
 const authorized=origin(g);
 const context=authorized.project32Contexts?.at(-1);
 assert(context?.refs.length===1&&context.refs[0].itemId===item.id&&context.refs[0].version===2&&context.recipients.length===1&&context.recipients[0]===a,'persisted authorization references and exact recipients');
 const actual=dispatches.at(-1);
 assert(actual.id===ga&&actual.prompt.includes(revised)&&!actual.prompt.includes(selected)&&!actual.prompt.includes(excluded)&&!project32Active(g),'only freshly authorized material in actual fixture payload; consumed');
 assert(confirmations.length===1&&confirmations[0].includes(revised),'new version explicitly confirmed');
 // No project material enters other conversation contexts by default.
 enter(dm);draft('私聊隔离');await $('#send').onclick();await idle(dm);
 assert(!dispatches.at(-1).prompt.includes(revised)&&!dispatches.at(-1).prompt.includes(excluded)&&!origin(dm).project32Contexts?.length,'no implicit project context in DM');
 enter(h);h.kind='parallel';draft('其他群隔离');await $('#send').onclick();await idle(h);
 const latest=dispatches.slice(-2);
 assert(latest.length===2&&latest.every(q=>!q.prompt.includes(revised)&&!q.prompt.includes(excluded))&&!origin(h).project32Contexts?.length,'other group does not inherit selected material');
 // New topic must invalidate pending selection. Returning to the old topic
 // retains its content but not the unconsumed authorization.
 enter(g);choose();const newOne=newTopic(g,'另一个合成话题',false);
 await switchTopic(g,newOne);
 assert(!project32Active(g)&&!g.msgs.length,'unselected new topic has no project scope');
 const prompt=promptFor(g,{plan:[a],pos:0,kind:'only',origin:{text:'话题隔离'}},uid());
 assert(!prompt.includes(revised)&&!prompt.includes(excluded),'new topic prompt has no implicit project material');
 const previous=g.topics.find(t=>t.msgs.some(m=>m.id===authorized.id));assert(previous,'old topic preserved');
 await switchTopic(g,previous);
 assert(!project32Active(g)&&g.msgs.some(m=>m.id===authorized.id),'return does not revive one-time authorization');
 assert(await link(g,a)===ga&&await link(g,b)===gb,'old local fixture pages reconnected');
 const saved=JSON.parse(await call('load')),savedProject=saved.projects32.projects.find(q=>q.id===p.id);
 const savedOrigin=saved.chats.find(c=>c.id===g.id).msgs.find(m=>m.id===authorized.id);
 assert(savedProject.items[0].versions.length===2&&savedOrigin.project32Contexts[0].refs[0].version===2,'actual C# persistence of project versions and authorization');
  const savedReply=saved.chats.find(c=>c.id===g.id).msgs.find(m=>m.batch===authorized.id&&m.author===a);
  assert(saved.v===3&&savedReply?.project32Audience?.join()===a,'actual C# persistence of privacy schema and precise derived audience');
}
async function product32RoleCase(x){
 const {g,h,a,b,counts,originalAccounts}=x;
 const baseline=await counts(),before=JSON.stringify(g.roles);
 enter(g);
 roles32Panel(g);
 assert($('#popup').textContent.includes('官方网页模型未知'),'role capability is honest declaration only');
 $('#role32Name').value='合成角色模板';$('#role32Role').value='核对员';$('#role32Brief').value='核对合成样例事实';
 await $('#role32Create').onclick();
 assert(JSON.stringify(g.roles)===before,'create does not apply');
 const t=db.roles32.templates.at(-1);
 $('#role32Pick').value=t.id;
 $('[data-role-member="'+a+'"]').checked=true;$('[data-role-member="'+b+'"]').checked=false;
 await $('#role32Preview').onclick();
 assert($('#role32Apply')&&JSON.stringify(g.roles)===before,'preview not application');
 await $('#role32Apply').onclick();closePop();
 assert(g.roles[a].role==='核对员'&&g.roles[a].brief===t.brief&&!g.roles[b],'only selected group member changed');
 assert(JSON.stringify(db.accounts)===originalAccounts,'role template does not modify accounts');
 for(const mode of ['parallel','review','command']){
   enter(g);assert($('#workflow32'),'workflow entry');product32OpenWorkflow();
   assert($$('[data-workflow32-mode]').length===3,'three shortcuts');
   await $('[data-workflow32-mode="'+mode+'"]').onclick();
   assert(g.kind===mode,'shortcut selection saves mode')
 }
 product32OpenWorkflow();$('#workflow32Advanced').click();const advanced=$('#v4GroupAdvanced');assert(advanced&&advanced.getClientRects().length,'full group advanced disclosure reachable');if(advanced.getAttribute('aria-expanded')!=='true')advanced.click();assert($('#kind').getClientRects().length,'all legacy modes physically reachable');
 assert($('#kind')&&Array.from($('#kind').options,x=>x.value).sort().join()===Object.keys(kinds).sort().join()&&Object.keys(kinds).length===11,'all eleven legacy modes remain selectable');
 closePop();product32OpenWorkflow();$('#workflow32Name').value='合成协作模板';await $('#workflow32Save').onclick();
 const w=db.workflows32.templates.at(-1);
 assert(w.mode==='command'&&w.members.join()===g.ids.join(),'template records explicit roster and mode');
 closePop();product32OpenWorkflow();await $('[data-workflow32-mode="parallel"]').onclick();
 assert(g.kind==='parallel','change mode without dispatch');
 product32OpenWorkflow();$('[data-workflow32-apply="'+w.id+'"]').click();
 assert($('#workflow32Apply')&&g.kind==='parallel','preview does not apply');
 await $('#workflow32Apply').onclick();assert(g.kind==='command','explicit apply changes current group setting');
 enter(h);product32OpenWorkflow();
 assert($('[data-workflow32-apply="'+w.id+'"]').disabled,'mismatched roster cannot apply template');
 closePop();enter(g);product32OpenWorkflow();await $('[data-workflow32-mode="parallel"]').onclick();
 assert(JSON.stringify(db.accounts)===originalAccounts&&await counts()===baseline,'no send or account change from role and workflow actions');
 const saved=JSON.parse(await call('load'));
 assert(saved.roles32.templates.some(v=>v.id===t.id)&&saved.workflows32.templates.some(v=>v.id===w.id),'actual C# persistence of templates');
}
async function product32ArtifactCase(x){
 const {g,dm,a,b,ga,gb,dmSlot,count,counts,origin,taskFor,until}=x;
 // Existing actual project-authorized run creates a source preview only.
 const scoped=g.msgs.find(m=>m.author==='me'&&m.project32Contexts?.length);
 const scopedTask=taskFor(g,scoped),scopedRun=scopedTask.runs.at(-1);
 const initial=db.artifacts32.items.length,baseline=await counts();
 const projectPreview=artifact32FromRun(scopedTask,scopedRun);
 assert(projectPreview.contextRefs.length===1&&projectPreview.contextRefs[0].version===2&&projectPreview.contextRefs[0].recipients.join()===a,'project authorization source preserved in artifact preview');
 assert(db.artifacts32.items.length===initial&&await counts()===baseline,'preview does not auto-save or dispatch');
 closePop();
 // Real partial run: member b has a fixture draft; member a can respond.
 enter(g);g.kind='parallel';await call('batchFixture',{id:gb,scene:'draft'});
 const beforeA=await count(ga),beforeB=await count(gb);
 assert(await sendText(g,'合成部分成果',{plan:[a,b],kind:'parallel'}),'partial run accepted');await idle(g);
 const partial=origin(g),t=taskFor(g,partial),run=t.runs.at(-1);
 assert(await count(ga)===beforeA+1&&await count(gb)===beforeB,'one verified fixture send, blocked member never sent');
 assert(run.state==='partial'&&partial.partial,'partial state retained');
 const afterPartial=await counts();
 const preview=artifact32FromRun(t,run),outputs=preview.steps.flatMap(s=>s.attempts.flatMap(q=>q.outputs));
 const risks=artifact32Audit(db,preview);
 assert(preview.runState==='partial'&&outputs.length===1&&outputs[0].availability==='verified'&&g.msgs.some(m=>m.id===outputs[0].replyId&&m.batch===partial.id),'only verified actual source output');
 assert(risks.risks.length&&risks.sourceAvailable&&preview.steps.some(s=>s.accountId===b&&!s.attempts.some(q=>q.delivery==='received')),'partial and missing source warning');
 assert(db.artifacts32.items.length===initial,'unsaved partial preview');
 $('#artifact32Conclusion').value='合成结论，部分成员未返回';
 $('#artifact32Disputes').value='需核对未返回成员';
 $('#artifact32Next').value='本机继续验证';
 await $('#artifact32Accept').onclick();
 const accepted=db.artifacts32.items.at(-1);
 assert(db.artifacts32.items.length===initial+1&&accepted.status==='accepted'&&accepted.runState==='partial'&&artifact32Audit(db,accepted).risks.length,'explicit local adoption retains partial warnings');
 assert(await counts()===afterPartial,'acceptance does not send');
 // Plaintext export preview is explicit and never writes a file or sends.
 $('#artifact32ExportPreview').click();
 assert($('#artifact32PlainPreview')?.value.includes('合成结论')&&$('#artifact32PlainPreview').value.includes('未完成及来源风险'),'export preview includes explicit text and risk');
 assert(db.artifacts32.items.length===initial+1&&await counts()===afterPartial,'export preview local only');closePop();
 // Separate real manual workflow: user enters an answer; no native send.
 enter(dm);dm.manual=true;
 const beforeManual=await count(dmSlot);
 assert(await sendText(dm,'手动合成问题'),'manual task started');
 const manual=origin(dm);
 await until(()=>!!$('#manualReply'),'manual input ready');
 $('#manualReply').value='手工样例正文';$('#manualReply').dispatchEvent(new Event('input',{bubbles:true}));
 await $('#accept').onclick();await idle(dm);dm.manual=false;
 assert(await count(dmSlot)===beforeManual,'manual input did not send');
 const mt=taskFor(dm,manual),mr=mt.runs.at(-1),manualPreview=artifact32FromRun(mt,mr);
 const manualOutputs=manualPreview.steps.flatMap(s=>s.attempts.flatMap(q=>q.outputs));
 assert(manualOutputs.length===1&&manualOutputs[0].kind==='manual'&&manualOutputs[0].availability==='manual'&&manualOutputs[0].text==='手工样例正文','manual source distinct from verified send');
 assert(artifact32Audit(db,manualPreview).risks.some(s=>s.includes('手动')||s.includes('手工')),'manual risk retained');
 await $('#artifact32Save').onclick();await until(()=>db.artifacts32.items.length===initial+2,'manual draft saved');
 const manualCard=db.artifacts32.items.at(-1);assert(manualCard.status==='draft');
 assert(await count(dmSlot)===beforeManual,'manual artifact draft does not send');closePop();
 await write();
 const saved=JSON.parse(await call('load'));
 const acceptedAgain=saved.artifacts32.items.find(v=>v.id===accepted.id),manualAgain=saved.artifacts32.items.find(v=>v.id===manualCard.id);
 assert(acceptedAgain.status==='accepted'&&acceptedAgain.steps.flatMap(s=>s.attempts.flatMap(q=>q.outputs)).some(o=>o.availability==='verified')&&manualAgain.status==='draft','actual C# persistence of accepted source and manual draft');
 enter(dm);assert($('#artifact32Center'),'artifact center entry');product32WorkspaceAction('#artifact32Center').click();
 assert($$('[data-artifact32-open]').length===initial+2,'artifact center shows saved cards only');closePop();
}

