// 4.1.1 official direct quota queue: group/legacy isolation. No native or network.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),A='A00000000001',B='B00000000002',P='C00000000003';
const read=n=>fs.readFileSync(path.join(root,'src',n+'.js'),'utf8');
function fixture(){
 let now=Date.UTC(2026,11,30,12),writes=0,reply=null;
 class Clock extends Date{static now(){return now}}
 const effects=[],linked=new Set(),ctx=vm.createContext({A,B,P,mode:'--official411',docked:'',Date:Clock,structuredClone,linked,configured:new Map,apiSlots:new Map,
  setTimeout:()=>1,clearTimeout(){},uid:(()=>{let i=100;return()=>('F'+(++i).toString(16).toUpperCase().padStart(11,'0'))})(),$:()=>null,
  document:{hidden:false,querySelectorAll:()=>[],hasFocus:()=>true},sleep:async()=>{},notice(){},update(){},renderBatch(){},phase(){},
  call:async(op,args={})=>{effects.push([op,args]);if(op==='directQuotaRead'){return reply?reply(args):success(args.id)}if(op==='quota343Commit')return true;if(op==='save'){writes++;return true}throw Error('unexpected relay RPC: '+op)}
 });
 const success=id=>({status:'ok',source:'official-subscription',account:id,slot:'refresh',kind:'usedPct',value:30,period:'week',at:now,resetAt:now+100000,extraTokens:123,attempted:true,ordinal:1});
 const run=x=>vm.runInContext(x,ctx);
 for(const n of ['messages','groups','flow','batch','dispatch31','accounts','official410'])vm.runInContext(read(n),ctx,{filename:n+'.js'});
 run(`db={accounts:[{id:A,name:'A'},{id:B,name:'B'},{id:P,name:'Provider',provider:true}],chats:[],removed:[],prefs:{alerts:false,autoOpen:false,autoLink:true},stats:{}};
 ensureDirect(db);globalThis.a=find(A);globalThis.b=find(B);globalThis.g=thread(true,[A,B],'Group');db.chats.push(g);
 globalThis.k=slot(g,A);slots.set(k,{chat:g.id,account:A,status:'已接入'});linked.add(k);opens.add(k);
 globalThis.originalGroup=JSON.stringify(g);screen='official';official410Remember(A);
 notice=()=>{};globalThis.j={stopped:false,paused:false};
 `);
 return {ctx,run,effects,success,get writes(){return writes},response(fn){reply=fn},advance(ms){now+=ms}};
}
const opCount=f=>f.effects.filter(([op])=>op==='directQuotaRead').length;
const prohibited=f=>f.effects.filter(([op])=>/^(open|prepare|autoBind|bind|page|providerChat|checkReply|release|hide|directShow|directHide|quota342Refresh|quota343Auto)$/.test(op));
(async()=>{
 // All locally visible blockers defer without hitting the reader, consuming
 // attempt budget, touching group binding, or discarding a queued entry.
 for(const guard of [
  'jobs.set(g.id,j)','preparing.add(g.id)','quota342Pending=true','quota342QueueRunning=true','quota343Running=true',
  "quota343Queued.set(A,{slot:k,trigger:'bind'})","slots.get(k).binding=true","slots.get(k).loading=true",
  "batch={}","closingPages=true","docked=k","document.hidden=true","screen='inbox'"
 ]){
  const f=fixture();f.run('official411Enqueue(a);'+guard);await f.run('official411Pump()');
  assert.equal(opCount(f),0,guard);assert.equal(f.run('official411Queue.has(A)'),true,guard);
  assert.equal(f.run('official411AutoStarted'),0,guard);
  assert.equal(f.run('JSON.stringify(g)===originalGroup&&linked.has(k)'),true);
  assert.equal(f.writes,0);assert.deepEqual(prohibited(f),[]);
 }
 // The original linked group remains intact and the automatic read of the
 // official account uses only the new account-scoped endpoint, never its slot.
 const f=fixture();f.run('official411QueueAll()');
 assert.equal(f.run('official411Queue.size'),2,'provider account excluded');
 await f.run('official411Pump()');await f.run('official411Pump()');
 assert.equal(opCount(f),2);assert.deepEqual(f.effects.filter(([op])=>op==='directQuotaRead').map(([,x])=>x.id),[A,B]);
 assert.equal(f.run('a.quota347.value===30&&b.quota347.value===30&&a.quota347.account===A&&b.quota347.account===B'),true);
 assert.equal(f.run('a.quota347.extraTokens===123&&b.quota347.extraTokens===123'),true);
 assert.equal(f.run('JSON.stringify(g)===originalGroup&&linked.has(k)&&!linked.has(A)'),true);
 assert.deepEqual(prohibited(f),[]);
 f.run('official411QueueAll();official411Enqueue(a)');await f.run('official411Pump()');assert.equal(opCount(f),2,'fresh/seen accounts never repeatedly auto-read');
 // While new queue holds shared pending flag, legacy explicit read cannot start.
 const pending=fixture();let resume,signal;const entered=new Promise(r=>signal=r);
 pending.response(args=>{signal();return new Promise(r=>resume=()=>r(pending.success(args.id)))});
 pending.run('official411Enqueue(a)');const first=pending.run('official411Pump()');await entered;
 assert.equal(pending.run('quota342Pending&&official411Running'),true);
 await pending.run('quota342ReadButton(b)');assert.equal(opCount(pending),1);assert.deepEqual(prohibited(pending),[]);
 pending.run('official410Remember(B)');resume();await first;
 assert.equal(pending.run('a.quota347===undefined&&b.quota347===undefined'),true,'account switch discards prior result');
 assert.equal(pending.run('!quota342Pending&&!official411Running'),true);
 const bad=fixture();bad.response(()=>bad.success(B));bad.run('official411Enqueue(a)');await bad.run('official411Pump()');
 assert.equal(bad.writes,0);assert.equal(bad.run('a.quota347===undefined&&b.quota347===undefined'),true,'foreign or spoofed response never cached');
 // Cancellation boundaries must be rechecked on receipt, not only at dispatch.
 for(const guard of ['jobs.set(g.id,j)','preparing.add(g.id)','slots.get(k).binding=true','slots.get(k).loading=true','document.hidden=true']){
  const race=fixture();let finish,arrive;const entered=new Promise(r=>arrive=r);
  race.response(args=>{arrive();return new Promise(r=>finish=()=>r(race.success(args.id)))});
  race.run('official411Enqueue(a)');const task=race.run('official411Pump()');await entered;race.run(guard);finish();await task;
  assert.equal(race.writes,0,guard);assert.equal(race.run('a.quota347===undefined&&linked.has(k)'),true,guard);
 }
 const fail=fixture();fail.run("a.quota347={source:'official-subscription',account:A,kind:'usedPct',value:10,period:'week',at:Date.now()-1000000};");
 fail.response(()=>({status:'auth',account:A,slot:'refresh',attempted:true}));fail.run('official411Enqueue(a)');await fail.run('official411Pump()');
 assert.equal(fail.run('a.quota347.value'),10);assert.equal(fail.writes,0);
 fail.run('official411Ready(A);official411Enqueue(a)');await fail.run('official411Pump()');assert.equal(opCount(fail),1,'attempted failure not automatically repeated');
 const busy=fixture();let preflights=0;busy.response(()=>({status:'busy',reason:'busy',account:A,slot:'refresh',attempted:false,retryAllowed:++preflights<3}));busy.run('official411Enqueue(a)');
 for(let i=0;i<4;i++){await busy.run('official411Pump()');busy.advance(30000)}
 assert.equal(opCount(busy),1,'busy preflight must not poll without a readiness event');
 assert.equal(busy.run('official411Deferred.has(A)'),true);
 // Global idle readiness may wake another exact account's local preflight;
 // it never changes the account carried by the queued operation or response.
 busy.run('official411Ready(B)');busy.advance(30000);await busy.run('official411Pump()');assert.equal(opCount(busy),2,'global readiness can resume the exact deferred account');
 for(let i=0;i<3;i++){busy.run('official411Ready(A)');busy.advance(30000);await busy.run('official411Pump()');}
 assert.equal(opCount(busy),3,'native refusal disallows further retries');assert.equal(busy.run('official411Queue.size'),0);assert.equal(busy.writes,0);
 assert.ok(busy.effects.filter(([op])=>op==='directQuotaRead').every(([,x])=>x.id===A));
 const stable=fixture();stable.response(()=>({status:'cancelled',reason:'resource-changed',account:A,slot:'refresh',attempted:false,retryAllowed:true}));stable.run('official411Enqueue(a)');await stable.run('official411Pump()');
 stable.advance(30000);await stable.run('official411Pump()');assert.equal(opCount(stable),1,'stability check waits full interval');
 stable.advance(1001);await stable.run('official411Pump()');assert.equal(opCount(stable),2);
 stable.advance(60000);stable.run('official411Ready(A);official411QueueAll()');await stable.run('official411Pump()');
 assert.equal(stable.effects.filter(([op,x])=>op==='directQuotaRead'&&x.id===A).length,2,'only one proven-unsent stability retry, even if receipt still permits');assert.equal(stable.writes,0);
 const unknown=fixture();unknown.response(()=>null);unknown.run('official411Enqueue(a)');await unknown.run('official411Pump()');unknown.run('official411Enqueue(a)');await unknown.run('official411Pump()');
 assert.equal(opCount(unknown),1,'uncertain receipt never repeats');assert.equal(unknown.writes,0);
 const text=fixture();text.run("mode='';");assert.match(text.run('quota343Status(b).label'),/接入/,'legacy still has applicable attach status');
 assert.doesNotMatch(text.run('official411Compact(b)'),/接入/,'private unknown state must never request attachment');
 console.log('PASS 4.1.1 actual source: group/legacy blockers, independent endpoint, account-scoped cache, old quota lock, cancellation race, foreign receipt, stale-cache/failure/no repeat, bounded unsent busy, unknown display. Zero real requests.');
})().catch(e=>{console.error(e);process.exitCode=1});
