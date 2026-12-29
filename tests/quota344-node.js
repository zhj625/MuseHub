'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bridge=fs.readFileSync(path.join(__dirname,'../src/bridge.js'),'utf8');let n=0;function pass(x){n++;console.log('PASS '+x)}
const origin='https://muse.ai',location={origin,href:origin+'/chat'};
const forbidden=()=>{throw Error('must not read draft, history or body')};
const t={isConnected:true,disabled:false,readOnly:false,isContentEditable:true,tagName:'DIV',getAttribute:k=>k==='aria-label'?'Message Muse':'',closest:()=>null,getBoundingClientRect:()=>({width:200,height:40,top:10,bottom:50,left:10,right:210})};
Object.defineProperty(t,'value',{get:forbidden});Object.defineProperty(t,'innerText',{get:forbidden});
const body={};Object.defineProperty(body,'innerText',{get:forbidden});let login=false;
const document={readyState:'complete',body,querySelectorAll:s=>login&&s.includes('input[type=password]')?[t]:[]};
const window={__roundtableSelectedInput:{target:t,href:location.href,token:'synthetic-bind'}};
const env=vm.createContext({location,document,window,innerWidth:800,innerHeight:600,getComputedStyle:()=>({visibility:'visible',display:'block'})});
const fn=vm.runInContext('('+bridge+')',env),proof=token=>fn('quotaProof',{token});
assert.equal(proof('synthetic-bind').ok,true);assert.equal(proof('wrong').reason,'marker-missing');
location.href=origin+'/other';assert.equal(proof('synthetic-bind').reason,'source-changed');location.href=window.__roundtableSelectedInput.href;
login=true;assert.equal(proof('synthetic-bind').reason,'login-visible');login=false;
t.isConnected=false;assert.equal(proof('synthetic-bind').reason,'editor-not-ready');t.isConnected=true;
env.innerWidth=0;assert.equal(proof('synthetic-bind').reason,'proof-not-ready');env.innerWidth=800;assert.equal(proof('synthetic-bind').ok,true);
pass('exact live editor marker proof never reads draft/body, even with throwing getters');
let now=Date.UTC(2026,11,29),calls=[],attempts=0;class Clock extends Date{static now(){return now}}
const accounts=['A','B','C'].map(id=>({id,name:'same'})),[a,b,c]=accounts,linked=new Set(accounts.map(x=>x.id)),slots=new Map(accounts.map(x=>[x.id,{account:x.id}]));
const env2=vm.createContext({Date:Clock,mode:'--quota344',find:id=>accounts.find(x=>x.id===id),slots,linked,jobs:new Map(),batch:null,closingPages:false,$:()=>null,document:{querySelectorAll:()=>[]},setTimeout:()=>1,clearTimeout:()=>{},esc:s=>String(s),notice:()=>{},write:async()=>{},
 call:async(op,args)=>{if(op==='quota343Commit')return true;calls.push(args.id);
 if(args.id==='A'&&calls.filter(x=>x==='A').length===1)return {status:'waiting',reason:'proof-not-ready',phase:'proof',attempted:false,account:'A',slot:'refresh'};
 if(args.id==='B')return {status:'not-visible',reason:'owner-mismatch',phase:'proof',attempted:false,account:'B',slot:'refresh'};
 attempts++;return {status:'ok',attempted:true,account:args.id,slot:'refresh',ordinal:1,kind:'usedPct',value:3,period:'week',at:now,resetAt:null};},console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/accounts.js'),'utf8'),env2);
const state=x=>vm.runInContext(x,env2);
(async()=>{
 env2.quota343Bind('A',true);env2.quota343Bind('B',true);
 await env2.quota343Drain();assert.equal(state('quota343StartupUsed'),0);
 await env2.quota343Drain();assert.equal(state('quota343StartupUsed'),0);assert.equal(b.quota342,undefined);
 await env2.quota343Drain();assert.equal(state('quota343StartupUsed'),1);assert.equal(attempts,1);assert.deepEqual(calls,['A','B','A']);assert.equal(a.quota342.value,3);
 env2.quota343Bind('B',true);assert.equal(state('quota343Queued.size'),0);
 env2.quota343Bind('C',true);await env2.quota343Drain();assert.equal(state('quota343StartupUsed'),2);assert.equal(attempts,2);
 pass('one local retry only; wrong owner never replays; local rejects do not consume actual startup budget');
 assert.equal(b.quota343Attempt.attempted,false);assert.match(env2.quota343Status(b).detail,/未访问官网/);
 pass('durable reason distinguishes no website access');
 console.log('PASS '+n+' quota344 synthetic checks');
})().catch(e=>{console.error(e);process.exitCode=1});