const assert=require('node:assert/strict');
const {artifact32Migrate,artifact32Merge,artifact32Build,artifact32Save,artifact32Audit,artifact32Markdown}=require('../src/artifact32.js');
const id=n=>n.toString(16).toUpperCase().padStart(12,'0');
const [chat,other,origin,taskId,runId,olderId,a,b,c,d,good,bad,manual,wrong,project,item,contextMsg]=Array.from({length:17},(_,i)=>id(i+1));
const step=(n,member,attempts,state)=>({id:id(100+n),accountId:member,order:n,planVersion:1,state,attempts});
const attempt=(n,delivery,state,resultId,code=id(300+n))=>({id:id(200+n),delivery,state,code,...(resultId?{resultId}:{})});
const steps=[
 step(0,a,[attempt(0,'received','received',good)],'received'),
 step(1,b,[attempt(1,'received','received',bad)],'received'),
 step(2,c,[attempt(2,'unknown','manual_recorded',manual)],'manual_recorded'),
 step(3,d,[attempt(3,'not_sent','failed',null)],'failed')
];
const run={id:runId,state:'partial',planVersion:1,plans:[{stepIds:steps.map(s=>s.id)}],steps};
const oldSteps=[step(4,a,[attempt(4,'unknown','needs_review',null)],'needs_review')];
const older={id:olderId,state:'needs_review',planVersion:1,plans:[{stepIds:oldSteps.map(s=>s.id)}],steps:oldSteps};
const task={id:taskId,chatId:chat,originId:origin,epoch:2,runs:[older,run]};
const refs=[{projectId:project,projectVersion:3,itemId:item,version:2,source:{kind:'message',chatId:other,epoch:9,messageId:contextMsg}}];
const source={id:origin,author:'me',epoch:2,text:'actual goal',project32Contexts:[{runId,chatId:chat,epoch:2,refs,recipients:[a],at:101},{runId:olderId,chatId:chat,epoch:2,refs:[{...refs[0],itemId:wrong}],recipients:[a],at:99}]};
const msg=(id,author,text,code,epoch=2)=>({id,author,text,turn:code,batch:origin,epoch});
const sourceScope={epoch:2,msgs:[source,msg(good,a,'verified reply',steps[0].attempts[0].code),msg(bad,a,'wrong member must not leak',steps[1].attempts[0].code),{...msg(manual,c,'manual-only',undefined),manualEvidence:{code:steps[2].attempts[0].code},status:'手动录入'}]};
const o={taskRuntime31:{tasks:[task]},chats:[
 {id:chat,epoch:2,msgs:[{id:wrong,author:'me',epoch:2,text:'other topic secret'},msg(bad,b,'wrong topic secret',steps[1].attempts[0].code)],topics:[sourceScope]},
 {id:other,epoch:2,msgs:[source,msg(bad,b,'wrong chat secret',steps[1].attempts[0].code)]}
]};
const snapshot=JSON.stringify(o),draft=artifact32Build(o,task,run);
assert.equal(JSON.stringify(o),snapshot,'preview does not save');
assert.equal(draft.goal,'actual goal');assert.equal(draft.steps[0].attempts[0].outputs[0].availability,'verified');
assert.equal(draft.steps[1].attempts[0].outputs[0].availability,'unverifiable');
assert.equal(draft.steps[1].attempts[0].outputs[0].text,'');
assert.equal(draft.steps[2].attempts[0].outputs[0].availability,'manual');
assert.equal(draft.steps[2].attempts[0].delivery,'unknown');
assert.equal(draft.contextRefs.length,1);assert.equal(draft.contextRefs[0].itemId,item);
assert.equal(draft.historyRisks.length,1);assert.equal(draft.historyRisks[0].kind,'unknown');
const risks=artifact32Audit(o,draft).risks.join(' ');
assert.match(risks,/历史运行/);assert.match(risks,/送达未知/);assert.match(risks,/未派发/);assert.match(risks,/手动录入/);assert.match(risks,/不可核对/);
assert.doesNotMatch(JSON.stringify(draft),/wrong (topic|chat|member)|other topic secret/);
const saved=artifact32Save(o,draft,'draft',100,id(999));
assert.equal(saved.status,'draft');assert.equal(o.artifacts32.items.length,1);assert.ok(!('acceptedAt'in saved));
const accepted=artifact32Save(o,{...saved,conclusion:'human acceptance'},'accepted',101,saved.id);
assert.equal(accepted.status,'accepted');assert.equal(accepted.acceptedAt,101);
const revised=artifact32Save(o,{...accepted,nextSteps:'changed'},'draft',102,saved.id);
assert.equal(revised.status,'needs_revision');assert.ok(!('acceptedAt'in revised));
const old=structuredClone(o);old.artifacts32.items=[saved];artifact32Merge(old,o);
assert.equal(old.artifacts32.items[0].revision,3);
const missing={chats:[],taskRuntime31:o.taskRuntime31};artifact32Merge(missing,o);
assert.equal(missing.artifacts32.items.length,1);
assert.equal(artifact32Audit(missing,revised).sourceAvailable,false);
assert.match(artifact32Markdown(missing,revised),/原来源不可核对/);assert.match(artifact32Markdown(missing,revised),/verified reply/);
const edited=structuredClone(o);edited.chats[0].topics[0].msgs[1].text='changed text';edited.chats[0].topics[0].msgs[1].edited=true;
const k=steps[0].attempts[0].id+':'+good+':official';assert.equal(artifact32Audit(edited,revised).outputs[k],'unverifiable');
const replaced=structuredClone(o);replaced.chats[0].topics[0].msgs[1].replaced=true;
assert.equal(artifact32Audit(replaced,revised).outputs[k],'unverifiable');
assert.equal(artifact32Build(edited,task,run).steps[0].attempts[0].outputs[0].availability,'unverifiable');
const stale=structuredClone(o);stale.chats[0].topics=[];assert.equal(artifact32Audit(stale,revised).sourceAvailable,false);
assert.deepEqual(artifact32Migrate({}).artifacts32,{schema:1,items:[]});
assert.throws(()=>artifact32Migrate({artifacts32:{schema:2,items:[]}}));
assert.throws(()=>artifact32Migrate({artifacts32:{schema:1,items:[],undocumented:true}}));
assert.throws(()=>artifact32Build(o,{...task,chatId:other},run));
const changed=structuredClone(o),cr=changed.taskRuntime31.tasks[0].runs[1];cr.state='running';
cr.steps[0].attempts.push(attempt(9,'unknown','waiting',null));cr.planVersion=2;
const changedRisks=artifact32Audit(changed,accepted).risks.join(' ');
assert.match(changedRisks,/运行后续计划/);assert.match(changedRisks,/运行后续新增送达未知/);assert.match(changedRisks,/运行尚未结束/);
assert.match(artifact32Markdown(o,accepted),/获准接收范围（不代表实际派发或收到）/);
const divergent=structuredClone(o);divergent.artifacts32.items[0].conclusion='divergent same revision';
assert.throws(()=>artifact32Merge(divergent,o));assert.equal(divergent.artifacts32.items[0].conclusion,'divergent same revision');
const rewrite={...accepted,goal:'edited goal'};const rewriteMd=artifact32Markdown(o,rewrite);
assert.match(rewriteMd,/用户编辑目标（已改写，不是原提问）/);assert.match(rewriteMd,/原任务提问（保存时快照）/);assert.match(rewriteMd,/actual goal/);assert.match(rewriteMd,/edited goal/);
console.log('PASS artifact32 exact sources/topics and mixed attempts; manual evidence; history risk; explicit save/accept/revise; deleted/edited source snapshots; migration/restore');
