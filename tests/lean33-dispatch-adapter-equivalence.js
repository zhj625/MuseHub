// Differential: node tests/lean33-dispatch-adapter-equivalence.js <baseline-project>
// Reads the authorized sibling baseline and candidate source only. All host effects are synthetic.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),baseline=path.resolve(process.argv[2]||path.join(root,'..','baseline')),files=['dispatch31.js','adapters33.js'];
const source=(dir,file)=>fs.readFileSync(path.join(dir,'src',file),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function context(dir,files,globals={}){
 const v=vm.createContext(globals);for(const f of files)vm.runInContext(source(dir,f),v,{filename:f});
 return {v,run:code=>vm.runInContext(code,v)};
}
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}}
async function dispatchScenario(dir){
 let now=0;const events=[];const {v,run}=context(dir,['dispatch31.js'],{performance:{now:()=>++now},onDispatch31Idle:()=>events.push('idle')});
 const holdA=deferred(),holdB=deferred(),holdC=deferred(),holdD=deferred();
 const runs={a:{},b:{},c:{},d:{},e:{},invalid:null};
 const record=(name,p)=>p.then(value=>{events.push([name,'ok',value]);return {ok:true,value}},error=>{events.push([name,'error',error.message]);return {ok:false,error:error.message}});
 const enqueue=(name,account,slot,runObj,action)=>record(name,run('dispatch31')(account,slot,runObj,()=>true,()=>{events.push([name,'start']);return action()},()=>events.push([name,'queued'])));
 const snapshots=[];const snap=label=>snapshots.push({label,stats:plain(run('dispatch33Stats()')),basic:plain(run('dispatch31Stats()')),a:run('dispatch31Holding')('a',null),s:run('dispatch31Holding')(null,'s1'),busy:run('dispatch31Busy()')});
 const promises=[];
 promises.push(enqueue('activeA','a','s1',runs.a,()=>holdA.promise));
 promises.push(enqueue('cancelAccount','a','s2',runs.a,()=>{throw Error('must not start')}));
 promises.push(enqueue('cancelSlot','b','s1',runs.a,()=>{throw Error('must not start')}));
 promises.push(enqueue('activeB','b','s3',runs.b,()=>holdB.promise));
 snap('before cancel');
 const cancel=run('cancelDispatch31'),pause=run('pauseDispatch31');
 const results=[cancel(null),cancel('bad'),pause(null),pause(runs.b),cancel(runs.a),cancel(runs.a)];
 snap('cancel active lock retained');
 assert.deepEqual(results,[0,0,0,0,2,0]);assert.ok(run('dispatch31Holding')('a','s1'));
 promises.push(enqueue('cancelledFuture','x','s9',runs.a,()=>{throw Error('must not start')}));
 promises.push(enqueue('pauseQueued','b','s4',runs.b,()=>{throw Error('must not start')}));
 runs.b.paused=true;results.push(pause(runs.b),pause(runs.b));assert.deepEqual(results.slice(-2),[1,0]);
 snap('pause active lock retained');assert.ok(run('dispatch31Holding')('b','s3'));
 promises.push(enqueue('pausedFuture','p','s9',runs.b,()=>{throw Error('must not start')}));
 runs.b.paused=false;
 promises.push(enqueue('resumed','b','s4',runs.b,()=>holdC.promise));
 promises.push(enqueue('unrelated','d','s5',runs.d,()=>holdD.promise));
 promises.push(enqueue('invalid','','s5',runs.e,()=>{throw Error('must not start')}));
 snap('resume queued');
 holdB.resolve('B');await promises[3];snap('resume now active');
 holdC.resolve('C');holdD.resolve('D');holdA.resolve('A');
 const outcomes=await Promise.all(promises);snap('idle');
 assert.equal(outcomes.filter(x=>x.ok).length,4);assert.equal(run('dispatch31Busy()'),false);
 assert.equal(outcomes[1].error,'[DISPATCH_NOT_SENT] 本轮已停止，未开始发送。');
 assert.equal(outcomes[5].error,'[DISPATCH_NOT_SENT] 本轮已暂停，未开始发送。');
 return {events,results,outcomes,snapshots};
}
const A='A00000000001',B='B00000000002',K='C00000000003',CHAT='D00000000004',CODE='E00000000005';
async function adapterScenario(dir,kind,decision='ok'){
 const trace=[],j={manual:kind==='manual',stopped:false,paused:false},c={id:CHAT,ids:[A],msgs:[],epoch:0};
 const provider=kind==='openai-compatible',accounts=new Map([[A,{id:A,provider}],[B,{id:B,provider:true}]]),apiSlots=new Map(provider?[[K,A]]:[]),configured=new Map(provider?[[A,{model:'declared-model',host:'example.invalid'}]]:[]),slots=new Map([[K,{account:A}]]),linked=new Set([K]),jobs=new Map([[CHAT,j]]);
 const {v,run}=context(dir,['flow.js','adapters33.js'],{j,c,A,K,CODE,mode:'fixture',apiSlots,configured,slots,linked,jobs,find:id=>accounts.get(id),byId:id=>id===CHAT?c:null,slot:()=>K,project32Allowed:()=>true,project32AllowedSlot:()=>true,sleep:async()=>{},write:async()=>trace.push(['persist']),canRead:()=>true,
  dispatch31:async(id,key,run,valid,work)=>{assert.ok(valid());trace.push(['lock',id,key]);try{return await work()}finally{trace.push(['unlock',id,key])}},
  call:async(op,args)=>{trace.push([op,args]);if(op==='providerChat'){if(decision==='cancel')throw Error('[PROVIDER_NOT_SENT] 已取消');if(decision==='unknown')throw Error('[PROVIDER_DELIVERY_UNKNOWN] 超时');return 'provider reply'}if(op==='checkReply')return {text:'old reply'};if(op==='page'&&args.action==='read')return {text:'browser reply'};return {ok:true}},
  phase:(s,v)=>trace.push(['phase',s,v??null])});
 const capabilities=['browser-muse','openai-compatible','manual','unsupported','unrecognized'].map(name=>{const x=run('adapter33Capabilities')(name);return {name,json:JSON.stringify(x),keys:Object.keys(x),frozen:Object.isFrozen(x)}});
 const descriptions=[run('adapter33Describe')(A,K,false),run('adapter33Describe')(A,K,true),run('adapter33Describe')('F00000000006',K,false)].map(x=>JSON.stringify(x));
 let result,error;try{result=await run("dispatchTurn31(c,j,A,K,()=>transmit(j,K,'exact fixture prompt',CODE,phase))")}catch(e){error=e.message}
 if(kind==='browser-muse'){
  run("globalThis.p={id:'F00000000007',epoch:0,receipts:{[A]:{slot:K,code:CODE,outcome:'unknown'}}};c.msgs.push(p)");
  await run('adapter33ReadBack(c,p,A,p.receipts[A])');
 }
 assert.equal(trace.filter(x=>x[0]==='providerChat'||x[0]==='page'&&x[1].action==='send').length,kind==='manual'?0:1);
 return {capabilities,descriptions,result:result??null,error:error??null,trace:plain(trace)};
}
const codeLines=text=>text.split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith('//')).length;
(async()=>{
 assert.ok(fs.existsSync(path.join(baseline,'src','dispatch31.js'))&&fs.existsSync(path.join(baseline,'src','adapters33.js')),'independent baseline source project missing');
 const a=await dispatchScenario(baseline),b=await dispatchScenario(root);assert.deepEqual(b,a,'dispatch behavior/locks/metrics differ from baseline');
 for(const [kind,decision] of [['browser-muse','ok'],['openai-compatible','ok'],['openai-compatible','cancel'],['openai-compatible','unknown'],['manual','ok']]){
  const before=await adapterScenario(baseline,kind,decision),after=await adapterScenario(root,kind,decision);assert.deepEqual(after,before,'adapter contract/route differs from baseline '+kind+'/'+decision);
 }
 const measurements=files.map(file=>{const before=source(baseline,file),after=source(root,file);return {file,baselinePhysicalCodeLines:codeLines(before),candidatePhysicalCodeLines:codeLines(after),netCodeLines:codeLines(before)-codeLines(after),baselineUtf8Bytes:Buffer.byteLength(before),candidateUtf8Bytes:Buffer.byteLength(after),netUtf8Bytes:Buffer.byteLength(before)-Buffer.byteLength(after)}});
 console.log('PASS lean33 differential: baseline then candidate; exact dispatch events/errors/counts/metrics/active locks and adapter frozen JSON/key order/bridge routes/manual/cancel/unknown/readback');
 console.log(JSON.stringify(measurements));
})().catch(e=>{console.error(e);process.exitCode=1});
