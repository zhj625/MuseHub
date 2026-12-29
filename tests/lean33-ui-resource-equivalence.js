'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const candidate=path.resolve(__dirname,'..','src');
const baseline=path.resolve(process.env.MUSEHUB_LEAN33_BASELINE_SRC||path.join(__dirname,'..','..','baseline','src'));
assert.notEqual(candidate.toLowerCase(),baseline.toLowerCase(),'baseline and candidate must be separate');
const source=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
const stats=(dir,file)=>{const b=fs.readFileSync(path.join(dir,file));return {bytes:b.length,lines:b.toString('utf8').split(/\r?\n/).length,sha256:crypto.createHash('sha256').update(b).digest('hex')}};
function checkUI(dir){
 const c=vm.createContext({console,Date:class extends Date{static now(){return 1700000000000}}});
 vm.runInContext(source(dir,'ui.js'),c);
 return vm.runInContext(`
 const a={id:'aa',name:'Alice',group:'Team',role:'Researcher'},b={id:'bb',name:'Bob',group:'Other',role:'Critic'};
 const c1={id:'chat-a',group:false,ids:[a.id],msgs:[{id:'msg1',author:'me',text:'first alpha'},{id:'msg2',author:'aa',text:'second alpha',name:'Alice'}],draft:'',pinned:false,unread:1,when:1700000000000};
 const c2={id:'chat-b',group:false,ids:[b.id],msgs:[],draft:'note',pinned:true,unread:0,when:1700000000100};
 const c3={id:'group',group:true,ids:[a.id,b.id],msgs:[{id:'g1',author:'bb',text:'alpha group',name:'Bob'}],title:'Group',draft:'',pinned:false,unread:2,when:1700000000200};
 const db={accounts:[a,b],chats:[c1,c2,c3]},find=id=>db.accounts.find(x=>x.id===id),byId=id=>db.chats.find(x=>x.id===id),nameOf=c=>c.group?c.title:find(c.ids[0]).name;
 let screen,filter,activeId='chat-a',mode='',events=[],queries=0,html='',nodes=[],other=0,rpc=0;
 const list={set innerHTML(v){html=v;nodes=[...v.matchAll(/data-thread="([^"]+)"/g)].map(x=>({dataset:{thread:x[1]}}))},get innerHTML(){return html}};
 const $=s=>s==='#list'?list:null;
 const $$=s=>{if(s==='[data-thread]'){queries++;return nodes}return []};
 const esc=x=>String(x??''),icon=x=>'<i>'+x+'</i>',face=x=>'<f>'+x.name+'</f>',stateBadge=x=>'badge-'+x,otherList=()=>other++;
 const threadMenu=c=>events.push(['menu',c.id]),manageAccount=a=>events.push(['manage',a.id]),openMember=(c,id)=>events.push(['open',c.id,id]);
 const directState=id=>id==='bb'?'待登录或验证':'已接入',call=()=>{rpc++;throw Error('unexpected RPC')};
 enter=(c,hit)=>events.push(['enter',c.id,hit??null]);
 function fixture(s,q,m){
  screen=s;filter=q;mode=m;events=[];queries=0;other=0;html='';nodes=[];
  renderList();
  const handlers=nodes.map(b=>[b.dataset.thread,typeof b.oncontextmenu,typeof b.onclick]);
  // Standard DOM handler assignment is synchronous and cannot dispatch a click
  // mid-list construction. Compare actual handlers per node and dispatch order.
  for(const node of nodes){node.oncontextmenu({preventDefault:()=>events.push(['prevent',node.dataset.thread])});node.onclick()}
  return {html,handlers,events,queries,other,rpc}
 }
 [fixture('inbox','alpha',''),fixture('inbox','',''),fixture('inbox','','--ui'),fixture('accounts','',''),fixture('groups','',''),fixture('people','',''),fixture('files','',''),fixture('settings','','')]
 `,c);
}
const tick=()=>new Promise(r=>setImmediate(r));
async function checkResource(dir){
 let boxes=[],current,open=true,gates=[],calls=[],buttons={},timers=new Map(),nextId=1;
 const popup={get open(){return open}};
 const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
 const ctx=vm.createContext({console,Date:class extends Date{static now(){return 1700000000000}},
  call:op=>{calls.push(op);const g=deferred();gates.push(g);return g.promise},
  modal:(title,html)=>{open=true;current={innerHTML:'读取中…'};boxes.push({title,html,box:current})},
  btn:(id,label)=>id+':'+label,act:(id,f)=>{buttons[id]=f},$:id=>id==='#popup'?popup:id==='#resource33Host'?current:null,
  setTimeout:f=>{const id=nextId++;timers.set(id,f);return id},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(source(dir,'resource33.js'),ctx);
 const api=vm.runInContext('({panel:resource33Panel,read:resource33ReadHost,view:resource33HostView})',ctx);
 const raw={webviews:3,browserProcesses:4,hostWorkingSetBytes:5242880,browserWorkingSetBytes:10485760,sampledAt:1700000000000,processCoverage:'webview2'};
 const result=[];
 function snapshot(label){result.push({label,calls:calls.slice(),boxes:boxes.map(x=>({title:x.title,html:x.html,body:x.box.innerHTML})),open,timers:timers.size})}
 function reset(){boxes=[];current=null;open=true;gates=[];calls=[];buttons={};timers.clear()}
 // Successful and failed RPC both clear the exact retained probe.
 let q=api.panel();await tick();assert.equal(calls.length,1);gates[0].resolve(raw);await q;snapshot('success');
 q=buttons.resource33Refresh();await tick();assert.equal(calls.length,2);gates[1].reject(Error('fixture failure'));await q;snapshot('failure-after-refresh');
 q=buttons.resource33Refresh();await tick();assert.equal(calls.length,3);gates[2].resolve(raw);await q;snapshot('probe-released-after-rejection');
 reset();
 // Two modal generations share one host probe; only newest may be rendered.
 const first=api.panel(),second=buttons.resource33Refresh();await tick();assert.equal(calls.length,1);
 gates[0].resolve(raw);await Promise.all([first,second]);assert.equal(boxes[0].box.innerHTML,'读取中…');assert.notEqual(boxes[1].box.innerHTML,'读取中…');snapshot('stale-generation');
 reset();
 // Closing a popup before the host settles never updates hidden UI.
 q=api.panel();await tick();open=false;gates[0].resolve(raw);await q;assert.equal(boxes[0].box.innerHTML,'读取中…');snapshot('closed-popup');
 reset();
 // Same-generation host node replaced before completion must not write into it.
 q=api.panel();await tick();current={innerHTML:'replacement'};gates[0].resolve(raw);await q;assert.equal(current.innerHTML,'replacement');assert.equal(boxes[0].box.innerHTML,'读取中…');snapshot('replaced-node');
 reset();
 // Timeout doesn't restart the host probe; refresh while unresolved shares it.
 q=api.panel();await tick();assert.equal(calls.length,1);for(const f of [...timers.values()])f();await q;snapshot('timeout');
 const again=buttons.resource33Refresh();await tick();assert.equal(calls.length,1);gates[0].resolve(raw);await again;snapshot('refresh-reuses-pending');
 assert.equal(timers.size,0);return result
}
(async()=>{
 const old=checkUI(baseline),next=checkUI(candidate);
 assert.equal(old.length,next.length);
 for(let i=0;i<old.length;i++){
  const {queries:before,...a}=old[i],{queries:after,...b}=next[i];assert.equal(JSON.stringify(b),JSON.stringify(a),'render/click/contextmenu fixture '+i);
  assert.equal(a.rpc,0);assert.ok(after<=before);
  if(a.handlers.length)assert.equal(after,1)
 }
 const oldRes=await checkResource(baseline),newRes=await checkResource(candidate);assert.deepEqual(newRes,oldRes);
 console.log('PASS unchanged UI HTML/handlers/click behavior across '+old.length+' fixtures; [data-thread] DOM query reduced to one; no RPC');
 console.log('PASS identical resource33 RPC traces/HTML across '+oldRes.length+' success/failure/stale/close/timeout/refresh cases');
 for(const file of ['ui.js','resource33.js']){
  const a=stats(baseline,file),b=stats(candidate,file);
  console.log(file+' baseline '+JSON.stringify(a)+' candidate '+JSON.stringify(b)+' delta bytes='+(b.bytes-a.bytes)+' delta physical-lines='+(b.lines-a.lines))
 }
})().catch(e=>{console.error(e);process.exitCode=1});
