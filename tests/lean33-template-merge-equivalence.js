'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
// Read only the immutable sibling's source and the candidate's source.
// No project data, account configuration, application runtime or host RPC.
const candidate=path.resolve(__dirname,'..','src');
const baseline=path.resolve(process.argv[2]||path.resolve(__dirname,'..','..','baseline','src'));
assert.notEqual(candidate,baseline,'differential baseline must be independent');
const modules=['messages.js','roles32.js','workflows32.js','backup.js'];
function context(root){
 const ctx=vm.createContext({structuredClone,console});
 vm.runInContext("let fixtureId=9000,writes=0,hostCalls=0;const uid=()=> (++fixtureId).toString(16).toUpperCase().padStart(12,'0');const call=()=>{hostCalls++;throw Error('unexpected host call')};",ctx);
 for(const name of modules)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:path.join(root,name)});
 vm.runInContext("write=()=>{writes++;throw Error('unexpected write')};",ctx);
 return ctx;
}
const base=context(baseline),lean=context(candidate);
const clone=v=>structuredClone(v),json=v=>JSON.stringify(v);
const id=n=>n.toString(16).toUpperCase().padStart(12,'0');
const role=(n,at=1,deleted=false,label='role '+n)=>({id:id(n),name:'template '+n,role:label,brief:'description',updatedAt:at,deleted});
const workflow=(n,at=1,deleted=false,mode='parallel')=>({id:id(n),name:'workflow '+n,mode,rounds:2,host:id(8001),members:[id(8000),id(8001)],assignments:[{accountId:id(8000),role:'reviewer',brief:'one'},{accountId:id(8001),role:'assistant',brief:'two'}],updatedAt:at,deleted});
const store=templates=>({schema:1,templates});
const globals={roles32:'roles32Merge',workflows32:'workflows32Merge'};
let checked=0;
function invoke(ctx,field,nextArg,currentArg){
 const next=clone(nextArg),current=clone(currentArg),beforeNext=json(next),beforeCurrent=json(current),oldStore=next?.[field],oldStoreText=json(oldStore);
 let result,error;
 try{result=ctx[globals[field]](next,current)}catch(e){error={name:e.name,message:e.message}}
 assert.equal(json(current),beforeCurrent,'current input was mutated');
 if(error)assert.equal(json(next),beforeNext,'failing merge changed next');
 else{
  assert.equal(result,next,'merge must return original next identity');
  const before=clone(nextArg);
  if(before&&typeof before==='object'){delete before[field];const after=clone(next);delete after[field];assert.equal(json(after),json(before),'unrelated fields were changed')}
  if(oldStore!==undefined){assert.notEqual(next[field],oldStore);assert.equal(json(oldStore),oldStoreText,'prior next store was modified')}
  if(current?.[field])assert.notEqual(next[field],current[field],'outcome aliases current store');
  if(next?.[field]?.templates)for(const row of next[field].templates){
   const sameCurrent=current?.[field]?.templates?.find(t=>t.id===row.id),sameOld=oldStore?.templates?.find(t=>t.id===row.id);
   if(sameCurrent)assert.notEqual(row,sameCurrent,'row aliases current');
   if(sameOld)assert.notEqual(row,sameOld,'row aliases old next');
   if(field==='workflows32'){
    if(sameCurrent)assert.notEqual(row.assignments,sameCurrent.assignments,'assignments alias current');
    if(sameOld)assert.notEqual(row.assignments,sameOld.assignments,'assignments alias old next');
   }
  }
 }
 return {next:json(next),error};
}
function compare(field,next,current){
 const a=invoke(base,field,next,current),b=invoke(lean,field,next,current);
 assert.deepEqual(b,a,'baseline/candidate mismatch '+field);checked++;return b;
}
for(const [field,maker] of [['roles32',role],['workflows32',workflow]]){
 assert.deepEqual(JSON.parse(compare(field,{},{}).next)[field],store([]));
 compare(field,{legacy:{keep:true}},{[field]:store([maker(1)])});
 compare(field,{[field]:store([])},{});
 const before={other:{keep:true},[field]:store([maker(3,9),maker(1,5),maker(2,10,true)])};
 const current={ignored:{private:'synthetic'},[field]:store([maker(1,5,true),maker(4,2),maker(2,9,false),maker(5,10)])};
 const result=JSON.parse(compare(field,before,current).next)[field].templates;
 assert.deepEqual(result.map(x=>x.id),[id(3),id(1),id(2),id(4),id(5)]);
 assert.equal(result[1].deleted,true,'equal timestamp current tombstone wins');
 assert.equal(result[2].deleted,true,'newer existing tombstone retained');
 compare(field,{[field]:store([maker(1,5,true)])},{[field]:store([maker(1,5,false)])});
 compare(field,{[field]:store([maker(1,5,true)])},{[field]:store([maker(1,6,false)])});
 const bad=[
  {schema:2,templates:[]},{schema:999,templates:[]},{schema:1,templates:[],unknown:true},{schema:1,templates:null},
  null,[],{schema:1,templates:[maker(1),maker(1)]},
  store([{...maker(1),id:'bad'}]),store([{...maker(1),updatedAt:-1}]),store([{...maker(1),updatedAt:0.5}]),
  store([{...maker(1),updatedAt:NaN}]),store([{...maker(1),deleted:'false'}]),
  store([{...maker(1),name:' '.repeat(2)}]),store([{...maker(1),name:'x'.repeat(41)}]),store([{...maker(1),token:'synthetic forbidden'}])
 ];
 if(field==='roles32')bad.push(store([{...maker(1),role:'x'.repeat(25)}]),store([{...maker(1),brief:'x'.repeat(401)}]),store([{...maker(1),role:null}]));
 else {
  bad.push(store([{...maker(1),mode:'unknown'}]),store([{...maker(1),rounds:0}]),store([{...maker(1),rounds:7}]),store([{...maker(1),host:id(7999)}]),
   store([{...maker(1),members:[id(8000),id(8000)]}]),store([{...maker(1),members:[id(8001),id(8000)]}]),
   store([{...maker(1),assignments:[]}]),store([{...maker(1),assignments:[{...maker(1).assignments[0],brief:'x'.repeat(401)},maker(1).assignments[1]]}]));
  for(const mode of ['command','parallel','review','smart','all','free','only','round','lead','debate','vote'])assert.ok(!compare(field,{[field]:store([maker(1,1,false,mode)])},{}).error);
 }
 for(const x of bad){
  assert.match(compare(field,{[field]:x},{}).error.message,/原数据/);
  assert.match(compare(field,{}, {[field]:x}).error.message,/原数据/);
 }
 // Boundary-valid maxima and large overlapping stores.
 const good=maker(1);good.name='x'.repeat(40);
 if(field==='roles32'){good.role='r'.repeat(24);good.brief='b'.repeat(400)}
 else {good.assignments[0].role='r'.repeat(24);good.assignments[0].brief='b'.repeat(400)}
 assert.ok(!compare(field,{[field]:store([good])},{}).error);
 const many=Array.from({length:1250},(_,i)=>maker(i+1,i%7,i%9===0));
 const overlap=Array.from({length:1250},(_,i)=>maker(i+625,(i+2)%7,i%5===0));
 assert.equal(JSON.parse(compare(field,{[field]:store(many)},{[field]:store(overlap)}).next)[field].templates.length,1874);
 // Deterministic varied order/timestamp/tombstone histories, no external input.
 let seed=1234;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0);
 for(let i=0;i<180;i++){
  const rows=()=>{const ids=Array.from({length:20},(_,j)=>j+1),chosen=[];while(ids.length&&chosen.length<rng()%14){const n=ids.splice(rng()%ids.length,1)[0];chosen.push(maker(n,rng()%5,rng()%3===0))}return chosen};
  compare(field,{[field]:store(rows()),keep:i},{[field]:store(rows())});
 }
}
// Actual normal recovery preparation, using the unchanged old v2 decoder and
// backup code, with synthetic contacts only. It must preserve existing
// accounts, merge BOTH stores, and never invoke a write/host operation.
function data(){
 const acct=n=>({id:id(n),name:'synthetic '+n,role:'test',brief:'',group:'fixture',color:0});
 const dm=n=>({id:id(n+10),group:false,ids:[id(n)],msgs:[],epoch:0});
 const input={v:2,accounts:[acct(100)],chats:[dm(100)],stats:{},removed:[],history:[],library:[],files:[],
   roles32:store([role(1,3)]),workflows32:store([workflow(1,3)])};
 const live={v:2,accounts:[acct(100),acct(101)],chats:[dm(100),dm(101)],stats:{[id(101)]:5},removed:[],history:[],library:[],files:[],
   roles32:store([role(1,3,true),role(2)]),workflows32:store([workflow(1,3,true),workflow(2)])};
 return {input,live};
}
function restore(ctx){
 const {input,live}=data(),before=json([input,live]),next=ctx.prepareBackupRestore(input,live);
 assert.equal(json([input,live]),before,'restore preparation mutated inputs');
 assert.deepEqual(Array.from(next.accounts,a=>a.id),[id(100),id(101)]);
 assert.equal(next.roles32.templates[0].deleted,true);assert.equal(next.workflows32.templates[0].deleted,true);
 assert.equal(next.stats[id(101)],5);
 assert.equal(vm.runInContext('writes+hostCalls',ctx),0,'preparation/merge attempted host I/O');
 return json(next);
}
assert.equal(restore(base),restore(lean));
const count=content=>content.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n').length;
const metrics={};
for(const root of [baseline,candidate]){
 const sources=['roles32.js','workflows32.js'].map(name=>fs.readFileSync(path.join(root,name),'utf8'));
 metrics[root===baseline?'baseline':'candidate']={bytes:sources.reduce((n,s)=>n+Buffer.byteLength(s,'utf8'),0),
   normalizedBytes:sources.reduce((n,s)=>n+Buffer.byteLength(s.replace(/\r\n/g,'\n'),'utf8'),0),lines:sources.reduce((n,s)=>n+count(s),0)};
}
assert.ok(metrics.candidate.normalizedBytes<metrics.baseline.normalizedBytes,'no net source reduction');
console.log('PASS lean33 template differential '+checked+' cases + actual v2 recovery preparation; exact output/error/ordering, clones unchanged, zero writes/RPC');
console.log('source metrics '+JSON.stringify(metrics));
