'use strict';
// Independent 3.3 source-only performance contracts. Deterministic synthetic
// fixtures; actual integrated functions; no app startup, files, HTTP or RPC.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),root=path.join(__dirname,'..');
const ctx=vm.createContext({console,structuredClone,performance});
const run=x=>vm.runInContext(x,ctx);
for(const name of ['performance','history33','project32','flow','delivery','collaboration'])
 run(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'));
const api=run(`
const A='000000000001',B='000000000002',C='000000000003',P='000000000004';
let db={v:3,accounts:[{id:A,name:'A'},{id:B,name:'B'},{id:C,name:'C'},{id:P,name:'P',provider:true}],chats:[],projects32:{schema:1,projects:[]}},
    cur,screen='inbox',counter=500000,html='',rpc=0;
const uid=()=> (++counter).toString(16).toUpperCase().padStart(12,'0');
const jobs=new Map(),find=id=>db.accounts.find(a=>a.id===id),byId=id=>db.chats.find(c=>c.id===id),current=()=>cur;
const member=(c,id)=>({...find(id),...(c.roles?.[id]||{})}),slot=(c,id)=>c.slots[id],lockedGroup=c=>c.group&&c.ids.length<2;
const groupDirective=(c,j,m)=>'合成角色 '+m.id,confirm=()=>true,notice=()=>{},nameOf=c=>c.title,stamp=t=>String(t),esc=s=>String(s??'');
const modal=(t,h)=>{html=t+h},act=()=>{},$$=()=>[],call=()=>{rpc++;throw Error('unexpected RPC')};
function deliveryData(n){
 const c={id:'delivery',group:true,epoch:2,ids:[A,B,C,P],slots:{[A]:'as',[B]:'bs',[C]:'cs',[P]:'ps'},msgs:[]};
 for(let i=0;i<n;i+=2){
  const id='q'+i,epoch=i%11===0?1:2,q={id,epoch,author:'me',targets:i%13===0?[A,'x']:i%17===0?[]:[A,B,C,P,A],
   status:i%5===0?'0 条回复':'1 条回复',failed:i%5===1,partial:i%5===2,pending:i%29===0,needsTarget:i%31===0,receipts:{}};
  for(const who of c.ids)q.receipts[who]={code:'turn-'+i+'-'+who,slot:i%23===0?'other':c.slots[who],done:i%19===0,outcome:i%41===0?'not_sent':i%43===0?'unknown':undefined};
  if(i%47===0)delete q.receipts[C].code;if(i%37===0)delete q.receipts[B];
  c.msgs.push(q);
  if(i+1<n)c.msgs.push({id:'r'+i,author:c.ids[i%3],batch:id,turn:'turn-'+i+'-'+c.ids[i%3],epoch:i%7===0?1:2,replaced:i%3===0});
 }
 return c
}
function deliveryQueries(c,index){
 const out=[];for(const p of c.msgs){if(p.author==='me')out.push([absentReplies(c,p,index),c.ids.map(id=>canRead(c,p,id,index))])}
 return out
}
function deliveryMeasure(c,enabled){
 deliveryPerformance.enabled=enabled;const t0=performance.now(),ix=enabled?buildDeliveryRenderIndex(c):null,t1=performance.now();
 const out=deliveryQueries(c,ix),t2=performance.now();return {out,build:t1-t0,hot:t2-t1,total:t2-t0}
}
function historyData(n){
 const c={id:'000000000005',group:true,ids:[A,B],title:'synthetic',epoch:3,topicName:'one',roles:{},slots:{},msgs:[]};
 for(let i=0;i<n-1;i+=2){
  const id=(10000+i).toString(16).toUpperCase().padStart(12,'0'),epoch=i%31===0?2:3,audience=i<16?[A]:[B];
  const p={id,author:'me',name:'me',epoch,at:(i*1103515245%100003),text:'question '+i,targets:[A],project32HistoryRecipients:audience};
  if(i%89===0)p.failed=true;c.msgs.push(p);
  if(c.msgs.length<n-1)c.msgs.push({id:(10001+i).toString(16).toUpperCase().padStart(12,'0'),author:A,name:'member',epoch,at:p.at,
    batch:id,text:'reply '+i,...(i%3===0?{project32Audience:audience}:{}),replaced:i%17===0})
 }
 const origin={id:'000000000009',author:'me',epoch:3,at:1,text:'Current question',quote:'原引用',targets:[A]};
 c.msgs.push(origin);cur=c;db.chats=[c];return {c,origin,j:{origin,plan:[A],allowed:[A],pos:0,kind:'only',summary:false}}
}
function historyMeasure(c,posts,enabled){
 history33Performance.enabled=enabled;const out=[],t0=performance.now(),scan=history33Begin(c);
 const check=p=>out.push(project32HistoryAllowed(c,p,A,[A],scan));
 let i=0,t1,t2;
 try{
  for(;i<Math.min(posts.length,4);i++)check(posts[i]);t1=performance.now();
  if(i<posts.length)check(posts[i++]);t2=performance.now();
  for(;i<posts.length;i++)check(posts[i]);
 }finally{history33End(scan)}
 const t3=performance.now();
 return {out,cold:t1-t0,build:t2-t1,hot:t3-t2,total:t3-t0}
}
function promptCase(t,enabled){
 history33Performance.enabled=enabled;
 delete t.origin.project32AttemptAudiences;delete t.origin.project32HistoryRecipients;
 jobs.clear();jobs.set(t.c.id,t.j);cur=t.c;db.chats=[t.c];
 const out=promptFor(t.c,t.j,'000000000099');
 return {out,audience:t.origin.project32HistoryRecipients,attempts:t.origin.project32AttemptAudiences}
}
function boardCase(c,enabled){
 history33Performance.enabled=enabled;db.chats=Array.isArray(c)?c:[c];jobs.clear();
 for(const chat of db.chats){const p=chat.msgs.find(x=>x.author==='me'&&x.epoch===chat.epoch);if(p)jobs.set(chat.id,{origin:p,phase:'active'})}
 taskBoard();return html
}
function projectSetup(t){
 cur=t.c;db.chats=[t.c];db.projects32={schema:1,projects:[]};
 const p=project32Project('fixture project'),item=project32Item(p,null,'资料','TEST_SCOPE_SECRET',{kind:'manual',label:'fixture'},true);
 project32Select(t.c,[{projectId:p.id,projectVersion:1,itemId:item.id,version:1}]);
 const capture=project32Capture(t.c,[A],{foreground:true});if(!capture.ok||!capture.scope)throw Error('scope setup failed');
 t.j.project32Scope=capture.scope;return {p,item}
}
({A,B,C,deliveryData,deliveryMeasure,historyData,historyMeasure,promptCase,boardCase,projectSetup,project32Item,project32HistoryAudience,
  project32HistoryAllowed,history33Begin,history33End,history33FindOrigin,history33Stats,buildDeliveryRenderIndex,deliveryRenderAuthors,
  deliveryRenderTurnSeen,deliveryQueries,history33ArchiveEmpty,history33TopTasks,setDelivery:x=>deliveryPerformance.enabled=x,
  setHistory:x=>history33Performance.enabled=x,rpcs:()=>rpc})`);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
function contract(){
 const d=api.deliveryData(1000),old=api.deliveryMeasure(d,false),fast=api.deliveryMeasure(d,true);same(old.out,fast.out);
 api.setDelivery(true);const index=api.buildDeliveryRenderIndex(d);d.msgs.push({id:'new'});
 assert.equal(api.deliveryRenderAuthors(d,d.msgs[0],index),null);assert.equal(api.deliveryRenderTurnSeen(d,'x',index),null);
 same(api.deliveryMeasure(d,false).out,api.deliveryMeasure(d,true).out);
 const h=api.historyData(1000),baseline=api.promptCase(h,false),opt=api.promptCase(h,true);same(baseline,opt);
 assert.ok(opt.out.includes('原引用'));assert.ok(!opt.out.includes('reply 998'));
 assert.equal(api.project32HistoryAllowed(h.c,h.c.msgs[3],api.B,[api.B]),false);
 h.c.msgs[2].text='modified';same(api.promptCase(h,false),api.promptCase(h,true));
 const orphan=h.c.msgs.find(p=>p.batch&&p.epoch===3&&!p.project32Audience);
 h.c.msgs.splice(h.c.msgs.findIndex(p=>p.id===orphan.batch),1);
 same(api.project32HistoryAudience(h.c,orphan),[]);
 same(api.promptCase(h,false),api.promptCase(h,true));
 const relevant=h.c.msgs.find(p=>p.batch&&p.epoch===3);
 h.c.msgs.unshift({id:relevant.batch,epoch:3,project32HistoryRecipients:[api.A]},{id:relevant.batch,epoch:3,project32HistoryRecipients:[api.B]});
 same(api.historyMeasure(h.c,Array(10).fill(relevant),false).out,api.historyMeasure(h.c,Array(10).fill(relevant),true).out);
 const s=api.history33Begin(h.c);for(let i=0;i<6;i++)api.history33FindOrigin(h.c,relevant,s);
 const oldMsgs=h.c.msgs;h.c.msgs=h.c.msgs.slice();assert.equal(api.history33FindOrigin(h.c,relevant,s),null);api.history33End(s);
 h.c.msgs=oldMsgs;h.c.epoch++;h.c.topicName='changed';same(api.promptCase(h,false),api.promptCase(h,true));
 const scoped=api.historyData(1000),{p,item}=api.projectSetup(scoped);
 const p0=api.promptCase(scoped,false),p1=api.promptCase(scoped,true);same(p0,p1);
 assert.ok(p1.out.includes('TEST_SCOPE_SECRET'));same(p1.audience,[api.A]);
 api.project32Item(p,item,'资料','updated',{kind:'manual',label:'fixture'},true);
 for(const flag of [false,true])assert.throws(()=>api.promptCase(scoped,flag),/项目引用范围或版本/);
 const board=api.historyData(1000);board.c.msgs.forEach((m,i)=>{if(i%5===0)m.at=10});
 same(api.boardCase(board.c,false),api.boardCase(board.c,true));
 board.c.msgs.find(m=>m.author==='me'&&m.epoch===board.c.epoch).at='invalid';
 same(api.boardCase(board.c,false),api.boardCase(board.c,true));
 const r={topic:'旧题',posts:[{text:'甲'},{text:'乙'}]};
 for(const q of ['', '甲 乙','丙']){const legacy=[r.topic,...r.posts.map(p=>p.text)].join(' ').toLowerCase().includes(q);assert.equal(api.history33ArchiveEmpty(r,q)||legacy,legacy)}
 assert.equal(api.rpcs(),0);
}
contract();
function boardShapes(n){
 const one=order=>{const c=api.historyData(n).c;c.msgs.forEach((m,i)=>{if(order==='ascending')m.at=i;else if(order==='descending')m.at=n-i;else if(order==='near')m.at=i+(i%30===0?1000:0);else if(order==='tie')m.at=10});return c};
 const multi=[api.historyData(Math.floor(n/2)).c,api.historyData(Math.ceil(n/2)).c];
 multi.forEach((c,j)=>{c.id='group-'+j;c.title='group-'+j;c.msgs.forEach((m,i)=>m.at=i+(j?100:-100))});
 return {random:one('random'),ascending:one('ascending'),descending:one('descending'),near:one('near'),tie:one('tie'),multi};
}
function boardShapeContracts(){
 for(const [shape,c] of Object.entries(boardShapes(1000))){
  const old=api.boardCase(c,false),before=api.history33Stats(),next=api.boardCase(c,true),after=api.history33Stats();same(old,next);
  if(shape==='random')assert.equal(after.board,before.board+1,'random keeps heap');
  else assert.equal(after.boardNaturalFallback,before.boardNaturalFallback+1,shape+' uses natural-order fallback');
 }
 console.log('PASS full board HTML equality and path choices: random, ascending, descending, near-ordered, ties, multi-chat and active priority');
}
boardShapeContracts();
const N=Number(process.env.MUSEHUB_LEAN33_N||25000),samples=Number(process.env.MUSEHUB_LEAN33_SAMPLES||3),warmups=Number(process.env.MUSEHUB_LEAN33_WARMUPS||1);
assert.ok(Number.isInteger(N)&&N>=1000&&N<=25000&&Number.isInteger(samples)&&samples>=3&&samples<=20&&Number.isInteger(warmups)&&warmups>=0&&warmups<=5);
const percentile=(x,q)=>[...x].sort((a,b)=>a-b)[Math.ceil(x.length*q)-1],f=x=>x.toFixed(3);
function report(name,a,b,fields){
 for(const k of fields){
  const l0=percentile(a.map(x=>x[k]),.5),l1=percentile(a.map(x=>x[k]),.95),r0=percentile(b.map(x=>x[k]),.5),r1=percentile(b.map(x=>x[k]),.95);
  console.log(name+' '+k+' p50/p95 ms: old '+f(l0)+'/'+f(l1)+'; fast '+f(r0)+'/'+f(r1))
 }
}
function test(name,fn,fields){
 let expected;const old=[],fast=[];
 for(let i=-warmups;i<samples;i++){
  for(const enabled of i%2===0?[false,true]:[true,false]){
   const v=fn(enabled);
   if(expected===undefined)expected=JSON.stringify(v.out);else assert.equal(JSON.stringify(v.out),expected,name+' exact equality');
   if(i>=0)(enabled?fast:old).push(v)
  }
 }
 report(name,old,fast,fields);console.log('PASS exact '+name+' outputs')
}
function total(fn){const start=performance.now(),out=fn();return {out,total:performance.now()-start}}
console.log('Node '+process.version+'; '+N+' synthetic messages; '+samples+' samples and '+warmups+' warmups; p95 from small sample is observational, not a latency SLA');
if(process.env.MUSEHUB_LEAN33_BOARD_ONLY!=='1'){
 const d=api.deliveryData(N);
 test('delivery index',on=>api.deliveryMeasure(d,on),['build','hot','total']);
 const h=api.historyData(N),posts=h.c.msgs.filter(p=>p.batch);
 test('history origin',on=>api.historyMeasure(h.c,posts,on),['cold','build','hot','total']);
 test('history full prompt',on=>total(()=>api.promptCase(h,on)),['total']);
}
for(const [shape,c] of Object.entries(boardShapes(N)))test(shape+' task board top50',on=>total(()=>api.boardCase(c,on)),['total']);
assert.equal(api.rpcs(),0);
console.log('PASS baseline contracts: exact output equality, scope isolation, orphan handling, source changes, stable ties, no network or app; history build is fifth lookup incl that query; no persistent cache; stats '+JSON.stringify(api.history33Stats()));
