// Run: node tests/project32-node.js. Model and actual sendText/promptFor using only synthetic local stubs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
let uidN=100,now=1000;const uid=()=> (++uidN).toString(16).toUpperCase().padStart(12,'0');
const A='A00000000001',B='B00000000002',C='C00000000003',D='D00000000004',E='E00000000005';
const effects=[],confirmations=[];let approve=true,currentChat;
const accounts=new Map([[A,{id:A,name:'Alice'}],[B,{id:B,name:'Bob'}],[C,{id:C,name:'Carol'}]]);
const c={id:D,epoch:0,group:true,ids:[A,B,C],slots:{[A]:A,[B]:B,[C]:C},msgs:[],kind:'only',draft:'A synthetic draft'},dm={id:E,epoch:0,group:false,ids:[A],msgs:[]};
currentChat=c;
const V=vm.createContext({structuredClone,uid,Date:{now:()=>++now},db:{chats:[c,dm]},c,dm,A,B,C,D,E,screen:'inbox',current:()=>currentChat,
 find:id=>accounts.get(id),member:(c,id)=>({...accounts.get(id),role:'',brief:''}),groupDirective:()=>'',notice:m=>effects.push(['notice',m]),confirm:m=>{confirmations.push(m);return approve},byId:id=>[c,dm].find(x=>x.id===id),
 jobs:new Map(),checking:new Set(),closingPages:false,lockedGroup:()=>false,route:()=>[A,B],linked:new Set([A,B,C]),slot:(c,id)=>id,configured:new Map(),apiSlots:new Map(),
 message:(c,author,text,extra)=>{const p={id:uid(),author,text,epoch:c.epoch,...extra};c.msgs.push(p);return p},refresh:()=>{},draw:()=>{},write:async()=>effects.push(['write']),call:async(op)=>effects.push([op]),runtime31Start:()=>({id:uid()}),
 setTimeout:()=>0,scheduleTurn:()=>effects.push(['schedule']),update:()=>{},mode:'test',sleep:async()=>{},window:{},$:()=>null});
for(const f of ['project32.js','flow.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src',f),'utf8'),V,{filename:f});
const run=code=>vm.runInContext(code,V),snapshot=()=>JSON.parse(run('JSON.stringify(db)'));
run("prepareGroupSend=async()=>true;pump=(c,j)=>{globalThis.lastJob=j;};project32Migrate(db)");
assert.deepEqual(snapshot().projects32,{schema:1,projects:[]});
run("globalThis.p=project32Project('project one');globalThis.i=project32Item(p,null,'fixture title','SYNTHETIC_PRIVATE',{kind:'manual',label:'test source'});globalThis.refs=[{projectId:p.id,projectVersion:1,itemId:i.id,version:1}]");
assert.equal(run("project32Capture(c,[A,B],{foreground:true}).scope"),null);assert.equal(confirmations.length,0);
run('project32Select(c,refs)');assert.equal(run('project32ContextIndicator(dm)'), '');
currentChat=dm;assert.equal(run("project32Capture(dm,[A],{foreground:true}).scope"),null);currentChat=c;
const previousMessages=c.msgs;c.msgs=[];assert.equal(run('project32ContextIndicator(c)'), '');c.msgs=previousMessages;run('project32Clear(c)');assert.equal(run('project32ContextIndicator(c)'), '');
run('project32Select(c,refs)');approve=false;const oldLength=c.msgs.length;
(async()=>{
 assert.equal(await run("sendText(c,c.draft,{foreground:true,plan:[A,B]})"),false);
 assert.equal(c.msgs.length,oldLength);assert.equal(c.draft,'A synthetic draft');assert.ok(!effects.some(x=>x[0]==='write'||x[0]==='busy'));assert.match(confirmations.at(-1),/Alice、Bob/);assert.doesNotMatch(confirmations.at(-1),/Carol/);assert.match(confirmations.at(-1),/SYNTHETIC_PRIVATE/);
 approve=true;assert.equal(await run("sendText(c,c.draft,{foreground:true,plan:[A,B],relax:true})"),true);
 assert.equal(run('lastJob.allowed.join(",")'),A+','+B);assert.equal(run('project32ContextIndicator(c)'), '');
 assert.equal(run('lastJob.project32Scope.rows[0].body'),'SYNTHETIC_PRIVATE');assert.ok(run('project32Allowed(c,lastJob,A)'));assert.ok(!run('project32Allowed(c,lastJob,C)'));
 assert.match(run("promptFor(c,lastJob,'123456789ABC')"),/SYNTHETIC_PRIVATE/);
 assert.throws(()=>run("promptFor(c,{...lastJob,plan:[C],pos:0},'123456789ABC')"),/DISPATCH_NOT_SENT/);
 const origin=c.msgs.at(-1),ctx=origin.project32Contexts[0];assert.deepEqual(Array.from(ctx.recipients),[A,B]);assert.equal(snapshot().v,3);assert.equal(origin.project32AttemptAudiences[0].code,'123456789ABC');assert.equal(ctx.refs[0].version,1);assert.doesNotMatch(JSON.stringify(ctx),/SYNTHETIC_PRIVATE/);
 V.origin=origin;run("globalThis.reply=message(c,A,'DERIVED_SECRET',{batch:origin.id});project32StampReply(c,reply);jobs.clear();");
 assert.doesNotMatch(run("promptFor(c,{origin:{id:'000000000001',text:'plain'},kind:'only',plan:[C],pos:0,allowed:[C]},'123456789ABC')"),/DERIVED_SECRET/);
 assert.match(run("promptFor(c,{origin:{id:'000000000002',text:'plain'},kind:'only',plan:[A],pos:0,allowed:[A]},'123456789ABC')"),/DERIVED_SECRET/);
 assert.doesNotMatch(run("promptFor(c,{origin:{id:'000000000003',text:'plain'},kind:'round',plan:[A,C],pos:0,allowed:[A,C]},'123456789ABC')"),/DERIVED_SECRET/);
 assert.ok(run('project32BlockLegacy(c,reply)'));assert.ok(!run('project32BlockLegacy(c,{text:"ordinary"})'));
 c.msgs.splice(c.msgs.indexOf(origin),1);assert.doesNotMatch(run("promptFor(c,{origin:{id:'000000000004',text:'plain'},kind:'only',plan:[C],pos:0,allowed:[C]},'123456789ABC')"),/DERIVED_SECRET/);c.msgs.unshift(origin);
 run("globalThis.ordinary=message(c,'me','ordinary request',{});globalThis.ordinaryJob={origin:ordinary,plan:[A],pos:0,kind:'only',allowed:[A]};jobs.set(c.id,ordinaryJob);promptFor(c,ordinaryJob,'123456789ABD');globalThis.derived2=message(c,A,'SECOND_DERIVED',{batch:ordinary.id,...project32ReplyMeta(c,ordinary,'123456789ABD')});jobs.clear()");
 assert.deepEqual(Array.from(run('derived2.project32Audience')),[A,B]);
 run('c.msgs.splice(c.msgs.indexOf(ordinary),1);c.msgs.splice(c.msgs.indexOf(reply),1);');
 assert.doesNotMatch(run("promptFor(c,{origin:{id:'000000000005',text:'plain'},kind:'only',plan:[C],pos:0,allowed:[C]},'123456789ABC')"),/SECOND_DERIVED/);
 run('project32Select(c,refs)');
 assert.equal(run("project32Capture(c,[A],{foreground:true,origin:origin}).scope"),null);
 assert.equal(run("project32Capture(c,[A],{when:1234}).scope"),null);
 run("project32Item(p,i,'fixture title','CHANGED_PRIVATE',{kind:'manual',label:'test source'})");
 assert.match(run('project32ContextIndicator(c)'),/失效/);assert.equal(run("project32Capture(c,[A],{foreground:true}).ok"),false);assert.ok(!run('project32Allowed(c,lastJob,A)'));
 const old=JSON.parse(JSON.stringify(snapshot())); old.projects32.projects[0].items[0].versions.pop();
 V.old=old;V.newest=snapshot();const before=JSON.stringify(V.newest);run('project32Merge(old,newest)');assert.equal(V.old.projects32.projects[0].items[0].versions.length,2);assert.equal(JSON.stringify(V.newest),before);
 run('project32Link(p,c,true)');assert.equal(run('project32FindLinked(p.links[0])===c'),true);c.epoch=1;assert.equal(run('project32FindLinked(p.links[0])'),null);c.epoch=0;run('project32Link(p,c,false)');assert.equal(run('p.links[0].enabled'),false);
 V.invalid={projects32:{schema:2,projects:[]}};assert.throws(()=>run('project32Migrate(invalid)'));assert.equal(V.invalid.projects32.schema,2);
 console.log('PASS 3.2 project scope: no-selection, exact recipients, cancel zero writes/send, no other chat/topic, retry/scheduled exclusion, version invalidation, frozen references, derived history restriction (including deletion and transitive provenance), v3 downgrade guard, local links, merge, bad schema');
})().catch(e=>{console.error(e);process.exitCode=1});
