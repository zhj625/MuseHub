// --quota343 only: exercise real native bind events, not direct JS queue injection.
async function quota343UiChecks(){
 const init=await call('init');assert(mode==='--quota343'&&init.version==='3.4.16','3.4.3 isolated automatic reader mode');
 await home();await call('ui340Resize',{preset:'wide'});navigate('accounts');
 const [a,b,c]=db.accounts,card=x=>$('#main [data-quota341-key="'+x.id+'"]');
 assert(card(c).textContent.includes('待确认接入后自动读取'),'not connected account explains missing allowance without numeric claim');
 const shot=async screen=>{await sleep(120);await call('quota343Capture',{screen})};
 const open=async account=>{
   await openMember(direct(account.id),account.id);await call('testTab',{id:account.id,path:'1'});
   const p=await call('prepare',{id:account.id,profile:account.id});
   assert(p.area==='editor','synthetic native editor ready');
 };
 const native=call,ops=[];
 call=async(op,args={})=>{
   if(op==='quota343Auto'){ops.push({id:args.id,trigger:args.trigger});return native(op,{...args,case:args.id===b.id?'auth':undefined})}
   return native(op,args);
 };
 try{
   // Hold the local quota worker busy while native auto-bind events arrive. No fake linked flag or queue call.
   quota342Pending=true;
   for(const x of [a,b,c]){await open(x);await call('testFixtureBind',{id:x.id,automatic:'1'});}
   await call('batchFixture',{id:a.id,scene:'draft'});
   await call('hide');navigate('accounts');
   assert(linked.has(a.id)&&linked.has(b.id)&&linked.has(c.id),'actual host binding applied');
   assert(card(a).textContent.includes('等空闲读取')&&card(b).textContent.includes('等空闲读取')&&card(c).textContent.includes('可手动读取'),'two startup accounts queued, third capped');
   assert(!ops.length,'no read while worker busy');
   await shot('queued');const original=await call('quota342ExistingFixture',{id:a.id});assert(original.bound&&original.draft,'old synthetic draft intact before auto');
   quota342Pending=false;
   for(let i=0;i<180&&(quota343Queued.size||quota343Running||!a.quota343Attempt||!b.quota343Attempt);i++)await sleep(100);
   assert(!quota343Queued.size&&!quota343Running&&ops.length===2&&ops.every(x=>x.trigger==='startup'),'only two native automatic reads, serial');
   assert(a.quota342?.kind==='usedPct'&&a.quota342.value===3&&a.quota342.period==='week'&&a.quota342.resetAt===null,'public Free plan visible same-row actual browser fixture');
   assert(a.quota343Attempt?.status==='ok'&&card(a).textContent.includes('97%'),'actual quota committed and visible');
   assert(!b.quota342&&b.quota343Attempt?.status==='auth'&&card(b).textContent.includes('需登录或验证')&&card(b).textContent.includes('尝试'),'real failure durable and visible, no number invented');
   assert(!c.quota343Attempt&&!c.quota342,'cap did not query third account');
   assert(JSON.stringify(original)===JSON.stringify(await call('quota342ExistingFixture',{id:a.id})),'automatic independent window did not modify original bound draft, selected page, tabs or owner');
   const persisted=JSON.parse(await call('load'));
   assert(persisted.accounts.find(x=>x.id===a.id)?.quota342?.value===3&&persisted.accounts.find(x=>x.id===b.id)?.quota343Attempt?.status==='auth','successful cache and failure reason persisted');
   let health=await call('quota343HealthFixture');
   const startup=health.attempts.filter(x=>x.trigger==='startup'&&x.attempted);
   assert(health.mode==='fixture'&&startup.length===2&&startup.some(x=>x.validated&&x.cacheCommitted&&x.metricKind==='usedPct')&&startup.some(x=>!x.validated&&x.reason==='auth'),'anonymous native validation and JS cache commit tracked separately');
   assert(health.attempts.every(x=>Object.keys(x).every(k=>['ordinal','timestamp','trigger','attempted','phase','result','reason','metricKind','validated','cacheCommitted','cacheResult'].includes(k))),'health contains only safe enums/timestamps');
   await shot('official');manageAccount(b);assert($('#quota343Status').textContent.includes('最近尝试'),'account failure detail includes actual last try');await shot('failed');
   const before=ops.length,failedAt=b.quota343Attempt.at;
   await call('testFixtureBind',{id:b.id,automatic:'1'});await sleep(450);
   assert(ops.length===before&&b.quota343Attempt.at===failedAt,'bind duplicate does not retry failure');
   const capped=await native('quota343Auto',{id:c.id,slot:c.id,trigger:'startup'});
   assert(capped.status==='limit','native independently enforces two startup attempts for genuinely bound third slot');
   const cappedHealth=await native('quota343HealthFixture');assert(cappedHealth.attempts.some(x=>x.trigger==='startup'&&!x.attempted&&x.reason==='limit'),'startup cap rejection is not counted as actual website read');
   // Explicit later native bind is a distinct confirmed trigger, still once per account.
   await call('bind',{id:c.id});
   for(let i=0;i<150&&(quota343Queued.size||quota343Running||!c.quota343Attempt);i++)await sleep(100);
   assert(ops.length===3&&ops[2].id===c.id&&ops[2].trigger==='bind'&&c.quota342?.value===3,'later explicit bound account gets exactly one read');
   const wrong=await native('quota343Auto',{id:a.id,slot:b.id,trigger:'startup'});
   assert(wrong.status==='not-visible','native independently rejects mismatched bound slot');
   health=await native('quota343HealthFixture');
   assert(health.attempts.some(x=>x.trigger==='startup'&&!x.attempted&&x.reason==='binding-lost'),'rejected preflight not counted as website attempt');
   for(const scene of ['real-card-zero','real-card-three','real-menu-symbol','real-general']){
    const rr=await native('quota342RefreshFixture',{id:c.id,case:scene});
    assert(rr.status==='ok'&&rr.kind==='usedPct'&&rr.period==='week'&&rr.value===(scene==='real-card-zero'?0:3)&&rr.resetAt===null,'public actual layout DOM fixture '+scene);
   }
   for(const scene of ['real-hidden','real-mixed','real-danger']){
    const rr=await native('quota342RefreshFixture',{id:c.id,case:scene});assert(rr.status!=='ok'&&!('value' in rr),'mixed/hidden/dangerous actual-layout region rejects '+scene);
   }
 }finally{quota342Pending=false;call=native}
 endTest('PASS quota343 actual native bind hooks and public real-layout fixtures: two startup automatic reads, true bound profile guard, once-only failure, later explicit bind, durable anonymous stage/native-validation/cache-commit, same-row official usage and General/symbol, unsafe layouts rejected, existing draft unchanged.');
}