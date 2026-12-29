'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {quota342ParseUsage:P}=require('../src/quota342-page.js');
let n=0;function check(name,f){f();n++;console.log('PASS '+name)}
check('public screenshot actual row shapes with weekly reset, no invented date',()=>{
 for(const [rows,value] of [[['Usage','Free plan 0% used','Weekly limit resets on Dec 16','Upgrade'],0],[['Usage','Free plan','3% used','Weekly limit resets on Dec 16'],3],[['Usage','Maximum plan · 3% used (2.8B tokens left)','Weekly limit resets on Dec 16'],3]]){
 const q=P(rows);assert.equal(q.kind,'usedPct');assert.equal(q.value,value);assert.equal(q.period,'week');assert.equal(q.resetAt,null);assert.equal(q.extraTokens,null);}
 assert.equal(P(['Free plan 3%','Weekly limit resets on Dec 16']),null);
 assert.equal(P(['Free plan 3% used','Free plan 50% used','Weekly limit resets on Dec 16']),null);
});
let now=Date.UTC(2026,11,29),writes=0,ops=[],busy=false;
class Clock extends Date{static now(){return now}}
const accounts=['A','B','C','D'].map(id=>({id})),[a,b,c,d]=accounts,slots=new Map(accounts.map(x=>[x.id,{account:x.id}]));
const linked=new Set(['A','B','C','D']);
const env=vm.createContext({Date:Clock,mode:'--quota343',find:id=>accounts.find(x=>x.id===id),slots,linked,jobs:new Map(),batch:null,closingPages:false,
 $:()=>null,document:{querySelectorAll:()=>[]},setTimeout:()=>1,clearTimeout:()=>{},esc:s=>String(s),notice:()=>{},write:async()=>{writes++},
 call:async(op,args)=>{ops.push([op,args]);if(op==='quota343Commit')return true;
  return args.id==='B'?{status:'auth',phase:'menu',reason:'auth',account:'B',slot:'refresh'}:{status:'ok',account:args.id,slot:'refresh',ordinal:1,kind:'usedPct',value:3,period:'week',at:now,resetAt:null};
 },console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/accounts.js'),'utf8'),env);
const state=x=>vm.runInContext(x,env);
(async()=>{
 d.quota342={source:'official-page',account:'D',kind:'usedPct',value:1,period:'week',at:now};
 env.quota343Bind('D',true);assert.equal(state('quota343Queued.size'),0);
 env.quota343Bind('A',true);env.quota343Bind('B',true);env.quota343Bind('C',true);
 assert.equal(state('quota343Queued.size'),2);assert.equal(env.quota343Status(c).label,'可手动读取');
 state('quota342Pending=true');await env.quota343Drain();assert.equal(ops.length,0);state('quota342Pending=false');
 await env.quota343Drain();await env.quota343Drain();
 assert.equal(ops.filter(x=>x[0]==='quota343Auto').length,2);assert.equal(a.quota342.value,3);assert.equal(b.quota343Attempt.status,'auth');assert.equal(b.quota342,undefined);
 assert.ok(ops.some(([op,args])=>op==='quota343Commit'&&args.status==='committed'&&args.id==='A'));
 n++;console.log('PASS startup cap, fresh skip, busy guard, successful commit and durable failure');
 env.quota343Bind('B',false);assert.equal(state('quota343Queued.size'),0);
 env.quota343Bind('C',false);await env.quota343Drain();assert.equal(c.quota342.value,3);assert.equal(ops.filter(x=>x[0]==='quota343Auto').length,3);
 n++;console.log('PASS failure is never retried and later explicit bind remains once per account');
 env.mode='--quota342';env.quota343Bind('D',false);assert.equal(state('quota343Queued.size'),0);
 n++;console.log('PASS old fixture modes do not schedule automatic work');
 console.log('PASS '+n+' quota343 synthetic checks');
})().catch(e=>{console.error(e);process.exitCode=1});