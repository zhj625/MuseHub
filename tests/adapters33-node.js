// Run: node tests/adapters33-node.js. Synthetic VM only; no native bridge, account data, network or application.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),A='A00000000001',B='B00000000002',K='C00000000003',CHAT='D00000000004',CODE='E00000000005';
function fixture({adapter=true,provider=false,manual=false,scenario='ok'}={}){
 const trace=[];let scope=true,wrote=false,now=0;
 const j={manual,stopped:false,paused:false},c={id:CHAT,ids:[A],msgs:[],epoch:0},accounts=new Map([[A,{id:A,provider}],[B,{id:B,provider:true}]]);
 const apiSlots=new Map(provider?[[K,A]]:[]),configured=new Map(provider?[[A,{model:'configured-model',host:'example.invalid'}]]:[]);
 const slots=new Map([[K,{account:A}]]),linked=new Set([K]),jobs=new Map([[CHAT,j]]);
 const ctx=vm.createContext({j,c,A,B,K,CODE,mode:'fixture',apiSlots,configured,slots,linked,jobs,find:id=>accounts.get(id),byId:id=>id===CHAT?c:null,slot:()=>K,
  project32Allowed:()=>scope,project32AllowedSlot:()=>scope,canRead:(c,p,id)=>c.ids.includes(id)&&!p.receipts[id]?.done&&p.epoch===c.epoch&&p.receipts[id]?.outcome!=='not_sent',Date:{now:()=>++now},sleep:async()=>{},write:async()=>{trace.push(['persist']);wrote=true;if(scenario==='scope-after-intent')scope=false;if(scenario==='account-after-intent')apiSlots.set(K,B);},
  dispatch31:async(id,key,run,valid,work)=>{assert.equal(id,A);assert.equal(key,K);assert.ok(valid());trace.push(['lock']);try{return await work()}finally{trace.push(['unlock'])}},
  call:async(op,args)=>{trace.push([op,args]);if(op==='providerChat'){assert.ok(wrote,'persist intent before API call');if(scenario==='cancel')throw Error('[PROVIDER_NOT_SENT] 已取消');if(scenario==='unknown')throw Error('[PROVIDER_DELIVERY_UNKNOWN] 超时');return 'provider reply'}
    if(op==='checkReply')return {text:'recovered reply'};
    assert.equal(op,'page');if(args.action==='fill'&&scenario==='scope-after-fill')scope=false;
    if(args.action==='send'){assert.ok(wrote,'persist intent before page send');if(scenario==='unknown')throw Error('网页发送结果未知')}
    if(args.action==='read')return {text:'browser reply'};return {ok:true}},
  phase:(s,v)=>{trace.push(['phase',s,v??null])}
 });
 vm.runInContext(fs.readFileSync(path.join(root,'src','flow.js'),'utf8'),ctx,{filename:'flow.js'});
 if(adapter)vm.runInContext(fs.readFileSync(path.join(root,'src','adapters33.js'),'utf8'),ctx,{filename:'adapters33.js'});
 const run=code=>vm.runInContext(code,ctx),send=()=>run("dispatchTurn31(c,j,A,K,()=>transmit(j,K,'exact original prompt',CODE,phase))");
 return {run,send,trace,ctx,j,slots,apiSlots,configured,linked};
}
const effects=f=>JSON.parse(JSON.stringify(f.trace));
(async()=>{
 for(const provider of [false,true]){
  const legacy=fixture({adapter:false,provider}),modern=fixture({provider});
  assert.equal(await legacy.send(),await modern.send());assert.deepEqual(effects(modern),effects(legacy));assert.equal(modern.trace.filter(x=>x[0]==='providerChat'||x[0]==='page'&&x[1].action==='send').length,1);
 }
 const browser=fixture(),external=fixture({provider:true}),manual=fixture({manual:true});
 assert.equal(browser.run("adapter33Describe(A,K).connected"),true);assert.equal(browser.run("adapter33Describe(A,K).model"),'unknown');
 assert.equal(external.run("adapter33Describe(A,K).configured"),true);assert.equal(external.run("adapter33Describe(A,K).connected"),false);assert.equal(external.run("adapter33Describe(A,K).configuredModel"),'configured-model');
 assert.equal(external.run("adapter33Capabilities('openai-compatible').readBack"),'none');assert.equal(browser.run("adapter33Capabilities('browser-muse').readBack"),'verified-marker');
 assert.equal(manual.run("adapter33Describe(A,K,true).receipt"),'human-evidence');await assert.rejects(manual.send(),/手动接力不会自动发送/);assert.deepEqual(effects(manual),[['lock'],['unlock']]);
 const noGrant=fixture();await assert.rejects(noGrant.run("transmit(j,K,'not sent',CODE,phase)"),/缺少有效/);assert.deepEqual(noGrant.trace,[]);
 const wrong=fixture();wrong.slots.get(K).account=B;await assert.rejects(wrong.send(),/不匹配/);assert.deepEqual(effects(wrong),[['lock'],['unlock']]);
 const missing=fixture({provider:true});missing.apiSlots.delete(K);await assert.rejects(missing.send(),/关联已变化/);assert.deepEqual(effects(missing),[['lock'],['unlock']]);
 for(const scenario of ['cancel','unknown']){
  const f=fixture({provider:true,scenario});await assert.rejects(f.send(),scenario==='cancel'?/PROVIDER_NOT_SENT/:/PROVIDER_DELIVERY_UNKNOWN/);
  assert.equal(f.trace.filter(x=>x[0]==='providerChat').length,1);assert.equal(f.trace.filter(x=>x[0]==='page').length,0);
 }
 const uncertain=fixture({scenario:'unknown'});await assert.rejects(uncertain.send(),/发送结果未知/);assert.equal(uncertain.trace.filter(x=>x[0]==='page'&&x[1].action==='send').length,1);
 for(const options of [{scenario:'scope-after-fill'},{scenario:'scope-after-intent'},{provider:true,scenario:'scope-after-intent'},{provider:true,scenario:'account-after-intent'}]){
  const f=fixture(options);await assert.rejects(f.send(),/DISPATCH_NOT_SENT/);
  assert.equal(f.trace.filter(x=>x[0]==='providerChat'||x[0]==='page'&&x[1].action==='send').length,0);
 }
 const twice=fixture();await assert.rejects(twice.run("dispatchTurn31(c,j,A,K,async()=>{await transmit(j,K,'once',CODE,phase);return transmit(j,K,'twice',CODE,phase)})"),/已使用/);
 assert.equal(twice.trace.filter(x=>x[0]==='page'&&x[1].action==='send').length,1);
 const reader=fixture();reader.run("globalThis.p={id:'F00000000006',epoch:0,receipts:{[A]:{slot:K,code:CODE,outcome:'unknown'}}};c.msgs.push(p);globalThis.q=p.receipts[A]");
 assert.equal((await reader.run('adapter33ReadBack(c,p,A,q)')).text,'recovered reply');assert.deepEqual(effects(reader),[['checkReply',{id:K,profile:A,code:CODE}]]);
 reader.run('p.receipts[A]={...q}');await assert.rejects(reader.run('adapter33ReadBack(c,p,A,q)'),/回执已变化/);
 reader.run('p.receipts[A]=q;q.done=true');await assert.rejects(reader.run('adapter33ReadBack(c,p,A,q)'),/回执已变化/);
 reader.run('q.done=false;q.code="invalid"');await assert.rejects(reader.run('adapter33ReadBack(c,p,A,q)'),/标记无效/);
 reader.run('q.code=CODE;q.slot=B');await assert.rejects(reader.run('adapter33ReadBack(c,p,A,q)'),/不匹配/);assert.equal(reader.trace.length,1);
 console.log('PASS adapters33: browser/provider legacy bridge and phase equivalence, exact prompt, one dispatch grant, scope/account stale rejection, confirmed cancel/unknown no fallback, manual zero-send, exact read-back without send/fallback, truthful capabilities');
})().catch(e=>{console.error(e);process.exitCode=1});
