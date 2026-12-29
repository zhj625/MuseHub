'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../src');
const a={id:'AAAAAAAAAAAA'},b={id:'BBBBBBBBBBBB'},main={id:'111111111111',group:false,ids:[a.id],slots:{},msgs:[]},side={id:'222222222222',group:false,privateSession:true,ids:[a.id],slots:{},msgs:[]},group={id:'333333333333',group:true,ids:[a.id,b.id],slots:{[a.id]:'444444444444',[b.id]:'555555555555'},msgs:[]};
const accounts=[a,b],chats=[main,side,group],byId=id=>chats.find(x=>x.id===id),find=id=>accounts.find(x=>x.id===id);
const privateSlot=(c,id)=>c.ids[0]===id?(c.privateSession===true?c.id:id):null;
const slot=(c,id)=>c.group?c.slots[id]:privateSlot(c,id);
let busy=false,area='editor',ops=[],timers=[],notices=[],selected=main;
const env=vm.createContext({console,Date,Map,Set,mode:'--quota347',screen:'inbox',activeId:main.id,docked:'',
 db:{accounts,chats,prefs:{parallel:1,autoOpen:true,autoLink:true,light:false}},byId,find,direct:id=>id===a.id?main:null,slot,privateSlot,isPrivateSession:c=>c?.privateSession===true,
 slots:new Map(),opens:new Set(),linked:new Set(),jobs:new Map(),preparing:new Set(),checking:new Set(),current:()=>selected,
 privateSessionBusy:()=>busy,$:()=>null,$$:()=>[],document:{querySelectorAll:()=>[]},esc:String,notice:x=>notices.push(x),
 setTimeout:f=>{timers.push(f);return timers.length},clearTimeout:()=>{},sleep:async()=>{},write:async()=>{},update:()=>{},progressLabel:()=>'',favoriteIds:()=>[a.id],
 navigator:{onLine:true},window:{addEventListener:()=>{}},confirm:()=>true,sleepSlot:async k=>{ops.push(['sleep',k])},
 call:async(op,arg={})=>{ops.push([op,arg]);if(op==='prepare')return {area,existing:false,attempt:0};if(op==='autoBind'){env.linked.add(arg.id);return true}throw Error('Unexpected '+op)}});
for(const file of ['batch.js','accounts.js','resources.js','project32.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),env,{filename:file});
const state=x=>vm.runInContext(x,env),target=(c,id=a.id)=>({c,id,k:slot(c,id)}),batch=()=>({auto:true,retry:false,cancelled:false,recover:new Set()});
const calls=op=>ops.filter(x=>x[0]===op),reset=()=>{ops=[];timers=[];env.opens.clear();env.linked.clear();env.slots.clear();};
(async()=>{
 await env.prepareMember(target(main),batch());
 assert.equal(calls('autoBind').length,0);assert.equal(env.slots.get(a.id).status,'待接入');assert.equal(env.slots.get(a.id).pendingAuto,false);
 assert.equal(calls('prepare')[0][1].group,'0');assert.equal(calls('prepare')[0][1].privateSession,'0');
 // Login or a legacy pending main flag never schedules an automatic rebind.
 reset();area='form';await env.prepareMember(target(main),batch());const m=env.slots.get(a.id);m.pendingAuto=true;m.status='待接入';env.inspectStatus({event:'web',id:a.id,status:'待接入'},m);
 assert.equal(m.pendingAuto,false);assert.equal(timers.length,0);await env.autoAttach(target(main),m);assert.equal(calls('autoBind').length,0);
 reset();area='editor';await env.prepareMember(target(side),batch());
 assert.equal(calls('autoBind').length,0);assert.equal(calls('prepare')[0][1].id,side.id);assert.equal(calls('prepare')[0][1].profile,a.id);assert.equal(calls('prepare')[0][1].privateSession,'1');assert.equal(env.slots.get(side.id).pendingAuto,false);
 reset();await env.prepareMember(target(group),batch());assert.equal(calls('prepare')[0][1].group,'1');assert.equal(calls('autoBind').length,1);assert.equal(calls('autoBind')[0][1].id,group.slots[a.id]);
 // A manually confirmed primary live token remains untouched by preparation.
 reset();env.linked.add(a.id);env.opens.add(a.id);assert.equal(await env.prepareMember(target(main),batch()),'skipped');assert.equal(ops.length,0);assert(env.linked.has(a.id));
 // Account quota is shared, but side query chooses its confirmed own slot.
 reset();env.linked.add(a.id);env.linked.add(side.id);env.slots.set(a.id,{chat:main.id,account:a.id});env.slots.set(side.id,{chat:side.id,account:a.id,privateSession:true});
 assert.equal(env.quota3411ChatEntries(main,[a.id])[0].slot,a.id);assert.equal(env.quota3411ChatEntries(side,[a.id])[0].slot,side.id);
 env.quota343Bind(side.id,false);assert.equal(state('quota343Queued.size'),0);assert.equal(ops.length,0);
 // Project permission exact side slot: never substitute its account's primary slot.
 env.project32Allowed=(c,j,id)=>c===j.project32Scope.chat&&j.project32Scope.recipients.includes(id);
 const scope=c=>({project32Scope:{chat:c,recipients:[a.id]}});
 assert.equal(env.project32AllowedSlot(scope(side),side.id),true);assert.equal(env.project32AllowedSlot(scope(side),a.id),false);
 assert.equal(env.project32AllowedSlot(scope(main),a.id),true);assert.equal(env.project32AllowedSlot(scope(main),side.id),false);
 assert.equal(env.project32AllowedSlot(scope(group),group.slots[a.id]),true);assert.equal(env.project32AllowedSlot(scope(group),side.id),false);
 // Creation lock blocks every batch/idle/explicit quota operation, no RPC.
 busy=true;ops=[];env.opens.add(a.id);env.slots.set(a.id,{chat:main.id,account:a.id,used:0});selected=side;env.activeId=side.id;
 assert.equal(state('batchTargets(["AAAAAAAAAAAA"]).length'),0);await env.startBatch([target(main)],{auto:true});await env.retryFailures();await env.releaseAll(false);
 assert.equal(env.safeToSleep(a.id,env.slots.get(a.id)),false);await env.trimPages(true);assert.equal(await env.quota342Refresh(a),'busy');
 await env.quota3411ChatQuery(side);assert.equal(ops.length,0);
 console.log('PASS main/side manual attach, late login gate, group auto bind, existing primary preserved, exact private quota/project slots, creation lock for batch/retry/idle/queries');
 // The actual desk event bridge suppresses only the new private-created quota trigger.
 let callback,binds=0,hostEvents=0;
 const be=vm.createContext({window:{chrome:{webview:{addEventListener:(type,fn)=>{assert.equal(type,'message');callback=fn}}}},quota343Bind:()=>binds++,onHost:()=>hostEvents++});
 vm.runInContext(fs.readFileSync(path.join(root,'base.js'),'utf8'),be,{filename:'base.js'});
 callback({data:{event:'bind',id:side.id,privateSessionCreated:true,automatic:true}});
 callback({data:{event:'bind',id:a.id,automatic:false}});
 assert.equal(binds,1);assert.equal(hostEvents,2);assert.equal(vm.runInContext('linked.size',be),2);
 console.log('PASS private bind event keeps ordinary state and skips quota only for explicitly created side');
})().catch(e=>{console.error(e);process.exitCode=1});
