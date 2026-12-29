// --quota344 only: native synthetic bindings and live same-document proof, never real accounts.
async function quota344UiChecks(){
 const init=await call('init');assert(mode==='--quota344'&&init.version==='3.4.15','3.4.7 isolated proof');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b,c]=db.accounts,aid=a.id,bid=b.id,cid=c.id;a.name=b.name='同名隔离账号';
 const native=call,seen=[];let firstShot=false;const card=x=>$('#main [data-quota341-key="'+x.id+'"]');
 const shot=async screen=>{await sleep(100);await native('quota344Capture',{screen})};
 const open=async x=>{await openMember(direct(x.id),x.id);await native('testTab',{id:x.id,path:'1'});const p=await native('prepare',{id:x.id,profile:x.id});assert(p.area==='editor','actual fixture editor ready');await native('testFixtureBind',{id:x.id,automatic:'1'})};
 const perturb=(x,scene,peer)=>native('quota344PerturbFixture',{id:x.id,scene,peer});
 const neg=async(account,slot,reason)=>{const q=await native('quota343Auto',{id:account.id,slot:slot.id,trigger:'startup'});assert(q.status!=='ok'&&q.attempted===false&&q.reason===reason&&!('value' in q),'preflight rejected '+reason)};
 call=async(op,args={})=>{
  if(op==='quota343Auto'){
    seen.push({id:args.id,trigger:args.trigger});
    if(!firstShot&&args.id===aid){firstShot=true;await native('quota344Capture',{screen:'proof'});}
    return native(op,{...args,case:args.id===cid?'remaining':undefined});
  }
  return native(op,args);
 };
 try{
   quota342Pending=true;
   for(const x of [a,b,c])await open(x);
   assert(linked.has(aid)&&linked.has(bid)&&linked.has(cid),'actual native bind events');
   await neg(b,a,'owner-mismatch');await perturb(a,'owner-change',bid);await neg(b,a,'profile-mismatch');await perturb(a,'owner-restore');
   await perturb(b,'form-area');await neg(b,b,'area-blocked');await perturb(b,'stale-area');
   await perturb(b,'login');await perturb(b,'stale-area');await neg(b,b,'login-visible');await perturb(b,'clear-login');
   await perturb(b,'source-change');await neg(b,b,'source-changed');await perturb(b,'source-restore');
   await perturb(b,'marker-missing');
   const stale=await perturb(a,'stale-area');assert(stale.bound&&stale.area==='page','actual token retained with stale Area cache');
   await native('batchFixture',{id:aid,scene:'draft'});await native('hide');navigate('accounts');
   const old=await native('quota342ExistingFixture',{id:aid});assert(old.bound&&old.draft&&old.profile==='Muse_'+aid,'old draft/slot/profile');
   quota342Pending=false;
   for(let i=0;i<220&&(quota343Queued.size||quota343Running||!a.quota343Attempt||!b.quota343Attempt);i++)await sleep(100);
   assert(a.quota342?.value===3&&a.quota343Attempt?.status==='ok'&&card(a).textContent.includes('97%'),'stale Area no longer blocks live editor proof and actual fixture read');
   assert(!b.quota342&&b.quota343Attempt?.reason==='marker-missing'&&b.quota343Attempt.attempted===false,'same-name peer marker missing, no website read or write');
   assert(JSON.stringify(old)===JSON.stringify(await native('quota342ExistingFixture',{id:aid})),'original draft, tab, owner, step unchanged');
   assert(quota343StartupUsed===1&&!c.quota342,'local rejection did not consume actual budget');
   const h1=await native('quota343HealthFixture');
   assert(h1.attempts.filter(x=>x.trigger==='startup'&&x.attempted).length===1&&h1.attempts.some(x=>x.validated&&x.cacheCommitted),'actual validated + committed receipt');
   await shot('official');manageAccount(b);assert($('#quota343Status').textContent.includes('未访问官网用量页'),'durable local failure reason');await shot('failure');
   navigate('accounts');await native('testFixtureBind',{id:cid,automatic:'1'});
   for(let i=0;i<180&&(quota343Queued.size||quota343Running||!c.quota343Attempt);i++)await sleep(100);
   assert(c.quota342?.kind==='remainingPct'&&c.quota342.value===12&&quota343StartupUsed===2,'remaining actual startup visit assigned to valid slot');
   const h2=await native('quota343HealthFixture');
   assert(h2.attempts.filter(x=>x.trigger==='startup'&&x.attempted).length===2,'native actual startup cap two');
   for(const reason of ['owner-mismatch','profile-mismatch','area-blocked','login-visible','source-changed','marker-missing'])assert(h2.attempts.some(x=>!x.attempted&&!x.validated&&x.reason===reason),'anonymous preflight reason '+reason);
   await perturb(b,'token-missing');await neg(b,b,'token-missing');assert(!b.quota342,'disconnected account unchanged');
   // A later real explicit bind is permitted; revoking it during an independent read never commits a value.
   quota342Pending=true;await native('bind',{id:bid});
   const pending=native('quota343Auto',{id:bid,slot:bid,trigger:'bind',case:'no-menu'});await sleep(850);await perturb(b,'token-missing');
   const stopped=await pending;assert(stopped.status!=='ok'&&!('value' in stopped),'revoked current binding stops reader');quota342Pending=false;
   const saved=JSON.parse(await native('load'));
   assert(saved.accounts.find(x=>x.id===aid)?.quota342?.value===3&&!saved.accounts.find(x=>x.id===bid)?.quota342&&saved.accounts.find(x=>x.id===cid)?.quota342?.value===12,'actual storage isolated by ID, not nickname');
 }finally{quota342Pending=false;call=native}
 endTest('PASS quota344 actual native bound proof, stale Area accepted only with live marker/editor, same-name distinct profiles, zero website access for owner/profile/marker/login/source/token local rejects, actual budget retained, revoked read stops, original draft unchanged, validated and cache committed.');
}