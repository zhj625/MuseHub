// 4.1.2 group/legacy-safe direct quota renewal. Synthetic source only; no native/network.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),A='A00000000001',B='B00000000002',P='C00000000003';
const read=n=>fs.readFileSync(path.join(root,'src',n+'.js'),'utf8');
function fixture(){
 let now=Date.UTC(2026,11,30,12),writes=0,reply=null,ordinal=0,commitAccepted=true;
 class Clock extends Date{static now(){return now}}
 const effects=[],linked=new Set(),ctx=vm.createContext({A,B,P,mode:'',docked:'',Date:Clock,structuredClone,linked,configured:new Map,apiSlots:new Map,
  setTimeout:()=>1,clearTimeout(){},uid:(()=>{let i=100;return()=>('F'+(++i).toString(16).toUpperCase().padStart(11,'0'))})(),$:()=>null,
  document:{hidden:false,querySelectorAll:()=>[],hasFocus:()=>true},sleep:async()=>{},notice(){},update(){},renderBatch(){},phase(){},
  call:async(op,args={})=>{effects.push([op,args]);if(op==='directQuotaRead'){return reply?reply(args):success(args.id)}if(op==='quota343Commit')return commitAccepted;if(op==='save'){writes++;return true}throw Error('unexpected relay RPC: '+op)}
 });
 const success=id=>({status:'ok',source:'official-subscription',account:id,slot:'refresh',kind:'usedPct',value:30,period:'week',at:now,resetAt:now+7*86400000,extraTokens:123,attempted:true,ordinal:++ordinal});
 const run=x=>vm.runInContext(x,ctx);
 for(const n of ['messages','groups','flow','batch','dispatch31','accounts','official410'])vm.runInContext(read(n),ctx,{filename:n+'.js'});
 run(`db={accounts:[{id:A,name:'A'},{id:B,name:'B'},{id:P,name:'Provider',provider:true}],chats:[],removed:[],prefs:{alerts:false,autoOpen:false,autoLink:true},stats:{}};
 ensureDirect(db);globalThis.a=find(A);globalThis.b=find(B);globalThis.g=thread(true,[A,B],'Group');db.chats.push(g);
 globalThis.k=slot(g,A);slots.set(k,{chat:g.id,account:A,status:'已接入'});linked.add(k);opens.add(k);
 globalThis.originalGroup=JSON.stringify(g);screen='official';official410Remember(A);
 notice=()=>{};globalThis.j={stopped:false,paused:false};
 `);
 return {ctx,run,effects,success,get writes(){return writes},now:()=>now,response(fn){reply=fn},commit(value){commitAccepted=value},advance(ms){now+=ms}};
}
const opCount=f=>f.effects.filter(([op])=>op==='directQuotaRead').length;
const prohibited=f=>f.effects.filter(([op])=>/^(open|prepare|autoBind|bind|page|providerChat|checkReply|release|hide|directShow|directHide|quota342Refresh|quota343Auto)$/.test(op));
(async()=>{
 const f=fixture();f.run('official411QueueAll()');await f.run('official411Pump()');f.advance(31000);await f.run('official411Pump()');
 assert.equal(opCount(f),2);assert.deepEqual(f.effects.filter(([op])=>op==='directQuotaRead').map(([,x])=>[x.id,!!x.renew]),[[A,false],[B,false]]);
 assert.equal(f.run('a.quota347.account===A&&b.quota347.account===B&&quota343Seen.has(A)&&quota343Seen.has(B)'),true);
 // TTL marks stale but may not erase the last *verified* historical values.
 f.advance(16*60000);
 const stale=f.run('official411Compact(a)');
 assert.match(stale,/70%/);assert.match(stale,/123/);assert.match(stale,/过期|待更新|上次/);
 f.run('official411QueueAll()');await f.run('official411Pump()');
 assert.equal(opCount(f),2,'not before successful receipt + 30 minutes');
 // Even stale direct snapshots cannot unlock old group bind-trigger auto.
 f.run('quota343Bind(k,false)');assert.equal(f.run('quota343Queued.size'),0);
 // At next eligible period, only a verified successful cache is allowed to renew.
 f.advance(15*60000);f.run('official411QueueAll()');await f.run('official411Pump()');f.advance(31000);await f.run('official411Pump()');
 assert.equal(opCount(f),4,'exactly one new cycle per previously committed account');
 assert.deepEqual(f.effects.filter(([op])=>op==='directQuotaRead').slice(2).map(([,x])=>[x.id,!!x.renew]),[[A,true],[B,true]]);
 assert.equal(f.run('quota343Seen.has(A)&&quota343Seen.has(B)&&JSON.stringify(g)===originalGroup&&linked.has(k)'),true);
 f.run('quota343Bind(k,false);official411QueueAll()');await f.run('official411Pump()');
 assert.equal(opCount(f),4,'same cycle no repeat');assert.equal(f.run('quota343Queued.size'),0);assert.deepEqual(prohibited(f),[]);
 // A fresh cache at startup is used without a duplicate request, but is not
 // permanently blacklisted when its 30-minute refresh opportunity arrives.
 const fresh=fixture();fresh.run("a.quota347={source:'official-subscription',account:A,kind:'usedPct',value:20,period:'week',at:Date.now(),resetAt:Date.now()+86400000,extraTokens:55};official411QueueAll()");
 await fresh.run('official411Pump()');
 assert.equal(fresh.effects.filter(([op,x])=>op==='directQuotaRead'&&x.id===A).length,0);
 fresh.advance(31*60000);fresh.run('official411QueueAll()');await fresh.run('official411Pump()');fresh.advance(31000);await fresh.run('official411Pump()');
 const firstA=fresh.effects.filter(([op,x])=>op==='directQuotaRead'&&x.id===A);
 assert.equal(firstA.length,1,'fresh startup record eventually due');assert.equal(!!firstA[0][1].renew,false,'first actual read of process is initial, not a claimed renewal');
 // Active group, attach/prepare, legacy quota cannot overlap renewal.
 for(const guard of ['jobs.set(g.id,j)','preparing.add(g.id)','slots.get(k).binding=true','slots.get(k).loading=true','quota342Pending=true','quota342QueueRunning=true','quota343Running=true']){
  const g=fixture();g.run('official411Enqueue(a)');await g.run('official411Pump()');
  assert.equal(opCount(g),1);g.advance(31*60000);g.run(guard+';official411QueueAll()');await g.run('official411Pump()');
  assert.equal(opCount(g),1,guard);assert.equal(g.run('linked.has(k)&&JSON.stringify(g)===originalGroup'),true);
 }
 // A persisted cache without acknowledged native commit cannot authorize a renewal.
 const uncommitted=fixture();uncommitted.commit(false);uncommitted.run('official411Enqueue(a)');await uncommitted.run('official411Pump()');
 assert.equal(opCount(uncommitted),1);assert.equal(uncommitted.run('a.quota347.value'),30);
 uncommitted.advance(31*60000);uncommitted.run('official411QueueAll()');await uncommitted.run('official411Pump()');await uncommitted.run('official411Pump()');
 assert.equal(uncommitted.effects.filter(([op,x])=>op==='directQuotaRead'&&x.id===A).length,1,'never claim renewal when prior commit refused');
 // New cycle that fails auth or gives uncertain result must never auto-replay.
 for(const kind of ['auth','unknown']){
  const g=fixture();g.run('official411Enqueue(a)');await g.run('official411Pump()');
  assert.equal(opCount(g),1);g.advance(31*60000);
  g.response(()=>kind==='auth'?{status:'auth',account:A,slot:'refresh',attempted:true}:null);g.run('official411QueueAll()');await g.run('official411Pump()');
  assert.equal(opCount(g),2);assert.equal(g.run('a.quota347.value'),30,'preserve verified historic value after failed renewal');
  g.advance(60*60000);g.run('official411Ready(A);official411QueueAll()');await g.run('official411Pump()');
  assert.equal(g.effects.filter(([op,args])=>op==='directQuotaRead'&&args.id===A).length,2,'no auto-retry after '+kind);
  assert.equal(g.run('quota343Seen.has(A)&&linked.has(k)'),true);
 }
 console.log('PASS 4.1.2 historical expiry display and 30min renewal, group/legacy one-attempt preserved, active group blockers, auth/uncertain cycle fail closed. Zero real requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
