// Synthetic only: reads checked-in code and runs Host calls as an in-memory stub.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const ctx=vm.createContext({crypto,structuredClone,assert,console,document:{hidden:false,hasFocus:()=>true},setTimeout,clearTimeout});
const run=s=>vm.runInContext(s,ctx);
run("const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();const linked=new Set();let docked='';function project32Migrate(){};function update(){};const sleep=ms=>new Promise(r=>setTimeout(r,ms));function enter(c){activeId=c.id;screen='inbox'}");
for(const f of ['messages','flow','privateSessions'])run(fs.readFileSync('src/'+f+'.js','utf8'));
run(`
 let notices=[], rpc=[], saves=[], scenario='ok', resolvePrepare=null, resolveSave=null;
 notice=s=>{notices.push(s);return false};
 write=async()=>{if(scenario==='save-fail')throw Error('synthetic save');if(scenario==='cancel-save')await new Promise(r=>resolveSave=r);saves.push(JSON.stringify(db));return true};
 
 async function call(op,args){
  rpc.push({op,...args});
  if(op==='privateSessionReadiness')return {status:'ready',dockVersion:'1'};
  if(op==='privateSessionPrepare'){
   if(scenario==='prepare-fail')return {status:'rejected',message:'无新对话证据'};
   if(scenario==='defer')await new Promise(r=>resolvePrepare=r);
   return {status:'ready',lease:'synthetic-lease',hasServerIdentity:false,dockEmpty:true,dockVersion:args.dockVersion}
  }
  if(op==='privateSessionCancel'){linked.delete(args.id);opens.delete(args.id);return {status:'cancelled'}}
  if(op==='privateSessionCommit'){if(scenario==='commit-fail')return {status:'rejected'};linked.add(args.id);return {status:'bound'}}
  throw Error('Unexpected host action '+op)
 }
 const a=makeAccount(0),b=makeAccount(1),g=thread(true,[a.id,b.id],'组');
 db=migrate({v:3,accounts:[a,b],chats:[thread(false,[a.id]),thread(false,[b.id]),g]});
 const main=privateMain(db,a.id),other=privateMain(db,b.id);
 main.draft='原草稿';main.quote='原引用';main.attachment={name:'原附件'};main.msgs.push({id:uid(),author:'me',epoch:0,text:'旧主历史',at:1});
 activeId=main.id;slots.set(a.id,{chat:main.id,account:a.id,status:'已接入'});linked.add(a.id);opens.add(a.id);
 const before=JSON.stringify(main);
 const calls=op=>rpc.filter(x=>x.op===op);
 const rejected=fn=>assert.throws(fn);
 const groupSlot=slot(byId(g.id),a.id); assert.notEqual(groupSlot,a.id);
 assert.equal(db.v,3);assert.equal(privateSlot(main,a.id),a.id);assert.equal(privateSessions(db,a.id).length,0);
 const provisional=newPrivateSession(a.id);assert.deepEqual(provisional.msgs,[]);assert.equal(provisional.draft,'');assert.equal(privateSlot(provisional,a.id),provisional.id);assert.equal(db.v,3);
 assert.notEqual(provisional.id,a.id);assert.notEqual(provisional.id,groupSlot);rejected(()=>privateSlot(provisional,b.id));
 (()=>{const q=structuredClone(db);q.chats.push({...provisional,id:a.id});rejected(()=>migrate(q))})();
 (()=>{const q=structuredClone(db);q.chats.push({...provisional,id:groupSlot});rejected(()=>migrate(q))})();
 (()=>{const q=structuredClone(db);q.chats.push({...provisional,ids:[a.id,b.id]});rejected(()=>migrate(q))})();
 (()=>{const q=structuredClone(db);q.chats.push({...provisional,slots:{[a.id]:uid()}});rejected(()=>migrate(q))})();
 rejected(()=>migrate({...db,v:5}));
`);
(async()=>{
 await run(`(async()=>{
  const c=await startPrivateSession(a.id);
  assert(c);assert.equal(db.v,4);assert.equal(current(),c);assert.equal(privateMain(db,a.id),main);
  assert.equal(JSON.stringify(main),before);assert(linked.has(a.id)&&linked.has(c.id));
  assert.equal(slots.get(c.id).chat,c.id);assert.equal(calls('privateSessionPrepare').length,1);
  assert.equal(calls('privateSessionCommit').length,1);assert.equal(calls('privateSessionPrepare')[0].profile,a.id);
  assert.equal(saves.length,1);assert(!privateSessionBusy());
  const persisted=migrate(JSON.parse(saves[0]));assert.equal(persisted.v,4);
  assert.equal(privateSessions(persisted,a.id)[0].id,c.id);
  assert.equal(privateMain(persisted,a.id).draft,'原草稿');
  const savedGroup=persisted.chats.find(x=>x.group);
  assert.equal(savedGroup.id,g.id);assert.equal(slot(c,a.id),c.id);
  const prompt=promptForWithHistory33(c,{plan:[a.id],pos:0,kind:'only',origin:{id:uid(),text:'独立新提问'}},'AAAAAAAAAAAA',null);
  assert(prompt.includes('独立新提问')&&!prompt.includes('旧主历史')&&!prompt.includes('原引用'));
  const beforeCount=db.chats.length;activeId=main.id;scenario='prepare-fail';
  assert.equal(await startPrivateSession(a.id),false);assert.equal(db.chats.length,beforeCount);assert.equal(calls('privateSessionCommit').length,1);
  assert.equal(JSON.stringify(main),before);assert(linked.has(a.id));assert(!privateSessionBusy());
  scenario='defer';const pending=startPrivateSession(a.id);
  for(let n=0;n<30&&!resolvePrepare;n++)await Promise.resolve();assert(privateSessionBusy());await startPrivateSession(a.id);assert.equal(calls('privateSessionPrepare').length,3);
  activeId=other.id;await cancelPrivateSessionCreate();resolvePrepare();
  assert.equal(await pending,false);assert.equal(db.chats.length,beforeCount);assert.equal(calls('privateSessionCommit').length,1);assert.equal(current(),other);
  activeId=main.id;scenario='save-fail';assert.equal(await startPrivateSession(a.id),false);assert.equal(db.chats.length,beforeCount);assert.equal(calls('privateSessionCommit').length,1);
  scenario='commit-fail';assert.equal(await startPrivateSession(a.id),false);assert.equal(db.chats.length,beforeCount+1);
  const unbound=privateSessions(db,a.id).at(-1);assert(!linked.has(unbound.id));assert.equal(current(),main);assert.equal(slots.get(unbound.id).status,'需重新接入');
  assert.equal(JSON.stringify(main),before);assert(linked.has(a.id));assert(!privateSessionBusy());
  scenario='cancel-save';const cancelling=startPrivateSession(a.id);for(let n=0;n<30&&!resolveSave;n++)await Promise.resolve();
  assert.equal(privateSessionPending.phase,'saving');activeId=other.id;await cancelPrivateSessionCreate();resolveSave();
  assert.equal(await cancelling,false);assert.equal(current(),other);assert.equal(db.chats.length,beforeCount+2);
  assert.equal(calls('privateSessionCommit').length,2);assert(!privateSessionBusy());
  activeId=main.id;const prior=calls('privateSessionPrepare').length;jobs.set(main.id,{});const waiting=startPrivateSession(a.id);assert(private402Queued&&!privateSessionBusy());await cancelPrivateSessionCreate();await waiting;jobs.delete(main.id);assert.equal(calls('privateSessionPrepare').length,prior);
  assert.equal(privateSessions(db,a.id).length,3);assert.equal(JSON.stringify(main),before);
  assert.equal(new Set(privateSessions(db,a.id).map(x=>x.title)).size,3);
  assert(!rpc.some(x=>['send','page','bind','autoBind'].includes(x.op)));
 })()`);
 console.log('PASS independent private model, collision fencing, v4, old context/prompt, one-click transaction, cancellation, save/commit failure, repeat/busy and main preservation');
})().catch(e=>{console.error(e);process.exitCode=1});
