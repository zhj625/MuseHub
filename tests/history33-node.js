'use strict';
// No browser, account, user data or network. Actual JS modules; deterministic synthetic state.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks'),root=path.join(__dirname,'..');
const ctx=vm.createContext({console,structuredClone});
const run=x=>vm.runInContext(x,ctx);
for(const name of ['history33','project32','flow','collaboration'])run(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'));
const api=run(`
const A='000000000001',B='000000000002';
let db={v:3,accounts:[{id:A,name:'A'},{id:B,name:'B'}],chats:[],projects32:{schema:1,projects:[]}},cur,screen='inbox',counter=500000,html='';
const uid=()=> (++counter).toString(16).toUpperCase().padStart(12,'0');
const jobs=new Map(),find=id=>db.accounts.find(a=>a.id===id),byId=id=>db.chats.find(c=>c.id===id),current=()=>cur;
const member=(c,id)=>({...find(id),...(c.roles?.[id]||{})});
const groupDirective=(c,j,m)=>'合成角色 '+m.id;
const confirm=()=>true,notice=()=>{},nameOf=c=>c.title,stamp=t=>String(t),esc=s=>String(s??'');
const modal=(t,h)=>{html=t+h},act=()=>{},$$=()=>[];
let rpc=0;const call=()=>{rpc++;throw Error('unexpected RPC')};
function dataset(n){
 const c={id:'000000000003',group:true,ids:[A,B],title:'synthetic',epoch:3,topicName:'one',roles:{},slots:{},msgs:[]};
 for(let i=0;i<n-1;i+=2){
   const id=(10000+i).toString(16).toUpperCase().padStart(12,'0'),epoch=i%31===0?2:3;
   const audience=i<16?[A]:[B],p={id,author:'me',name:'me',epoch,at:(i*1103515245%100003),text:'question '+i,targets:[A],project32HistoryRecipients:audience};
   if(i%89===0)p.failed=true;
   c.msgs.push(p);
   if(c.msgs.length<n-1)c.msgs.push({id:(10001+i).toString(16).toUpperCase().padStart(12,'0'),author:A,name:'member',epoch,at:p.at,
     batch:id,text:'reply '+i,...(i%3===0?{project32Audience:audience}:{}),replaced:i%17===0});
 }
 const origin={id:'000000000009',author:'me',epoch:3,at:1,text:'Current question',quote:'原引用',targets:[A]};
 c.msgs.push(origin);
 cur=c;db.chats=[c];return {c,origin,j:{origin,plan:[A],allowed:[A],pos:0,kind:'only',summary:false}}
}
function promptCase(t,enabled){
 history33Performance.enabled=enabled;
 delete t.origin.project32AttemptAudiences;delete t.origin.project32HistoryRecipients;
 jobs.clear();jobs.set(t.c.id,t.j);cur=t.c;db.chats=[t.c];
 const out=promptFor(t.c,t.j,'000000000099');
 return {out,audience:t.origin.project32HistoryRecipients,attempts:t.origin.project32AttemptAudiences}
}
function boardCase(c,enabled){
 history33Performance.enabled=enabled;db.chats=[c];jobs.clear();
 const p=c.msgs.find(x=>x.author==='me'&&x.epoch===c.epoch);jobs.set(c.id,{origin:p,phase:'active'});
 taskBoard();return html
}
function audienceCase(c,posts,enabled){
 history33Performance.enabled=enabled;const s=history33Begin(c);
 try{return posts.map(p=>project32HistoryAudience(c,p,s))}finally{history33End(s)}
}
function projectSetup(t){
 cur=t.c;db.chats=[t.c];db.projects32={schema:1,projects:[]};
 const p=project32Project('合成项目'),item=project32Item(p,null,'资料','TEST_SCOPE_SECRET',{kind:'manual',label:'fixture'},true);
 project32Select(t.c,[{projectId:p.id,projectVersion:1,itemId:item.id,version:1}]);
 const capture=project32Capture(t.c,[A],{foreground:true});if(!capture.ok||!capture.scope)throw Error('scope setup failed');
 t.j.project32Scope=capture.scope;
 return {p,item}
}
({dataset,promptCase,boardCase,audienceCase,projectSetup,history33Stats,history33Begin,history33End,history33FindOrigin,
  history33ArchiveEmpty,history33TopTasks,project32HistoryAudience,project32ReplyMeta,project32Item,
  setEnabled:x=>history33Performance.enabled=x,rpcs:()=>rpc,A,B})`);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
function checkEdges(){
 const t=api.dataset(1000);
 const old=api.promptCase(t,false),fast=api.promptCase(t,true);same(old,fast);
 assert.ok(fast.out.includes('原引用'));assert.ok(!fast.out.includes('reply 998'));
 const {c}=t;
 // Mutate a same-length history record, then compare fresh prompt scopes.
 const first=c.msgs[2];first.text='modified text';first.project32HistoryRecipients=[api.B];
 same(api.promptCase(t,false),api.promptCase(t,true));
 // Remove an origin; orphaned response never widens authorization.
 const target=c.msgs.find(p=>p.batch&&p.epoch===3&&!p.project32Audience);
 const originIndex=c.msgs.findIndex(p=>p.id===target.batch);c.msgs.splice(originIndex,1);
 same(api.audienceCase(c,[target,target,target,target,target,target],false),api.audienceCase(c,[target,target,target,target,target,target],true));
 same(api.project32HistoryAudience(c,target),[]);
 same(api.promptCase(t,false),api.promptCase(t,true));
 // Duplicate ID, same/different epoch, first-hit strict equality.
 const sample=c.msgs.find(p=>p.batch&&p.epoch===3);
 c.msgs.unshift({id:sample.batch,epoch:3,project32HistoryRecipients:[api.A]},{id:sample.batch,epoch:3,project32HistoryRecipients:[api.B]},{id:sample.batch,epoch:8,project32HistoryRecipients:[api.B]});
 const posts=Array(10).fill(sample);same(api.audienceCase(c,posts,false),api.audienceCase(c,posts,true));
 // Index rejects replaced arrays/epochs/length, and ends after one synchronous scan.
 api.setEnabled(true);const s=api.history33Begin(c);for(let i=0;i<6;i++)api.history33FindOrigin(c,sample,s);
 const saved=c.msgs;c.msgs=c.msgs.slice();assert.equal(api.history33FindOrigin(c,sample,s),null);
 api.history33End(s);assert.equal(api.history33FindOrigin(c,sample,s),null);
 c.msgs=saved;c.topicName='other';c.epoch=4;
 same(api.promptCase(t,false),api.promptCase(t,true));
 // Explicit real project selection, allowed recipient, full source contents;
 // subsequent project version change is rejected in BOTH switches.
 const scoped=api.dataset(1000),{p,item}=api.projectSetup(scoped);
 const a=api.promptCase(scoped,false),b=api.promptCase(scoped,true);same(a,b);
 assert.ok(b.out.includes('TEST_SCOPE_SECRET'));same(b.audience,[api.A]);
 api.project32Item(p,item,'资料','changed',{kind:'manual',label:'fixture'},true);
 assert.throws(()=>api.promptCase(scoped,false),/项目引用范围或版本/);
 assert.throws(()=>api.promptCase(scoped,true),/项目引用范围或版本/);
 // Task board output equality, stable ties and malformed timestamp fallback.
 const bt=api.dataset(1000);for(let i=0;i<bt.c.msgs.length;i+=5)bt.c.msgs[i].at=10;
 same(api.boardCase(bt.c,false),api.boardCase(bt.c,true));
 const wrong=bt.c.msgs.find(p=>p.author==='me'&&p.epoch===bt.c.epoch);wrong.at='bad';
 same(api.boardCase(bt.c,false),api.boardCase(bt.c,true));
 const record={topic:'旧题',posts:[{text:'甲'}, {text:'乙'}]};
 const oldArchive=s=>[record.topic,...record.posts.map(p=>p.text)].join(' ').toLowerCase().includes(s);
 api.setEnabled(true);for(const s of ['', '甲 乙', '丙'])assert.equal(api.history33ArchiveEmpty(record,s)||oldArchive(s),oldArchive(s));
 assert.equal(api.rpcs(),0);
 console.log('PASS exact history/prompt/taint, explicit scope, mutation/deletion/topic switch, stable board, fallback, archive; 0 RPC');
}
checkEdges();
const sizes=(process.env.MUSEHUB_HISTORY33_SIZES||'100,1000,10000,25000').split(',').map(Number);
const samples=Number(process.env.MUSEHUB_HISTORY33_SAMPLES||5);
assert.ok(sizes.every(n=>Number.isInteger(n)&&n>=2&&n<=25000)&&Number.isInteger(samples)&&samples>=3&&samples<=30);
const p=(xs,q)=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1];
const fmt=n=>n.toFixed(3);
function measure(fn,n,expected){
 const old=[],fast=[];
 for(let i=0;i<2;i++){same(fn(false),expected);same(fn(true),expected)}
 for(let i=0;i<n;i++){
  for(const flag of i%2?[true,false]:[false,true]){
   const t=performance.now(),value=fn(flag),elapsed=performance.now()-t;
   (flag?fast:old).push(elapsed);same(value,expected)
  }
 }
 return [p(old,.5),p(old,.95),p(fast,.5),p(fast,.95)]
}
console.log('Node '+process.version+'; actual integrated JS, synthetic; '+samples+' samples (25k capped at 3), 2 warmups; build cost included');
for(const size of sizes){
 const t=api.dataset(size),n=size>=25000?Math.min(3,samples):samples;
 for(const [label,fn] of [['prompt scope/history',on=>api.promptCase(t,on)],['task board top50',on=>api.boardCase(t.c,on)]]){
  const expected=fn(false),[a,b,c,d]=measure(fn,n,expected);
  console.log(size+' messages · '+label+' ('+n+' samples): legacy p50/p95 '+fmt(a)+'/'+fmt(b)+' ms; optimized '+fmt(c)+'/'+fmt(d)+' ms; '+(a/c).toFixed(2)+'x/'+(b/d).toFixed(2)+'x; exact match')
 }
}
assert.equal(api.rpcs(),0);
console.log('PASS all synthetic cases; stats '+JSON.stringify(api.history33Stats())+'; no network, no DOM rendering measurement');
