'use strict';
// Synthetic only. No app boot, accounts, HTTP, or persistent state.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,'src',file+'.js'),'utf8');
const flow=read('flow'),delivery=read('delivery');
const ctx=vm.createContext({console});
function extract(src,name){
  const start=src.indexOf('function '+name+'(');
  assert.ok(start>=0,'missing '+name);
  const end=src.indexOf('\n}',start);
  assert.ok(end>=0,'missing function end '+name);
  return src.slice(start,end+2)
}
function once(src,old,next){
  assert.equal(src.split(old).length,2,'unexpected source; recheck hot path: '+old);
  return src.replace(old,next)
}
const oldAbsent=extract(flow,'absentReplies'),oldRead=extract(delivery,'canRead');
const oldMissingScan='new Set(c.msgs.filter(x=>x.batch===p.id&&!x.replaced).map(x=>x.author))';
const oldTurnScan='c.msgs.some(m=>m.turn===q.code)';
// Before integration, mechanically instrument the actual original functions.
// After integration, the actual functions accept a render index; their omitted-index
// call is still the legacy path. Exact source assertions prevent benchmarking a drifted copy.
let integrated=oldAbsent.includes('deliveryRenderAuthors')&&oldRead.includes('deliveryRenderTurnSeen');
assert.ok(integrated||(!oldAbsent.includes('deliveryRenderAuthors')&&!oldRead.includes('deliveryRenderTurnSeen')),'partial delivery-index integration');
let fastAbsent=integrated?oldAbsent:once(once(oldAbsent,'absentReplies(c,p)','absentReplies(c,p,index)'),oldMissingScan,'(deliveryRenderAuthors(c,p,index)??'+oldMissingScan+')');
let fastRead=integrated?oldRead:once(once(oldRead,'canRead(c,p,id)','canRead(c,p,id,index)'),oldTurnScan,'(deliveryRenderTurnSeen(c,q.code,index)??'+oldTurnScan+')');
assert.ok(fastAbsent.includes(oldMissingScan)&&fastRead.includes(oldTurnScan),'legacy fallback required');
fastAbsent=once(fastAbsent,'function absentReplies(','function fastAbsent(');
fastRead=once(fastRead,'function canRead(','function fastRead(');
vm.runInContext(read('performance')+'\n'+oldAbsent+'\n'+oldRead+'\n'+fastAbsent+'\n'+fastRead,ctx);
const api=vm.runInContext(`
const accounts=new Map([['a',{}],['b',{}],['c',{}],['p',{provider:true}],['x',{}]]);
const find=id=>accounts.get(id);
const slot=(c,id)=>c.slots[id];
const lockedGroup=c=>c.group&&c.ids.length<2;
function dataset(n){
  const c={id:'sample',group:true,epoch:2,ids:['a','b','c','p'],slots:{a:'as',b:'bs',c:'cs',p:'ps'},msgs:[]};
  for(let i=0;i<n;i+=2){
    const id='q'+i,epoch=i%11===0?1:2;
    const q={id,epoch,author:'me',targets:i%13===0?['a','x']:i%17===0?[]:['a','b','c','p','a'],
      status:i%5===0?'0 条回复':'1 条回复',failed:i%5===1,partial:i%5===2,pending:i%29===0,needsTarget:i%31===0,receipts:{}};
    for(const who of c.ids){
      q.receipts[who]={code:'turn-'+i+'-'+who,slot:i%23===0?'other':c.slots[who],done:i%19===0,outcome:i%41===0?'not_sent':i%43===0?'unknown':undefined}
    }
    if(i%47===0)delete q.receipts.c.code; // exact undefined semantics
    if(i%37===0)delete q.receipts.b;
    c.msgs.push(q);
    if(i+1<n)c.msgs.push({id:'r'+i,author:c.ids[i%3],batch:id,turn:'turn-'+i+'-'+c.ids[i%3],
      epoch:i%7===0?1:2,replaced:i%3===0});
  }
  return c
}
function queries(c,index,useFast){
  const out=[];
  for(const p of c.msgs){
    if(p.author!=='me')continue;
    const missing=useFast?fastAbsent(c,p,index):absentReplies(c,p);
    const reads=c.ids.map(id=>useFast?fastRead(c,p,id,index):canRead(c,p,id));
    out.push([missing,reads]);
  }
  return out
}
function legacy(c){return queries(c,null,false)}
function fast(c){return queries(c,buildDeliveryRenderIndex(c),true)}
function fallback(c){deliveryPerformance.enabled=false;try{return fast(c)}finally{deliveryPerformance.enabled=true}}
({dataset,legacy,fast,fallback,buildDeliveryRenderIndex,deliveryRenderAuthors,deliveryRenderTurnSeen,fastRead,fastAbsent,absentReplies,canRead})`,ctx);
function same(a,b){assert.equal(JSON.stringify(a),JSON.stringify(b))}
function edges(){
  const c=api.dataset(100);
  same(api.legacy(c),api.fast(c));
  same(api.legacy(c),api.fallback(c));
  const ix=api.buildDeliveryRenderIndex(c);
  c.msgs.push({id:'x'});assert.equal(api.deliveryRenderAuthors(c,c.msgs[0],ix),null);
  assert.equal(api.deliveryRenderTurnSeen(c,'x',ix),null);
  const q={id:'special',author:'me',epoch:2,failed:true,targets:['a'],receipts:{a:{code:undefined,slot:'as'}}};
  c.msgs.push(q,{author:'a',batch:'special',turn:NaN,replaced:true});
  same(api.legacy(c),api.fast(c));
  const fresh=api.buildDeliveryRenderIndex(c);
  assert.equal(api.fastRead(c,q,'a',fresh),api.canRead(c,q,'a'));
  same(api.fastAbsent(c,q,fresh),api.absentReplies(c,q));
  const priv={...c,group:false,ids:['a']};
  same(api.legacy(priv),api.fast(priv))
}
edges();
const runs=Number(process.env.MUSEHUB_PERF_RUNS||20);
assert.ok(Number.isInteger(runs)&&runs>=5&&runs<=100,'use 5..100 samples');
function percentile(values,p){
  const a=[...values].sort((x,y)=>x-y);return a[Math.ceil(a.length*p)-1]
}
const stats=xs=>({p50:percentile(xs,.5),p95:percentile(xs,.95)});
const ms=x=>x.toFixed(3);
console.log('delivery index; synthetic messages only; '+(integrated?'real integrated functions':'guard-preserving source-instrumented candidate')+'; Node '+process.version+'; '+runs+' samples, 2 warmups');
const sizes=(process.env.MUSEHUB_PERF_SIZES||'100,1000,10000,25000').split(',').map(Number);
assert.ok(sizes.length&&sizes.every(n=>Number.isInteger(n)&&n>=2&&n<=25000),'use synthetic sizes 2..25000');
for(const n of sizes){
  const c=api.dataset(n),expected=api.legacy(c);
  same(expected,api.fast(c));same(expected,api.fallback(c));
  for(let i=0;i<2;i++){api.legacy(c);api.fast(c)}
  const old=[],next=[];
  function timed(fn,list){const t=performance.now();const result=fn(c);list.push(performance.now()-t);same(expected,result)}
  for(let i=0;i<runs;i++){
    if(i%2){timed(api.fast,next);timed(api.legacy,old)}
    else{timed(api.legacy,old);timed(api.fast,next)}
  }
  const a=stats(old),b=stats(next);
  console.log(n+' messages; legacy p50/p95 '+ms(a.p50)+'/'+ms(a.p95)+' ms; candidate p50/p95 '+ms(b.p50)+'/'+ms(b.p95)+' ms; p50/p95 '+(a.p50/b.p50).toFixed(2)+'x/'+(a.p95/b.p95).toFixed(2)+'x; exact output match')
}
console.log('PASS synthetic delivery queries, fallback, stale length guard, edge cases; build cost included; no DOM/network benchmark');
