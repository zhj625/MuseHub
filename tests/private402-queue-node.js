// Pure Node synthetic test of the real 4.0.2 explicit private-create queue.
// No application process, actual account, browser profile or network is used.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto').webcrypto;
const source=f=>fs.readFileSync(path.join(__dirname,'..','src',f+'.js'),'utf8');
function fixture(){
 let wall=1700000000000,waits=[],nextTimer=1;
 class TestDate extends Date{static now(){return wall}}
 const ctx=vm.createContext({crypto,structuredClone,assert,console,Date:TestDate,
  document:{hidden:false,hasFocus:()=>true,querySelector:()=>null,querySelectorAll:()=>[]},
  setTimeout:(fn,ms)=>{const id=nextTimer++;waits.push({id,at:wall+ms,resolve:fn});return id},
  clearTimeout:id=>{waits=waits.filter(x=>x.id!==id)},
  sleep:ms=>new Promise(resolve=>waits.push({id:nextTimer++,at:wall+ms,resolve})),
  tick:async(ms=250)=>{wall+=ms;const due=waits.filter(x=>x.at<=wall);waits=waits.filter(x=>x.at>wall);for(const w of due)w.resolve();for(let i=0;i<24;i++)await Promise.resolve()},
  drain:async()=>{for(let i=0;i<24;i++)await Promise.resolve()}
 });
 const run=s=>vm.runInContext(s,ctx);
 run("const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();const linked=new Set();const uiNodes=Object.create(null);const $=s=>uiNodes[s]||null;const $$=()=>[];let docked='',batch=null,closingPages=false,freeing=false,quota342Pending=false,quota342QueueRunning=false,quota343Running=false,holdOwner='';function project32Migrate(){};function dispatch31Holding(id){return holdOwner===id};");
 // Load the real queue/transaction and real navigation cancellation hook.
 for(const file of ['messages','flow','delivery','privateSessions','ui'])run(source(file));
 run(`
 let notices=[],rpc=[],saves=[],refreshes=0,readyStatus='ready',dockVersion='1',deferReadiness=false,deferPrepare=false,prepareAck='ok',resolveReadiness=null,resolvePrepare=null,lastReady=null;
 notice=s=>{notices.push(s);return false};
 update=()=>{refreshes++};
 enter=c=>{activeId=c.id;screen='inbox'};
 write=async()=>{saves.push(JSON.stringify(db));return true};
 async function call(op,args={}){
  rpc.push({op,...structuredClone(args)});
  if(op==='privateSessionReadiness'){
   assert.equal(args.profile,a.id);assert.equal(typeof args.expectedDock,'string');
   if(deferReadiness)await new Promise(r=>resolveReadiness=r);
   const out={status:readyStatus,dockVersion};if(out.status==='ready')lastReady={expectedDock:args.expectedDock,dockVersion:out.dockVersion};
   return out
  }
  if(op==='privateSessionPrepare'){
   assert.equal(args.profile,a.id);assert(lastReady,'prepare must have a successful native readiness receipt');
   assert.equal(args.expectedDock,lastReady.expectedDock,'prepare exact expected dock');
   assert.equal(args.dockVersion,lastReady.dockVersion,'prepare exact dock generation');
   assert.equal(args.expectedDock,docked,'native atomic hide may only hide still-expected pane');
   const postVersion=(BigInt(args.dockVersion)+(args.expectedDock?1n:0n)).toString();
   if(args.expectedDock&&prepareAck!=='stale-ui')docked=''; // synthetic native hide only as part of prepare.
   dockVersion=postVersion;
   if(deferPrepare)await new Promise(r=>resolvePrepare=r);
   const result={status:'ready',lease:'synthetic-lease',hasServerIdentity:false,dockEmpty:true,dockVersion:postVersion};
   if(prepareAck==='missing')delete result.dockEmpty;
   if(prepareAck==='wrong-version')result.dockVersion=(BigInt(postVersion)+1n).toString();
   if(prepareAck==='not-empty')result.dockEmpty=false;
   return result
  }
  if(op==='privateSessionCommit'){linked.add(args.id);opens.add(args.id);return {status:'bound'}}
  if(op==='privateSessionCancel'){linked.delete(args.id);opens.delete(args.id);return {status:'cancelled'}}
  throw Error('Unexpected host action '+op)
 }
 const a=makeAccount(0),b=makeAccount(1),g=thread(true,[a.id,b.id],'合成组');
 db=migrate({v:3,accounts:[a,b],chats:[thread(false,[a.id]),thread(false,[b.id]),g]});
 const main=privateMain(db,a.id),peer=privateMain(db,b.id);
 main.draft='原草稿';main.quote='原引用';main.attachment={name:'原附件'};main.msgs.push({id:uid(),author:'me',epoch:0,text:'旧主历史',at:1});
 peer.draft='其他账号草稿';peer.msgs.push({id:uid(),author:'me',epoch:0,text:'其他历史',at:2});
 activeId=main.id;screen='inbox';
 const mainSlot={chat:main.id,account:a.id,status:'已接入'},peerSlot={chat:peer.id,account:b.id,status:'已接入'};
 slots.set(a.id,mainSlot);slots.set(b.id,peerSlot);linked.add(a.id);linked.add(b.id);opens.add(a.id);opens.add(b.id);
 const originalMain=JSON.stringify(main),originalPeer=JSON.stringify(peer),originalGroup=JSON.stringify(g),countBefore=db.chats.length;
 const calls=op=>rpc.filter(x=>x.op===op);
 const originalIntact=()=>{assert.equal(JSON.stringify(main),originalMain,'original main history/draft/quote/attachment unchanged');assert.equal(JSON.stringify(peer),originalPeer,'other account history/draft unchanged');assert.equal(JSON.stringify(g),originalGroup,'group unchanged');assert.equal(slots.get(a.id),mainSlot,'main slot identity retained');assert.equal(slots.get(b.id),peerSlot,'peer slot identity retained');assert(linked.has(a.id)&&linked.has(b.id)&&opens.has(a.id)&&opens.has(b.id),'existing bindings retained')};
 const noCreate=()=>{assert.equal(calls('privateSessionPrepare').length,0,'no native create while blocked');assert.equal(calls('privateSessionCommit').length,0);assert.equal(calls('privateSessionCancel').length,0,'waiting must not cancel/unlock original work');assert.equal(saves.length,0,'waiting must not persist a provisional chat');assert.equal(db.chats.length,countBefore);assert.equal(db.v,3);assert.equal(slots.size,2,'no provisional slot while waiting');assert(!privateSessionBusy(),'waiting is not actual create lease');originalIntact()};
 const createdOnce=c=>{assert(c&&c.privateSession===true);assert.equal(c.ids[0],a.id);assert.notEqual(c.id,a.id);assert.equal(db.chats.length,countBefore+1);assert.equal(db.v,4);assert.equal(calls('privateSessionPrepare').length,1);assert.equal(calls('privateSessionCommit').length,1);assert.equal(calls('privateSessionCancel').length,0);assert.equal(saves.length,1);assert.equal(calls('privateSessionPrepare')[0].id,c.id);assert.equal(calls('privateSessionCommit')[0].id,c.id);assert.equal(slot(c,a.id),c.id);assert.equal(c.draft,'');assert.deepEqual(c.msgs,[]);assert(linked.has(c.id));assert.equal(current(),c);assert(!privateSessionBusy()&&!private402Queued);originalIntact();return c};
 `);
 return {run};
}
async function execute(label,body){
 const f=fixture();
 let timer;
 try{
  await Promise.race([f.run('(async()=>{'+body+'})()'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Synthetic queue stalled: '+label)),2500)})]);
  console.log('PASS '+label)
 }finally{clearTimeout(timer)}
}
(async()=>{
 const blockers=[
  ['own running task',"jobs.set(main.id,{phase:'running'});","assert(jobs.has(main.id));","jobs.delete(main.id);"],
  ['own original reply check',"checking.add(main.id);","assert(checking.has(main.id));","checking.delete(main.id);"],
  ['group attach/preparation uses target account',"preparing.add(g.id);","assert(preparing.has(g.id));","preparing.delete(g.id);"],
  ['own slot loading',"mainSlot.loading=true;","assert(mainSlot.loading);","delete mainSlot.loading;"],
  ['own slot binding',"mainSlot.binding=true;","assert(mainSlot.binding);","delete mainSlot.binding;"],
  ['quota manual pending',"quota342Pending=true;","assert(quota342Pending);","quota342Pending=false;"],
  ['quota batch reads',"quota342QueueRunning=true;","assert(quota342QueueRunning);","quota342QueueRunning=false;"],
  ['quota auto read lease',"quota343Running=true;","assert(quota343Running);","quota343Running=false;"],
  ['global page batch',"batch={phase:'running'};","assert(batch);","batch=null;"],
  ['global page closing',"closingPages=true;","assert(closingPages);","closingPages=false;"],
  ['global idle trim',"freeing=true;","assert(freeing);","freeing=false;"],
  ['dispatch still holds target account',"holdOwner=a.id;","assert.equal(holdOwner,a.id);","holdOwner='';"]
 ];
 for(const [label,block,still,release] of blockers)await execute(label+' waits; natural release creates once',`
  ${block} const queued=startPrivateSession(a.id);await drain();
  assert(private402Queued,'explicit request queued');assert.equal(typeof private402Queued.reason,'string');noCreate();${still}
  await tick(250);noCreate();${still}${release} await tick(250);createdOnce(await queued);
 `);
 await execute('combined blockers, duplicate click and single create',`
  jobs.set(main.id,{phase:'running'});quota342Pending=true;
  const pending=startPrivateSession(a.id);await drain();assert(private402Queued);const token=private402Queued;
  assert.equal(await startPrivateSession(a.id),false);assert.equal(private402Queued,token);noCreate();
  jobs.delete(main.id);await tick(250);assert(private402Queued);assert(quota342Pending);noCreate();
  quota342Pending=false;await tick(250);createdOnce(await pending);
 `);
 await execute('unrelated account task not cancelled or incorrectly blocked when native ready',`
  const job={phase:'running'};jobs.set(peer.id,job);
  createdOnce(await startPrivateSession(a.id));assert.equal(jobs.get(peer.id),job);
 `);
 await execute('native readiness busy while local idle, then ready',`
  readyStatus='busy';const pending=startPrivateSession(a.id);await drain();assert(private402Queued);noCreate();assert(calls('privateSessionReadiness').length>=1);
  await tick(250);noCreate();readyStatus='ready';await tick(250);createdOnce(await pending);assert(calls('privateSessionReadiness').length>=2);
 `);
 await execute('native changed readiness is terminal, no create/repeat',`
  readyStatus='changed';const outcome=await startPrivateSession(a.id);assert.equal(outcome,false);noCreate();assert(!private402Queued);
  const n=calls('privateSessionReadiness').length;readyStatus='ready';await tick(250);assert.equal(calls('privateSessionReadiness').length,n);noCreate();
 `);
 await execute('invalid native readiness generation cannot authorize creation',`
  dockVersion='not-decimal';assert.equal(await startPrivateSession(a.id),false);noCreate();assert(!private402Queued);
 `);
 await execute('docked target may be hidden atomically by exact native prepare only',`
  docked=a.id;dockVersion='2';const child=createdOnce(await startPrivateSession(a.id));
  assert.equal(calls('privateSessionPrepare')[0].expectedDock,a.id);assert.equal(calls('privateSessionPrepare')[0].dockVersion,'2');assert.equal(docked,'');assert(!calls('hide').length);assert(child);
 `);
 await execute('natural prior pane closure while queued',`
  docked=a.id;dockVersion='3';jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();noCreate();assert.equal(docked,a.id);
  docked='';dockVersion='4';jobs.delete(main.id);await tick(250);createdOnce(await pending);
  assert.equal(calls('privateSessionPrepare')[0].expectedDock,'');assert.equal(calls('privateSessionPrepare')[0].dockVersion,'4');
 `);
 await execute('different nonempty pane selected while queued cancels safely',`
  docked=a.id;jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();noCreate();
  docked=b.id;dockVersion='5';jobs.delete(main.id);await tick(250);assert.equal(await pending,false);noCreate();assert.equal(docked,b.id);assert(!private402Queued);
 `);
 await execute('new pane opens while a previously undocked request waits',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();docked=b.id;dockVersion='6';jobs.delete(main.id);await tick(250);
  assert.equal(await pending,false);noCreate();assert.equal(docked,b.id);
 `);
 await execute('actual dock observer rejects reopening even same slot',`
  docked=a.id;jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();assert(private402Queued);
  docked='';private402ObserveDock('');assert(private402Queued);docked=a.id;private402ObserveDock(a.id);assert(!private402Queued);
  jobs.delete(main.id);await tick(250);assert.equal(await pending,false);noCreate();assert.equal(docked,a.id);
 `);
 await execute('explicit cancel while waiting causes no native cancel or later create',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();assert(private402Queued);await cancelPrivateSessionCreate();assert(!private402Queued);noCreate();assert(jobs.has(main.id));
  jobs.delete(main.id);await tick(250);assert.equal(await pending,false);noCreate();
 `);
 await execute('origin switch invalidates queued identity even without a UI callback',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();activeId=peer.id;jobs.delete(main.id);await tick(250);
  assert.equal(await pending,false);noCreate();assert.equal(current(),peer);assert(!private402Queued);
 `);
 await execute('real navigation hook cancels even if user returns before next poll',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();studioLeavePrivateCreation(peer.id,'inbox');activeId=peer.id;activeId=main.id;jobs.delete(main.id);await tick(250);
  assert.equal(await pending,false);noCreate();assert.equal(current(),main);
 `);
 await execute('leaving inbox via real navigation hook cancels waiting request',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();studioLeavePrivateCreation(main.id,'settings');screen='settings';jobs.delete(main.id);await tick(250);
  assert.equal(await pending,false);noCreate();assert.equal(screen,'settings');
 `);
 await execute('same-id account replacement while queued cannot borrow authorization',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();db.accounts[0]={...a};jobs.delete(main.id);await tick(250);assert.equal(await pending,false);noCreate();assert(!private402Queued);
 `);
 await execute('120-second wait bound, duplicate does not extend deadline',`
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();assert(private402Queued);
  await tick(119750);noCreate();assert(private402Queued);assert.equal(await startPrivateSession(a.id),false);
  await tick(250);assert.equal(await pending,false);noCreate();assert(!private402Queued);assert(jobs.has(main.id));
  jobs.delete(main.id);await tick(250);noCreate();
 `);
 await execute('actual queue UI refresh reports waiting/cancel controls and restores after cancel',`
  for(const id of ['studioPrivateNew','studioPrivateCancel','studioPrivateStatus','connect','first'])uiNodes['#'+id]={textContent:'',hidden:false,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v}};
  jobs.set(main.id,{});const pending=startPrivateSession(a.id);await drain();privateSessionRefreshUI();
  assert($('#studioPrivateNew').disabled&&$('#studioPrivateNew').attrs['aria-busy']==='true'&&$('#studioPrivateNew').textContent.includes('准备'));
  assert(!$('#studioPrivateCancel').hidden&&!$('#studioPrivateCancel').disabled&&!$('#studioPrivateStatus').hidden&&$('#studioPrivateStatus').textContent.includes('无需停止原任务')&&!$('#connect').disabled,'queued intent does not disable the existing manual connect control');
  await cancelPrivateSessionCreate();privateSessionRefreshUI();assert(!$('#studioPrivateNew').disabled&&$('#studioPrivateNew').attrs['aria-busy']==='false'&&$('#studioPrivateCancel').hidden&&$('#studioPrivateStatus').hidden&&!$('#connect').disabled);
  jobs.delete(main.id);await tick(250);assert.equal(await pending,false);noCreate();
 `);
 await execute('cancel while native readiness pending; late ready ack ignored',`
  deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness&&private402Queued);
  await cancelPrivateSessionCreate();assert(!private402Queued);deferReadiness=false;resolveReadiness();await drain();assert.equal(await pending,false);noCreate();
 `);
 await execute('cancelled first readiness late ack cannot affect a later explicit create',`
  deferReadiness=true;const first=startPrivateSession(a.id);await drain();assert(resolveReadiness);const late=resolveReadiness;
  await cancelPrivateSessionCreate();deferReadiness=false;createdOnce(await startPrivateSession(a.id));
  late();await drain();assert.equal(await first,false);assert.equal(calls('privateSessionPrepare').length,1);assert.equal(calls('privateSessionCommit').length,1);assert.equal(saves.length,1);originalIntact();
 `);
 await execute('natural pane closure during readiness requires fresh exact receipt',`
  docked=a.id;dockVersion='10';deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness);
  docked='';dockVersion='11';private402ObserveDock('');deferReadiness=false;resolveReadiness();await drain();noCreate();
  await tick(250);createdOnce(await pending);assert(calls('privateSessionReadiness').length>=2);assert.equal(calls('privateSessionPrepare')[0].expectedDock,'');assert.equal(calls('privateSessionPrepare')[0].dockVersion,'11');
 `);
 await execute('pane reopened during readiness cancels; late ready ack cannot hide it',`
  docked=a.id;dockVersion='20';deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness);
  docked='';private402ObserveDock('');docked=a.id;dockVersion='22';private402ObserveDock(a.id);assert(!private402Queued);
  deferReadiness=false;resolveReadiness();await drain();assert.equal(await pending,false);noCreate();assert.equal(docked,a.id);
 `);
 await execute('native readiness per-call timeout terminates and ignores later receipt',`
  deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness&&private402Queued);await tick(3000);
  assert.equal(await pending,false);noCreate();assert(!private402Queued);resolveReadiness();await drain();noCreate();
 `);
 await execute('late readiness after deadline cannot start a create',`
  deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness);
  await tick(120001);deferReadiness=false;resolveReadiness();await drain();assert.equal(await pending,false);noCreate();
 `);
 await execute('local task acquired during readiness await must recheck before prepare',`
  deferReadiness=true;const pending=startPrivateSession(a.id);await drain();assert(resolveReadiness);
  jobs.set(main.id,{phase:'new local task'});deferReadiness=false;resolveReadiness();await drain();noCreate();assert(jobs.has(main.id));
  jobs.delete(main.id);await tick(250);createdOnce(await pending);
 `);
 for(const ack of ['missing','wrong-version','not-empty','stale-ui'])await execute('native '+ack+' post-close ack cannot persist or commit',`
  prepareAck='${ack}';docked=a.id;dockVersion='50';
  assert.equal(await startPrivateSession(a.id),false);assert.equal(calls('privateSessionPrepare').length,1);assert.equal(calls('privateSessionCommit').length,0);assert.equal(calls('privateSessionCancel').length,1,'only provisional cleanup permitted');assert.equal(saves.length,0);assert.equal(db.chats.length,countBefore);assert.equal(slots.size,2);assert.equal(current(),main);assert(!privateSessionBusy()&&!private402Queued);originalIntact();
 `);
 await execute('late prepare ack after actual create cancellation is cleaned once; origin remains',`
  deferPrepare=true;const pending=startPrivateSession(a.id);await drain();assert(resolvePrepare&&privateSessionBusy());assert.equal(calls('privateSessionPrepare').length,1);
  assert.equal(await startPrivateSession(a.id),false);activeId=peer.id;await cancelPrivateSessionCreate();assert.equal(calls('privateSessionCancel').length,1);
  deferPrepare=false;resolvePrepare();await drain();assert.equal(await pending,false);
  assert.equal(calls('privateSessionPrepare').length,1);assert.equal(calls('privateSessionCommit').length,0);assert.equal(calls('privateSessionCancel').length,1);assert.equal(saves.length,0);assert.equal(db.chats.length,countBefore);assert.equal(current(),peer);assert(!privateSessionBusy()&&!private402Queued);originalIntact();
 `);
 await execute('release without explicit New never creates',`
  jobs.set(main.id,{});await tick(250);jobs.delete(main.id);await tick(250);noCreate();assert(!private402Queued);assert.equal(rpc.length,0);
 `);
 { // Exercise the real WebView message listener as well as the real observer.
  let listener,postCount=0;const eventContext=vm.createContext({crypto,assert,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]},window:{chrome:{webview:{addEventListener:(type,cb)=>{assert.equal(type,'message');listener=cb},postMessage:()=>{postCount++}}}}});
  const eventRun=s=>vm.runInContext(s,eventContext);eventRun(source('base'));eventRun(source('privateSessions'));
  eventRun("function update(){};let observed=[];function onHost(m){observed.push(m.event)};docked='A00000000001';const intent={expectedDock:docked,cancelled:false};private402Queued=intent;");
  assert.equal(typeof listener,'function');listener({data:{event:'dock',id:''}});
  eventRun("assert.equal(docked,'');assert.equal(private402Queued,intent);assert.equal(intent.expectedDock,'');assert(!intent.cancelled);");
  listener({data:{event:'dock',id:'A00000000001'}});
  eventRun("assert.equal(docked,'A00000000001');assert.equal(private402Queued,null);assert(intent.cancelled);assert.deepEqual(observed,['dock','dock']);");
  assert.equal(postCount,0);console.log('PASS real WebView event listener routes close/reopen through actual queue observer without RPC');
 }
 console.log('PASS private402 independent queue: explicit-only, owner/global/native busy, natural release, exact docking generation, bounded wait, cancellation, navigation, identity/late-ack/duplicate guards, unchanged original data/bindings; synthetic RPC only.')
})().catch(e=>{console.error(e);process.exitCode=1});
