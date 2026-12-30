// Actual isolated Windows WebView2: normal top-level /thread/new, without menu or compose clicks.
async function direct404Checks(){
 const info=await call('init');assert(mode==='--direct404'&&info.version==='4.1.2','direct404 isolated version/mode');
 await home();db.prefs.autoOpen=false;db.prefs.autoLink=false;
 const [a]=db.accounts,main=direct(a.id);assert(main,'isolated main');
 main.draft='SYNTH_MAIN_DRAFT';message(main,'me','SYNTH_MAIN_HISTORY');
 const snap=()=>JSON.stringify({id:main.id,msgs:main.msgs,draft:main.draft}),original=snap(),rows=()=>privateSessions(db,a.id);
 const native=call,inspect=id=>native('private3415Inspect',{id});
 const until=async(pred,label)=>{for(let i=0;i<1000;i++){if(await pred())return;await sleep(50)}throw Error(label)};
 enter(main);await openMember(main,a.id);await native('testTab',{id:a.id,path:'1',write:'1'});await native('hide');
 await native('testFixtureBind',{id:a.id});await native('hide');await until(()=>linked.has(a.id),'main fixture binding');
 const origNative=await inspect(a.id);
 async function mainIntact(){const q=await inspect(a.id);assert(snap()===original&&q.bound&&q.bindingVersion===origNative.bindingVersion&&q.viewGeneration===origNative.viewGeneration&&q.sends===0,'original main intact')}
 async function launch(scene,success){
   enter(main);await native('private3415Fixture',{scene});
   const n=rows().length,start=Date.now();
   await startPrivateSession(a.id);await until(()=>!private402Requested(),'direct route settled');
   if(!success){assert(rows().length===n,scene+' no new local row');let q=await inspect('');assert(!q.viewExists&&!q.bound&&q.sends===0&&q.clicks===0&&q.menuClicks===0,scene+' no click/send/binding');await mainIntact();return null;}
   assert(Date.now()-start>=18000,scene+' actual native hydration observation elapsed');
   assert(rows().length===n+1,scene+' exactly one local row');const c=rows().at(-1),q=await inspect(c.id);
   assert(c.privateSession&&!c.group&&c.ids[0]===a.id&&!c.msgs.length&&!c.draft&&!c.attachment&&linked.has(c.id)&&current()===c,scene+' blank independently connected');
   assert(q.bound&&q.distinctFromMain&&q.privateSideNew&&!q.sideAllocated&&q.pathIsSideNew&&!q.hasHistory&&!q.hasDraft&&q.clicks===0&&q.menuClicks===0&&q.created===0&&q.sends===0,scene+' exact direct page no compose/menu/send');
   await mainIntact();return c;
 }
 const c=await launch('direct404-normal',true);
 const sibling=await launch('direct404-hydrate',true);assert(sibling.id!==c.id,'separate blank sibling');
 for(const scene of ['direct404-root-redirect','direct404-old-history','direct404-late-history','direct404-draft','direct404-ambiguous'])await launch(scene,false);
 const code='ABCDEF123456',prompt='SYNTH_SIDE_PROMPT '+code+' reply first RT'+code+' last END'+code;
 await native('page',{id:c.id,action:'check'});await native('page',{id:c.id,action:'fill',code,prompt});
 const sent=await native('page',{id:c.id,action:'send',code,prompt});assert(sent.attempted===true,'one real user-intended synthetic first send');
 let reply;await until(async()=>{reply=await native('page',{id:c.id,action:'read',code});return typeof reply.text==='string'},'direct first allocation');
 assert(reply.text==='SYNTH_SIDE_REPLY','exact marked reply');
 const q=await inspect(c.id),peer=await inspect(sibling.id);assert(q.pathIsSideId&&q.sideAllocated&&q.bound&&q.sends===1,'native allocated UUID exactly once');
 assert(peer.bound&&peer.pathIsSideNew&&!peer.sideAllocated&&peer.sends===0,'independent sibling untouched');
 await mainIntact();endTest('PASS direct404 actual native: direct top-level navigation, stable hydration, no compose/menu click, distinct blank side, redirect/history/draft/ambiguous blocked, first legitimate send allocated');
}