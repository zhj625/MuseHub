// Synthetic contract: official browsing must not alter legacy group targeting or dispatch.
// Run: node tests/official410-group-node.js. No native, network or real account state.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),A='A00000000001',B='B00000000002',C='C00000000003',CODE='E00000000004';
const effects=[],notices=[],ctx=vm.createContext({A,B,C,CODE,docked:'',mode:'fixture',structuredClone,clearTimeout,setTimeout,apiSlots:new Map,configured:new Map,linked:new Set,
 uid:(()=>{let n=100;return ()=>('F'+(++n).toString(16).toUpperCase().padStart(11,'0'))})(),
 project32Allowed:()=>true,project32AllowedSlot:()=>true,sleep:async()=>{},
 innerWidth:1200,innerHeight:800,document:{hidden:false,hasFocus:()=>true,body:{classList:{contains:()=>false}}},$:(s)=>s==='#official410Viewport'?{getBoundingClientRect:()=>({left:280,top:0,width:920,height:800})}:{open:false},update(){},renderBatch(){},phase(){},
 call:async(op,args={})=>{effects.push([op,args]);if(op==='page'){if(args.action==='fill')await gate();return args.action==='read'?{text:'synthetic reply'}:{ok:true}}if(op==='autoBind'){await autoGate();ctx.linked.add(args.id);}if(op==='directShow')return {visible:true};return true}
});
let gate=async()=>{},autoGate=async()=>{};
const read=name=>fs.readFileSync(path.join(root,'src',name+'.js'),'utf8');
const run=code=>vm.runInContext(code,ctx);
for(const name of ['messages','groups','collaboration','advanced','flow','batch','adapters33','dispatch31','official410'])vm.runInContext(read(name),ctx,{filename:name+'.js'});
run(`const direct=id=>privateMain(db,id);notice=s=>globalThis.notices?.push(s);db={v:4,accounts:[
 {id:A,name:'Alice',role:'lead',brief:'lead'},{id:B,name:'Bob',role:'research',brief:'research'},{id:C,name:'Cara',role:'review',brief:'review'}],
 chats:[],removed:[],prefs:{alerts:false,autoLink:true,parallel:3}};
 ensureDirect(db);
 globalThis.dm=privateMain(db,A);globalThis.child=newPrivateSession(A,'side');
 globalThis.g=thread(true,[A,B,C],'Test group');globalThis.g2=thread(true,[A,B],'other group');
 db.chats.push(child,g,g2);activeId=g.id;screen='inbox';
 globalThis.gA=slot(g,A);globalThis.gB=slot(g,B);globalThis.gC=slot(g,C);globalThis.otherA=slot(g2,A);
 dm.draft='original primary draft';child.draft='original side draft';g.draft='group draft';
 globalThis.boundBefore=JSON.stringify(db.chats.map(c=>({id:c.id,draft:c.draft,slots:c.slots,ids:c.ids,msgs:c.msgs})));
`);
const plain=v=>JSON.parse(JSON.stringify(v));
const targets=run('[gA,gB,gC,otherA,slot(dm,A),slot(child,A)]');
assert.equal(new Set(targets).size,6,'independent generated group slots do not alias primary or side');
assert.ok(targets.slice(0,4).every(k=>/^[A-F0-9]{12}$/.test(k)));
assert.deepEqual(plain(run('batchTargets([A,B],g).map(x=>[x.id,x.k])')),[[A,targets[0]],[B,targets[1]]]);
assert.deepEqual(plain(run('batchTargets([A],g2).map(x=>x.k)')),[targets[3]]);
assert.deepEqual(plain(run('batchTargets([A]).map(x=>x.k)')),[A]);
const expected={command:[A,B,C,A],parallel:[A,B,C],review:[A,B,C,A],smart:[B,C],all:[A,B,C],free:[A,B,C,A,B,C],only:[],round:[A,B,C,A,B,C],lead:[A,B,A,C,A,B,A,C,A],debate:[A,B,C,A,B,C],vote:[A,B,C]};
for(const [kind,plan] of Object.entries(expected)){
 // Unique vocabulary gives deterministic smart recipient ranking.
 const actual=run(`g.kind='${kind}';g.rounds=2;g.host=A;g.mentions=[];route(g,'research review',{})`);
 assert.deepEqual(plain(actual),plan,'preserve '+kind+' route');
}
assert.deepEqual(plain(run("g.kind='all';g.mentions=[];route(g,'@Bob fixture',{})")),[B]);
(async()=>{
 run(`slots.set(gA,{chat:g.id,account:A,status:'待接入',pendingAuto:true});
 opens.add(gA);slots.set(A,{chat:dm.id,account:A,status:'待接入',pendingAuto:true});opens.add(A);
 slots.set(child.id,{chat:child.id,account:A,status:'待接入',pendingAuto:true});opens.add(child.id)`);
 await run("autoAttach({c:dm,id:A,k:A},slots.get(A))");
 await run("autoAttach({c:child,id:A,k:child.id},slots.get(child.id))");
 await run("autoAttach({c:g,id:A,k:A},slots.get(A))");
 await run("autoAttach({c:g,id:A,k:child.id},slots.get(child.id))");
 assert.equal(effects.length,0,'main and independent legacy private and spoofed group targets never auto-bind');
 let finishAuto,startAuto;const autoBegan=new Promise(r=>startAuto=r);autoGate=()=>{startAuto();return new Promise(r=>finishAuto=r)};
 const bind=run("autoAttach({c:g,id:A,k:gA},slots.get(gA))");await autoBegan;
 run("screen='official';activeId=dm.id;official410Remember(A)");await run('official410Sync()');
 assert.equal(run('slots.get(gA).binding&&official410Visible===A'),true,'actual official view can show while group autoBind is pending');
 run("official410Suspend();screen='inbox';activeId=g.id");finishAuto();await bind;
 assert.deepEqual(effects.filter(([op])=>op==='autoBind').map(([op,x])=>[op,x.id]),[['autoBind',targets[0]]]);
 assert.equal(effects.filter(([op])=>op==='directShow').length,1);
 assert.equal(effects.filter(([op])=>op==='directHide').length,1);
 assert.equal(run('linked.has(gA)&&!linked.has(A)&&!linked.has(child.id)'),true);
 // Switch renderer to direct official browse while the group operation holds a grant.
 // isLive(), project scope, account and group slot remain controlling; navigation is not cancellation.
 effects.length=0; let release,started;const begun=new Promise(r=>started=r);
 gate=()=>{started();return new Promise(r=>release=r)};
 run("globalThis.j={stopped:false,paused:false,manual:false};jobs.set(g.id,j)");
 const send=run("dispatchTurn31(g,j,A,gA,()=>transmit(j,gA,'group fixture',CODE,phase))");
 await begun;run("screen='official';activeId=dm.id;official410Remember(A)");await run('official410Sync()');
 assert.deepEqual(effects.filter(([op])=>op==='directShow').map(([,x])=>x.id),[A]);
 assert.equal(run('official410Visible===A'),true);
 assert.equal(run('linked.has(gA)&&!linked.has(A)&&!linked.has(child.id)'),true,'real official UI sync does not mutate relay linkage');
 assert.equal(run("isLive(g,j)&&dispatch31Holding(A,gA)"),true);
 run("official410Suspend();screen='inbox';activeId=g.id");
 assert.ok(effects.some(([op])=>op==='directHide'),'actual official route hide executed without releasing group slot');
 release();assert.equal(await send,'synthetic reply');
 assert.equal(effects.filter(([op,x])=>op==='page'&&x.action==='send').length,1);
 assert.ok(effects.filter(([op])=>op==='page').every(([,x])=>x.id===targets[0]));
 assert.equal(run('isLive(g,j)&&!j.stopped'),true);
 // Even if a private relay slot is independently bound, a group dispatch cannot borrow it.
 effects.length=0;run('linked.add(A);linked.add(child.id)');
 for(const wrong of ['A','child.id','otherA']){
  await assert.rejects(run(`dispatchTurn31(g,j,A,${wrong},()=>transmit(j,${wrong},'wrong',CODE,phase))`),/DISPATCH_NOT_SENT/);
 }
 assert.ok(!effects.some(([op])=>op==='page'||op==='providerChat'));
 assert.equal(run('JSON.stringify(db.chats.map(c=>({id:c.id,draft:c.draft,slots:c.slots,ids:c.ids,msgs:c.msgs})))===boundBefore'),true,'navigation and failed attempts leave all history/drafts and binding map intact');
 console.log('PASS official410 group: 11 modes, distinct generated member slots across groups/private, group-only autoBind, live group grant survives UI route change, foreign private or group keys cannot transmit, exactly one synthetic send, unchanged history/drafts; zero real requests');
})().catch(e=>{console.error(e);process.exitCode=1});
