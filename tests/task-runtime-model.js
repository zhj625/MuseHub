// Run: node tests/task-runtime-model.js. Synthetic VM-only model; no application, network or real records.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
let seq=1000,now=100;const blocked=()=>{throw Error('side effect prohibited')};
const ctx=vm.createContext({structuredClone,uid:()=> (++seq).toString(16).toUpperCase().padStart(12,'0'),Date:{now:()=>++now},write:blocked,fetch:blocked,call:blocked,sendText:blocked,db:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','taskRuntime.js'),'utf8'),ctx);
function run(code){return vm.runInContext(code,ctx)}
const snapshot=()=>JSON.parse(run('JSON.stringify(db)'));
function getTask(){return snapshot().taskRuntime31.tasks[0]}
function latest(){return getTask().runs.at(-1)}
function state(){return latest().steps.map(s=>s.state)}
const A='A00000000001',B='B00000000002',C='C00000000003',CHAT='D00000000004',ORIGIN='E00000000005',R1='F00000000006',R2='F00000000007';
Object.assign(ctx,{A,B,C,CHAT,ORIGIN,R1,R2});
run('runtime31Migrate(db)');assert.deepEqual(snapshot().taskRuntime31,{schema:1,tasks:[]});
run("globalThis.c={id:CHAT,epoch:2};globalThis.p={id:ORIGIN,epoch:2,text:'PRIVATE_PROMPT'};globalThis.j={origin:p,plan:[A,B,A],pos:0,kind:'review'};runtime31Start(c,j)");
let initial=latest();assert.equal(initial.plans.length,1);assert.equal(initial.steps.length,3);assert.notEqual(initial.steps[0].id,initial.steps[2].id);
const codes=['100000000001','100000000002','100000000003','100000000004','100000000005'];ctx.codes=codes;
const firstTask=getTask().id,firstRun=latest().id;
run("runtime31Prepare(c,j,A,codes[0],0);runtime31Phase(c,j,A,codes[0],'检查输入框')");
assert.equal(latest().steps[0].attempts[0].delivery,'not_sent');
const prepared=run('JSON.stringify(db)');ctx.temp=JSON.parse(prepared);
run('runtime31Migrate(temp)');assert.equal(ctx.temp.taskRuntime31.tasks[0].runs[0].steps[0].state,'not_dispatched');assert.equal(ctx.temp.taskRuntime31.tasks[0].runs[0].state,'needs_review');assert.ok(ctx.temp.taskRuntime31.tasks[0].runs[0].steps.every(s=>s.state==='not_dispatched'));
const once=JSON.stringify(ctx.temp);run('runtime31Migrate(temp)');assert.equal(JSON.stringify(ctx.temp),once);
run("runtime31Phase(c,j,A,codes[0],'正在发送');runtime31Phase(c,j,A,codes[0],'等待回复')");
assert.throws(()=>run("runtime31Phase(c,j,A,codes[0],'正在发送')"),/阻止重复派发/);
ctx.temp=JSON.parse(run('JSON.stringify(db)'));run('runtime31Migrate(temp)');
assert.equal(ctx.temp.taskRuntime31.tasks[0].runs[0].steps[0].attempts[0].delivery,'unknown');assert.equal(ctx.temp.taskRuntime31.tasks[0].runs[0].steps[0].state,'needs_review');
run('runtime31Receive(c,j,A,codes[0],R1);j.pos=1;runtime31Prepare(c,j,B,codes[1],1);runtime31Fail(c,j,B,codes[1],{unknown:false,label:"PRIVATE_ERROR"});j.pos=2;runtime31Prepare(c,j,A,codes[2],2);runtime31Phase(c,j,A,codes[2],"正在发送");runtime31End(c,j,"已完成")');
assert.deepEqual(state(),['received','failed','needs_review']);assert.equal(latest().state,'partial');
assert.equal(latest().steps[0].attempts[0].resultId,R1);assert.equal(latest().steps[2].attempts[0].code,codes[2]);
assert.throws(()=>run("runtime31Phase(c,j,A,codes[0],'正在发送')"),/阻止重复派发/);
const previous=JSON.stringify(latest());
run("j={origin:p,plan:[A],pos:0,kind:'only'};runtime31Start(c,j);runtime31Prepare(c,j,A,codes[3],0);runtime31Phase(c,j,A,codes[3],'正在发送');runtime31Receive(c,j,A,codes[3],R2);runtime31End(c,j,'已完成')");
assert.equal(getTask().id,firstTask);assert.notEqual(latest().id,firstRun);assert.equal(JSON.stringify(getTask().runs[0]),previous);assert.equal(latest().state,'completed');
run('runtime31Recovered(c,p,A,codes[2],R2)');assert.equal(getTask().runs[0].steps[2].attempts[0].resultId,R2);assert.equal(getTask().runs[0].state,'partial');
run("j={origin:p,plan:[A,B,C,A],pos:0,kind:'command'};runtime31Start(c,j);runtime31Prepare(c,j,A,codes[4],0);runtime31Phase(c,j,A,codes[4],'正在发送');runtime31Receive(c,j,A,codes[4],R1)");
const v1=latest();assert.equal(v1.state,'awaiting_approval');
run("j.pos=1;j.plan=[A,C,A];runtime31Approve(c,j,j.plan,{[C]:'PRIVATE_ASSIGNED_TASK'})");
let v2=latest();assert.equal(v2.planVersion,2);assert.equal(v2.plans[1].approved,true);assert.equal(typeof v2.plans[1].approvedAt,'number');assert.equal(v2.plans[1].stepIds[0],v1.plans[0].stepIds[0]);assert.equal(v2.steps.find(s=>s.id===v1.plans[0].stepIds[1]).state,'superseded');
run("runtime31Receive(c,j,C,null,R2,true);runtime31Pause(c,j,true);runtime31Pause(c,j,false);runtime31Skip(c,j,A,2);runtime31End(c,j,'已完成')");
assert.equal(latest().state,'partial');assert.ok(latest().steps.some(s=>s.state==='manual_recorded'));assert.ok(latest().steps.some(s=>s.state==='skipped'));
const serialized=run('JSON.stringify(db)');assert.doesNotMatch(serialized,/PRIVATE/);
ctx.temp=JSON.parse(serialized);run('runtime31Migrate(temp)');assert.equal(JSON.stringify(ctx.temp),serialized);
ctx.current=JSON.parse(serialized);ctx.older=JSON.parse(prepared);
const beforeCurrent=JSON.stringify(ctx.current);run('runtime31MergeHistory(older,current)');
assert.equal(JSON.stringify(ctx.current),beforeCurrent);assert.equal(ctx.older.taskRuntime31.tasks[0].runs.length,3);assert.equal(ctx.older.taskRuntime31.tasks[0].runs[0].steps[0].attempts[0].resultId,R1);
ctx.bad={taskRuntime31:{schema:2,tasks:[]}};assert.throws(()=>run('runtime31Migrate(bad)'));assert.equal(ctx.bad.taskRuntime31.schema,2);
ctx.bad=JSON.parse(serialized);ctx.bad.taskRuntime31.tasks[0].runs[0].plans[0].stepIds[0]='EEEEEEEEEEEE';assert.throws(()=>run('runtime31Migrate(bad)'));
ctx.bad={taskRuntime31:null};assert.throws(()=>run('runtime31Migrate(bad)'));
run('runtime31Prepare(c,{},A,codes[0],0);runtime31Phase(c,{},A,codes[0],"正在发送");runtime31End(c,{},"已完成")');
// Audit-only recovery: older messages can disappear on restore, but send evidence must still warn.
ctx.D='D00000000009';ctx.manualReply='F00000000009';ctx.officialReply='F00000000010';ctx.hcode='100000000006';
run("c.msgs=[];p={id:D,epoch:2};j={origin:p,plan:[A],pos:0,kind:'only'};runtime31Start(c,j);runtime31Prepare(c,j,A,hcode,0);runtime31Phase(c,j,A,hcode,'正在发送')");
assert.ok(run('runtime31Hazard(c,p,A)'));assert.equal(run('runtime31Hazard(c,p,B)'),false);
ctx.stale=snapshot();run('runtime31Receive(c,j,A,hcode,manualReply,true);runtime31End(c,j,"已完成")');
let manualAttempt=snapshot().taskRuntime31.tasks.at(-1).runs[0].steps[0].attempts[0];
assert.equal(manualAttempt.state,'manual_recorded');assert.equal(manualAttempt.delivery,'unknown');assert.ok(run('runtime31Hazard(c,p,A)'));
run('runtime31Recovered(c,p,A,hcode,officialReply)');
let officialAttempt=snapshot().taskRuntime31.tasks.at(-1).runs[0].steps[0].attempts[0];
assert.equal(officialAttempt.delivery,'received');assert.equal(officialAttempt.resultId,ctx.officialReply);assert.equal(officialAttempt.manualResultId,ctx.manualReply);
assert.ok(run('runtime31Hazard(c,p,A)'));
run('c.msgs=[{id:officialReply,author:A,batch:D,turn:hcode,epoch:2}]');
assert.equal(run('runtime31Hazard(c,p,A)'),false);
run('c.msgs[0].epoch=3');assert.ok(run('runtime31Hazard(c,p,A)'));
ctx.newest=snapshot();run('runtime31MergeHistory(stale,newest)');
assert.equal(ctx.stale.taskRuntime31.tasks.at(-1).runs[0].state,'completed');assert.equal(ctx.stale.taskRuntime31.tasks.at(-1).runs[0].steps[0].attempts[0].delivery,'received');
run('db=stale;c.msgs=[]');assert.ok(run('runtime31Hazard(c,p,A)'));
console.log('PASS 3.1 runtime model: stable identities, repeated members, crash boundaries, unknown delivery, same-origin new run, partial, recovered, approval revisions, manual, pause/skip, migration idempotence, metadata-only serialization, merge, hazard/manual evidence, duplicate intent rejection, malformed/future rejection');
