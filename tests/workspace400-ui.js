// 4.0 workspace acceptance in isolated Windows WebView2, synthetic accounts only.
async function workspace400Checks(){
 const info=await call('init');assert(mode==='--workspace400'&&info.version==='4.0.0','isolated workspace 4.0');
 await home();db.prefs.autoOpen=false;
 const a=db.accounts[0],b=db.accounts[1],dm=direct(a.id);assert(a&&b&&dm,'synth accounts');
 const native=call,unexpected=[];
 call=async(op,args={})=>{
   if(/^(providerChat|page|open|bind|autoBind|login|checkReply|send|privateSessionPrepare|quota\d+(Read|Refresh|Auto))$/.test(op)){
     unexpected.push(op);throw Error('Unapproved external operation '+op)
   }
   return native(op,args)
 };
 const vis=e=>!!e&&e.isConnected&&!e.closest('[hidden],[inert]')&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility!=='hidden';
 const fit=label=>assert(document.documentElement.scrollWidth<=innerWidth+1,label+' horizontal viewport fit');
 const hit=e=>{if(!vis(e)||e.disabled)return false;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(e===document.elementFromPoint(x,y)||e.contains(document.elementFromPoint(x,y)))};
 const click=async(e,label)=>{
   assert(e,label+' present');e.scrollIntoView({block:'nearest'});await sleep(70);assert(hit(e),label+' visible and hittable');
   const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   for(const stage of ['mouseMoved','mousePressed','mouseReleased'])await native('ui341Pointer',{stage,x,y});
   await sleep(70)
 };
 const key=async k=>{await native('ui3416Key',{key:k,stage:'keyDown'});await native('ui3416Key',{key:k,stage:'keyUp'});await sleep(45)};
 const resize=async preset=>{await native('ui3416Resize',{preset});await sleep(250)};
 const shot=async screen=>{await sleep(100);await native('ui3416Capture',{screen})};
 const detail=()=>$('#workspace40DetailsToggle'),plus=()=>$('#workspace40ToolsToggle'),more=()=>$('#workspace40MoreToggle'),inspector=()=>$('#studioInspector');
 const before=()=>JSON.stringify({draft:dm.draft,msgs:dm.msgs,slot:slot(dm,a.id),ids:dm.ids});
 try{
   a.quota347={source:'official-subscription',account:a.id,kind:'usedPct',value:37.5,period:'week',at:Date.now(),resetAt:Date.now()+604800000,extraUsedPct:0,extraTokenText:'剩余 10 亿个词元',extraNoExpiry:true};
   b.quota341={source:'manual',kind:'remainingPct',value:25,period:'week',at:Date.now(),resetAt:null};
   dm.draft='合成草稿 · 保持在原会话';
   message(dm,'me','合成主聊天消息');
   await resize('review');enter(dm);await sleep(90);
   assert(Math.abs(innerWidth-1366)<=12&&Math.abs(innerHeight-768)<=15,'exact review-size logical viewport');
   assert(inspector().hidden&&detail().getAttribute('aria-expanded')==='false'&&vis($('#draft'))&&vis($('#send')),'default chat-first detail collapsed');
   assert(vis(more())&&vis(plus())&&vis($('#studioPrivateNew')),'small primary header and one composer disclosure');
   const wide=$('#studioThread').getBoundingClientRect().width,unchanged=before();
   await shot('workspace-wide');
   await click(detail(),'wide details');
   assert(vis(inspector())&&detail().getAttribute('aria-expanded')==='true'&&$('#studioThread').getBoundingClientRect().width<wide-220,'right panel opens only on demand, real conversation gains width when folded');
   assert(vis($('#studioQuotaQuerySide'))&&$('#studioQuotaSide').querySelectorAll('[data-quota3412-block]').length===2,'existing explicit query and both independent quota sections');
   const quota=$('#studioQuotaSide').textContent;
   assert(quota.includes('37.5%')&&quota.includes('62.5%')&&quota.includes('剩余 10 亿个词元')&&quota.includes('从不过期')&&quota.includes('重置')&&$('#studioQuotaSide [data-quota3412-block="extra"] progress')?.value===0,'exact synthetic known weekly/extra/reset values unchanged: '+quota);
   assert(vis($('#studioTasksSide'))||!!$('#studioTasksSide'),'existing task board still in detail scroll');
   assert(document.activeElement===$('#workspace40DetailsClose'),'detail focus goes to visible close');
   await shot('chat-detail');
   await key('Escape');assert(inspector().hidden&&document.activeElement===detail()&&Math.abs($('#studioThread').getBoundingClientRect().width-wide)<4,'Escape collapses details, returns focus and exact width');
   assert(before()===unchanged,'detail toggle preserves chat state and draft');
   await click(more(),'more menu');
   assert(!$('#workspace40HeaderMenu').hidden&&vis($('#connect'))&&$('#connect').title.includes('手动'),'same actual manual attach action retained');
   await key('End');assert(document.activeElement===$('#more'),'keyboard traverses menu to original last command');
   await key('Escape');assert($('#workspace40HeaderMenu').hidden&&document.activeElement===more(),'keyboard closes header menu and restores trigger');
   await click(more(),'more for task');await click($('#studioTasksTop'),'original task board');assert($('#popup').open&&$('#popup').textContent.includes('任务看板'),'actual legacy task board works from menu');closePop();
   await click(plus(),'wide composer plus');
   for(const id of ['attach','lib','studioProjectScope'])assert(vis($('#'+id)),'actual '+id+' reachable in + menu');
   await shot('menu');await key('Escape');assert($('#workspace40ToolsMenu').hidden&&document.activeElement===plus(),'plus Escape focus');
   for(const preset of ['390','320']){
     await resize(preset);enter(dm);await sleep(70);assert(Math.abs(innerWidth-Number(preset))<=3,'actual narrow CSS width '+preset);
     assert(inspector().hidden&&vis($('#draft'))&&hit($('#send'))&&hit(detail())&&hit(plus())&&hit(more()),preset+' default narrow controls valid');
     fit(preset);await click(detail(),preset+' details');
     assert(vis(inspector())&&!vis($('#studioThread'))&&hit($('#workspace40DetailsClose'))&&hit($('#studioQuotaQuerySide')),preset+' inline detail visible without background keyboard targets');
     assert(['37.5%','62.5%','剩余 10 亿个词元','从不过期','重置'].every(x=>$('#studioQuotaSide').textContent.includes(x)),preset+' exact same quota cache, no new query');
     if(preset==='320')await shot('narrow');
     await click($('#workspace40DetailsClose'),preset+' details close');
     assert(inspector().hidden&&vis($('#draft'))&&document.activeElement===detail(),preset+' focus restoration');
     await click(plus(),preset+' +');
     for(const id of ['attach','lib','studioProjectScope']){const e=$('#'+id);e.scrollIntoView({block:'nearest'});assert(hit(e),preset+' hit '+id)}
     await click($('#studioProjectScope'),preset+' actual project scope');assert($('#popup').open&&!$('#popup').classList.contains('studio-anchored'),preset+' scope opens original full safe dialog');closePop();
     await click(more(),preset+' more');$('#studioQuotaTop').scrollIntoView({block:'nearest'});
     await click($('#studioQuotaTop'),preset+' legacy cached quota modal');assert($('#popup').open&&$('#studioQuotaModal')&&$('#studioQuotaModal').textContent.includes('37.5%'),preset+' optional quota modal retained');closePop();
     assert(before()===unchanged,preset+' unchanged draft/history/binding');fit(preset)
   }
   const group=thread(true,[a.id,b.id],'合成群工作台');db.chats.push(group);group.draft='群聊独立草稿';enter(group);
   assert(inspector().hidden&&vis($('#mode'))&&vis($('#at')),'group has same default folded workspace and primary collaboration controls');
   await click(plus(),'group +');assert(vis($('#workflow32')),'existing workflow in group menu');await key('Escape');
   await click(detail(),'group details');
   assert($$('#studioQuotaSide [data-studio-quota-account]').map(x=>x.dataset.studioQuotaAccount).sort().join(',')===[a.id,b.id].sort().join(','),'group quota only selected account members');
   enter(dm);assert(inspector().hidden&&$('#draft').value===dm.draft&&group.draft==='群聊独立草稿'&&before()===unchanged,'switch resets panel and keeps independent drafts');
   assert(unexpected.length===0,'zero real sends, login, page/open, binding or quota read calls');
 }finally{call=native}
 endTest('PASS workspace400: review 1366x768 plus 390/320; native pointer and keyboard; chat-first collapsed details with explicit dual cache/query, menu legacy actions, strict focus, draft and account isolation; zero external operations.')
}
