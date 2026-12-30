// Native Windows/WebView2 integration with isolated fake route IDs. No real website calls.
async function side403Checks(){
 const info=await call('init');assert(mode==='--side403'&&info.version==='4.1.1','side403 version/mode');
 await home();db.prefs.autoOpen=false;db.prefs.autoLink=false;
 const [a,b]=db.accounts,main=direct(a.id);assert(main,'synthetic main');
 main.draft='SYNTH_MAIN_DRAFT';message(main,'me','SYNTH_MAIN_HISTORY');
 const snap=()=>JSON.stringify({id:main.id,msgs:main.msgs,draft:main.draft});
 const original=snap(),rows=()=>privateSessions(db,a.id),native=call;
 const inspect=id=>native('private3415Inspect',{id});
 const until=async(pred,label)=>{for(let i=0;i<500;i++){if(await pred())return;await sleep(40)}throw Error(label)};
 enter(main);await openMember(main,a.id);await native('testTab',{id:a.id,path:'1',write:'1'});await native('hide');
 let mainDenied=false;try{await native('autoBind',{id:a.id})}catch{mainDenied=true}
 assert(mainDenied&&!linked.has(a.id),'main generic autoBind remains denied');
 await native('testFixtureBind',{id:a.id});await native('hide');await until(()=>linked.has(a.id),'main manual fixture binding');
 const origNative=await inspect(a.id);
 async function mainIntact(){const p=await inspect(a.id);assert(snap()===original&&p.bound&&p.bindingVersion===origNative.bindingVersion&&p.viewGeneration===origNative.viewGeneration&&p.sends===0,'main history/draft/native binding intact')}
 async function launch(scene,success){
   enter(main);await native('private3415Fixture',{scene});
   const n=rows().length,started=startPrivateSession(a.id);
   await started;await until(()=>!private402Requested(),'side403 create settled '+scene);
   if(!success){assert(rows().length===n,scene+' failed without local row');const bad=await inspect('');assert(!bad.viewExists&&!bad.bound&&bad.sends===0,scene+' no binding or send');await mainIntact();return null}
   assert(rows().length===n+1,scene+' exactly one local row');
   const c=rows().at(-1),q=await inspect(c.id);
   assert(c.privateSession&&!c.group&&c.ids[0]===a.id&&c.msgs.length===0&&!c.draft&&!c.attachment&&linked.has(c.id)&&current()===c,scene+' blank independently bound local side');
   assert(q.bound&&q.distinctFromMain&&q.owner===a.id&&q.pathIsSideNew&&q.privateSideNew&&!q.sideAllocated&&q.clicks===1&&q.sends===0&&!q.hasDraft&&!q.hasHistory,scene+' one compose /thread/new; no first send/old content');
   if(scene==='side403-menu')assert(q.menuClicks===1,'menu path exactly one switcher and one compose');
   await mainIntact();return c
 }
 const child=await launch('side403-normal',true);
 // Native rejects attachment before first side allocation; local fixture attachment remains.
 const attachment=await native('fixtureFile');let fileBlocked=false;try{await native('attach',{id:child.id,key:attachment.key,name:attachment.name})}catch{fileBlocked=true}
 assert(fileBlocked,'first text-only allocation guard');
 const second=await launch('side403-menu',true);assert(second.id!==child.id,'second distinct blank side');
 const secondBefore=await inspect(second.id);
 async function doSend(c,code,expect,delayed=false){
   const prompt='SYNTH_SIDE_PROMPT '+code+' reply first RT'+code+' last END'+code;
   await native('page',{id:c.id,action:'check'});
   await native('page',{id:c.id,action:'fill',code,prompt});
   let sent=false;try{const result=await native('page',{id:c.id,action:'send',code,prompt});sent=result.attempted===true}catch{}
   if(expect)assert(sent,'first user-intended fixture send acknowledged');
   if(!expect){
      let resolved=false;try{for(let i=0;i<15;i++){const r=await native('page',{id:c.id,action:'read',code});if(r.text){resolved=true;break}await sleep(100)}}catch{}
      assert(!resolved,'unsafe route/marker never accepts reply');const q=await inspect(c.id);assert(!q.sideAllocated&&q.sideAttempted,'no server allocation without exact proof');
      try{await native('page',{id:c.id,action:'ack',code})}catch{}
      return;
   }
   if(delayed){
     await sleep(6800);const beforeAck=await inspect(c.id);assert(beforeAck.pathIsSideNew&&!beforeAck.sideAllocated&&beforeAck.bound,'long valid pending first send still on side-new');
     const ack=await native('page',{id:c.id,action:'ack',code});assert(ack.cleared===true&&(await inspect(c.id)).bound,'6-8s read-only outgoing ACK keeps side pending');
     await sleep(2600);const pendingReply=await native('page',{id:c.id,action:'read',code});assert(pendingReply.waiting&&!pendingReply.text&&(await inspect(c.id)).sideAllocated,'exact witnessed route adopted before delayed assistant reply');
     const afterAllocationAck=await native('page',{id:c.id,action:'ack',code});assert(afterAllocationAck.cleared===true,'first ACK after allocation still read-only');
   }
   let result;await until(async()=>{result=await native('page',{id:c.id,action:'read',code});return typeof result.text==='string'},'side403 valid reply');
   assert(result.text==='SYNTH_SIDE_REPLY','exact marked reply only');
   const q=await inspect(c.id);assert(q.pathIsSideId&&q.sideAllocated&&q.bound&&q.sends>=1,'actual native allocated side identity retained');
 }
 await doSend(child,'ABCDEF123456',true);
 const allocated=await inspect(child.id);assert(allocated.sends===1,'exactly one first send');
 const other=await inspect(second.id);assert(other.bound&&other.pathIsSideNew&&!other.sideAllocated&&other.sends===0&&other.bindingVersion===secondBefore.bindingVersion,'same-account other blank sibling untouched');
 await doSend(child,'ABCDEF123457',true);assert((await inspect(child.id)).sends===2,'subsequent legitimate send only');
 for(const negative of ['side403-root-redirect','side403-old-history','side403-draft','side403-ambiguous'])await launch(negative,false);
 const invalid=await launch('side403-invalid-id',true);await doSend(invalid,'ABCDEF123458',false);
 const missing=await launch('side403-no-marker',true);await doSend(missing,'ABCDEF123459',false);
 const full=await launch('side403-full-nav',true);await doSend(full,'ABCDEF12345A',false);
 const postOnly=await launch('side403-post-only',true);await doSend(postOnly,'ABCDEF12345B',false);
 const delayed=await launch('side403-delayed',true);await doSend(delayed,'ABCDEF12345C',true,true);assert((await inspect(delayed.id)).sends===1,'delayed route and reply never trigger resending');
 await mainIntact();endTest('PASS side403 actual native: one compose /thread/new, independent child and main, first text allocation proof, second send, root redirect/history/draft/ambiguous/full navigation/missing marker refused, no automatic resend')
}