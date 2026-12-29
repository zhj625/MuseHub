const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {template33Parse,template33Validate,template33Export,template33Plan}=require('../src/template33.js');
const a='ABCDEF123456',b='123456ABCDEF',x='ABC123DEF456';
const local={id:'AABBCCDDEEFF',name:'private title',mode:'review',rounds:2,host:b,members:[a,b],assignments:[{accountId:a,role:'PRIVATE_A',brief:'token: HIDDEN_FAKE_TOKEN'},{accountId:b,role:'reviewer',brief:'C:/private/path'}],provider:{token:'FAKE_PROVIDER_TOKEN'},files:['PRIVATE_FILE'],project:'PRIVATE_PROJECT',history:['PRIVATE_HISTORY']};
const terms=['PRIVATE_A','PRIVATE_B',a,b];
const t=template33Export(local,[],terms);
assert.deepEqual(t,{format:'MuseHubWorkflow',version:1,mode:'review',rounds:2,hostIndex:1,members:[{},{}]});
assert.doesNotMatch(JSON.stringify(t),/PRIVATE|TOKEN|ABCDEF|slot|provider|accountId/i);
const opted=template33Export(local,[{includeRole:true,role:'评审员',includeBrief:true,brief:'评估方案并指出风险'},{includeRole:false,role:'PRIVATE_B'}],terms);
assert.deepEqual(opted.members,[{role:'评审员',brief:'评估方案并指出风险'},{}]);
for(const mode of ['command','parallel','review','smart','all','free','only','round','lead','debate','vote'])assert.equal(template33Export({...local,mode}).mode,mode);
const raw=JSON.stringify(t);
for(const bad of [
 {...t,schema:1},{...t,version:2},{...t,accountId:a},{...t,provider:{token:'x'}},{...t,mode:'unknown'},
 {...t,rounds:0},{...t,hostIndex:2},{...t,members:[{},{} ,{name:'x'}]},{...t,members:[{},{} ,{role:'ok',slot:'x'}]},
 {...t,members:[{}, {brief:'token: hidden'}]},{...t,members:[{}, {brief:'{"apiKey":"private"}'}]},
 {...t,members:[{}, {brief:'C:/Desktop/fake.txt'}]},{...t,members:[{}, {brief:'file:///Users/test'}]},
 {...t,members:[{}, {brief:'https://example.invalid/v1/chat/completions'}]},{...t,members:[{}, {brief:'somebody@example.invalid'}]},
 {...t,members:[{}, {brief:'sk-abcd1234567890'}]},{...t,members:[{}, {brief:'PRIVATE_A'}]},
 {...t,members:[{}, {brief:a}]},{...t,members:[{}, {brief:'x\u200by'}]},{...t,members:[{}, {role:'x'.repeat(25)}]},
 {...t,members:Array.from({length:33},()=>({}))}
])assert.throws(()=>template33Parse(JSON.stringify(bad),terms));
assert.throws(()=>template33Parse(raw.replace('"mode":','"mode":"command","mode":'),terms));
assert.throws(()=>template33Parse(raw.replace('"mode":','"\\u006dode":"command","mode":'),terms));
assert.throws(()=>template33Parse(raw.replace('"members":','"__proto__":{},"members":'),terms));
assert.throws(()=>template33Parse(' '.repeat(24001)+raw,terms));
const big={...t,members:Array.from({length:32},()=>({brief:'汉'.repeat(400)}))};
assert.throws(()=>template33Validate(big,terms));
assert.throws(()=>template33Export(local,[{includeRole:true,role:'PRIVATE_A'}],terms));
assert.throws(()=>template33Export(local,[{includeBrief:true,brief:'token: hidden'}],terms));
const group={group:true,id:'FEDCBA654321',epoch:1,ids:[a,b],kind:'all',host:'',rounds:3,roles:{[a]:{role:'old',brief:'existing',cap:'keep'},[b]:{role:'other',brief:'old brief'}},draft:'do not touch',knowledge:'keep',msgs:[{text:'private'}]};
const initial=JSON.stringify(group);
assert.throws(()=>template33Plan(group,opted,[a,b],false,[a,b],terms));
for(const mapping of [[a],[a,a],[b,a],[a,b,x],[a,x],[a,],new Array(2)])assert.throws(()=>template33Plan(group,opted,mapping,true,[a,b,x],terms));
assert.throws(()=>template33Plan(group,opted,[a,b],true,[a],terms));
const delta=template33Plan(group,opted,[a,b],true,[a,b],terms);
assert.equal(JSON.stringify(group),initial,'planning does not mutate');
assert.deepEqual(Object.keys(delta).sort(),['host','kind','roles','rounds']);
assert.equal(delta.kind,'review');assert.equal(delta.host,b);assert.equal(delta.roles[a].role,'评审员');
assert.equal(delta.roles[a].cap,'keep');assert.deepEqual(delta.roles[b],group.roles[b]);
assert.deepEqual(template33Plan(group,t,[a,b],true,[a,b],terms).roles,group.roles,'default leaves handwritten roles intact');
// Pure GUI interaction harness: no local data, actual application or network.
// Only the explicit buttons invoke copy/save; cancellation and bad mapping
// leave the synthetic group untouched.
(async()=>{
 const source=fs.readFileSync(require.resolve('../src/template33.js'),'utf8'),acts={},nodes=new Map();
 let writes=0,copies=[],outs=[],closed=0;
 const db={accounts:[{id:a,name:'PRIVATE_A'},{id:b,name:'PRIVATE_B'}]};
 const ctx={db,structuredClone,TextEncoder,roles32GroupReady:()=>true,find:id=>db.accounts.find(x=>x.id===id),kinds:{review:'Review'},modal:(title,html)=>outs.push({title,html}),act:(id,fn)=>acts[id]=fn,btn:()=>'',esc:s=>String(s??''),$:q=>nodes.get(q)||{},call:async(op,args)=>{assert.equal(op,'copy','no send/export network calls');copies.push(args.text)},notice:()=>{},error:s=>{throw Error(s)},write:async()=>{writes++},closePop:()=>closed++,screen:'inbox',current:()=>group,showChat:()=>{},refresh:()=>{}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 ctx.template33ExportDialog(local);
 for(let i=0;i<2;i++){
  nodes.set('[data-template33-role="'+i+'"]',{checked:false});nodes.set('[data-template33-roletext="'+i+'"]',{value:'PRIVATE_A'});
  nodes.set('[data-template33-brief="'+i+'"]',{checked:false});nodes.set('[data-template33-brieftext="'+i+'"]',{value:'token: secret'});
 }
 acts.template33Preview();assert.equal(copies.length,0);assert.equal(writes,0);
 await acts.template33Copy();assert.deepEqual(JSON.parse(copies[0]),t);
 ctx.template33Import(group);nodes.set('#template33Paste',{value:JSON.stringify(opted)});acts.template33Parse();
 assert.equal(writes,0);assert.equal(JSON.stringify(group),initial);
 // Canceled preview is simply dismissed; no apply handler invocation.
 ctx.closePop();assert.equal(writes,0);assert.equal(JSON.stringify(group),initial);
 ctx.template33Import(group);acts.template33Parse();
 nodes.set('[data-template33-member="0"]',{value:a});nodes.set('[data-template33-member="1"]',{value:''});
 await assert.rejects(()=>acts.template33Apply());assert.equal(writes,0);assert.equal(JSON.stringify(group),initial);
 nodes.set('[data-template33-member="1"]',{value:b});await acts.template33Apply();
 assert.equal(writes,1);assert.equal(group.kind,'review');assert.deepEqual(group.ids,[a,b]);assert.equal(group.draft,'do not touch');assert.deepEqual(group.msgs,[{text:'private'}]);assert.equal(group.knowledge,'keep');
 assert.equal(copies.length,1);assert.ok(closed>=2);
 console.log('PASS template33 default no private data, all 11 modes, strict JSON and size/text guards, explicit mapping/copy/apply and cancel zero writes/sends');
})().catch(e=>{console.error(e);process.exitCode=1});
