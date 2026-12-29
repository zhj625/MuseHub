'use strict';
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {quota347PublicScan,quota347ProjectFlight,quota347ExecuteSubscription,quota347DirectStep}=require('../src/quota347-direct.js');
const origin='https://muse.ai',id='a'.repeat(40),hash=x=>createHash('sha256').update(x).digest('hex');
const location=i=>origin+'/_next/'+(i%2?'immutable':'static/immutable')+'/chunks/'+i+'.js';
const ref=x=>'var b=a.i(694942);let c=(0,b.createServerReference)("' + x + '",b.callServer,void 0,b.findSourceMapURL,"fetchSubscriptionAction");';
const body=(text,split=11)=>{let i=0,b=new TextEncoder().encode(text);return {getReader:()=>({read:async()=>i<b.length?{done:false,value:b.slice(i,i+=split)}:{done:true},cancel:async()=>{i=b.length}})}};
const row=(usage,success=true)=>'0:{"a":"$@1"}\n1:'+JSON.stringify({success,subscription:{agreement:{identity:'DO_NOT_EXPORT',long:'x'.repeat(500)},usage}})+'\n';
let posted=0;const fetcher=(status=200,text=row({state:'LIMITED',quotaStatus:'LOW',percentUsed:3,resetsAt:1800000000}),content='text/x-component')=>async(url,opt)=>{
 posted++;assert.equal(url,origin+'/');assert.equal(opt.method,'POST');assert.equal(opt.mode,'cors');assert.equal(opt.credentials,'same-origin');assert.equal(opt.redirect,'error');
 assert.deepEqual(Object.keys(opt.headers).sort(),['Accept','Content-Type','Next-Action'].sort());assert.equal(opt.headers.Accept,'text/x-component');assert.equal(opt.headers['Content-Type'],'text/plain;charset=UTF-8');assert.equal(opt.headers['Next-Action'],id);
 assert.equal(opt.body,'[{"includeAgreement":true}]');
 return {ok:status>=200&&status<300,status,url,headers:{get:k=>{assert.equal(k,'content-type');return content}},redirected:false,body:body(text)};
};
(async()=>{
 const entries=Array.from({length:119},(_,i)=>({name:location(i),initiatorType:'script'}));
 const expanded=async(count)=>{let fetched=0;const entries=Array.from({length:count},(_,i)=>({name:location(i),initiatorType:'script'}));const result=await quota347PublicScan(origin,entries,async(name,opt)=>{fetched++;assert.equal(opt.credentials,'omit');return {ok:true,url:name,headers:{get:()=> 'application/javascript'},body:body(name===location(count-1)||name===location(count-2)?ref(id):'x=0')}},async x=>hash(x));return {result,fetched};};
 for(const count of [151,200,256]){const {result,fetched}=await expanded(count);assert.equal(fetched,count);assert.equal(result.checked,count);assert.equal(result.complete,true);assert.equal(result.uniqueReference,true);assert.equal(result.fingerprint,hash(id));}
 const overflow=await expanded(257);assert.equal(overflow.fetched,0);assert.equal(overflow.result.truncated,true);assert.equal(overflow.result.eligibleCount,257);assert.equal(overflow.result.complete,false);assert.equal(overflow.result.uniqueReference,false);console.log('PASS expanded 151/200/256 resources same-reference dedup; 257 fails closed before fetch');
 const scan=await quota347PublicScan(origin,entries,async(name,opt)=>{assert.equal(opt.credentials,'omit');assert(!opt.headers&&!opt.body);return {ok:true,url:name,headers:{get:()=> 'application/javascript'},body:body(name===location(81)?ref(id):'x=0')}},async x=>hash(x));
 assert.equal(scan.complete,true);assert.equal(scan.uniqueReference,true);assert.equal(scan.fingerprint,hash(id));console.log('PASS complete 119 local mock assets, exact reference, no auth headers');
 const perfEntry=i=>({name:location(i),initiatorType:'script'});
 const scenario=()=>{let resources=[perfEntry(1),perfEntry(2)],posts=0,gets=0,mutateOnGet=null,mutateOnPost=null;
  const listeners=new Map(),loc={origin,href:origin+'/chat'};
  const w={innerWidth:800,innerHeight:600,performance:{getEntriesByType:()=>resources},addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:()=>{},
   fetch:async(url,opt)=>{if(opt.method==='GET'){gets++;if(mutateOnGet){const f=mutateOnGet;mutateOnGet=null;f();}return {ok:true,url,headers:{get:()=> 'application/javascript'},body:body(url===location(2)?ref(id):'x=0')}}
    posts++;if(mutateOnPost)mutateOnPost();return {ok:true,status:200,url,redirected:false,headers:{get:()=> 'text/x-component'},body:body(row({percentUsed:3}))};}};
  const doc={defaultView:w,readyState:'complete',hasFocus:()=>false,querySelectorAll:()=>[],addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:()=>{}};
  const lease='c'.repeat(32);
  return {step:op=>quota347DirectStep(doc,loc,op,lease,false),set:x=>{resources=x},counts:()=>({gets,posts}),onGet:f=>{mutateOnGet=f},onPost:f=>{mutateOnPost=f}};
 };
 // No-resource-change check is local and reordering/duplicate entries do not
 // create ambiguity. The same exact lease can only execute one request.
 let page=scenario(),leased=await page.step('scan');assert(leased.leaseReady);const counts=page.counts();
 page.set([perfEntry(2),perfEntry(1),perfEntry(2)]);assert.equal((await page.step('check')).status,'ready');assert.deepEqual(page.counts(),counts);
 assert.equal((await page.step('execute')).status,'ok');assert.equal(page.counts().posts,1);
 assert.equal((await page.step('execute')).attempted,false);assert.equal(page.counts().posts,1);await page.step('release');
 for(const changed of [[perfEntry(1),perfEntry(2),perfEntry(3)],[perfEntry(2)],Array.from({length:257},(_,i)=>perfEntry(i))]){
  page=scenario();assert((await page.step('scan')).leaseReady);assert.equal((await page.step('check')).status,'ready');
  page.set(changed);const denied=await page.step('execute');assert.equal(denied.status,'resource-changed');assert.equal(denied.attempted,false);assert.equal(page.counts().posts,0);await page.step('release');
 }
 page=scenario();page.onGet(()=>page.set([perfEntry(1),perfEntry(2),perfEntry(3)]));const during=await page.step('scan');
 assert.equal(during.status,'resource-changed');assert.equal(during.leaseReady,false);assert.equal(page.counts().posts,0);await page.step('release');
 page=scenario();assert((await page.step('scan')).leaseReady);page.set([perfEntry(1)]);assert.equal((await page.step('check')).status,'resource-changed');assert.equal(page.counts().posts,0);await page.step('release');
 page=scenario();assert((await page.step('scan')).leaseReady);page.onPost(()=>page.set([perfEntry(1),perfEntry(2),perfEntry(3)]));
 const after=await page.step('execute');assert.equal(after.status,'resource-changed');assert.equal(after.attempted,true);assert.equal(page.counts().posts,1);assert(!('value'in after));await page.step('release');
 console.log('PASS exact immutable set during scan, preflight, execute and response; changed/removed/overflow 0 unsent requests, unchanged once, already-sent not reusable');
 const quotaBody=(extra,usage={percentUsed:3,quotaStatus:'LOW',resetsAt:1800000000})=>'1:'+JSON.stringify({success:true,subscription:{usage,...extra,agreement:{private:'NEVER_PROJECT'}}})+'\n';
 const explicit=await quota347ProjectFlight(body(quotaBody({usageRowLabel:'免费版',statusSubtitle:'周限额重置时间：1月4日',topupRowLabel:'额外的使用额度',topupBalance:1000000000,topupTotal:1000000000,topupRowValueLabel:'已使用 0%（剩余 10 亿个词元）',topupRowFooter:'从不过期'}),9));
 assert.equal(explicit.value,3);assert.equal(explicit.resetAt,1800000000000);assert.equal(explicit.planLabel,'免费版');assert.equal(explicit.resetDateLabel,'1月4日');assert.equal(explicit.extraUsedPct,0);assert.equal(explicit.extraTokenText,'剩余 10 亿个词元');assert.equal(explicit.extraNoExpiry,true);assert.equal(explicit.extraTokens,null);
 const ratio=await quota347ProjectFlight(body(quotaBody({topupBalance:30,topupTotal:100,statusSubtitle:'Weekly limit resets on Jan 4'},{percentUsed:42.4})));
 assert.equal(ratio.value,42.4);assert.equal(ratio.extraUsedPct,70);assert(!('extraTokenText'in ratio));assert.equal(ratio.resetAt,null);assert.equal(ratio.resetDateLabel,'Jan 4');assert(!('extraNoExpiry'in ratio));
 for(const malformed of [{topupBalance:30,topupTotal:0},{topupBalance:150,topupTotal:100},{topupBalance:30,topupTotal:100,topupRowValueLabel:'0% used (1B tokens left)'},{topupBalance:null,topupTotal:null,statusSubtitle:'Jan 4'}]){
  const projected=await quota347ProjectFlight(body(quotaBody(malformed)));assert.equal(projected.value,3);assert(!('extraUsedPct'in projected));assert(!('extraTokenText'in projected));assert(!('resetDateLabel'in projected));}
 console.log('PASS independent supplemental ratio and explicit unit, unsupported/missing/conflicting unknown, date-only never invents timestamp');
 const direct=await quota347ExecuteSubscription(origin,id,fetcher(),new AbortController().signal);
 assert.deepEqual(direct,{status:'ok',responseClass:'rsc-success',attempted:true,kind:'usedPct',value:3,period:'week',resetAt:1800000000000,extraTokens:null});
 assert(!JSON.stringify(direct).includes('DO_NOT_EXPORT'));console.log('PASS normal single same-origin fixture request, usage-only streaming RSC projection');
 for(const wrong of [row({percentUsed:-1}),row({percentUsed:'3'}),row({percentUsed:5,quotaStatus:'DEPLETED'}),row({state:'UNLIMITED',percentUsed:0}),row({percentUsed:0,resetsAt:1800000000000}),row({percentUsed:3},false),row({percentUsed:3})+'2:{"success":true,"subscription":{"usage":{"percentUsed":4}}}\n','1:{"success":true,"subscription":{"usage":{"percentUsed":3,"percentUsed":4}}}\n','1:{"success":true,"subscription":{"usage":{"percentUsed":3,"percentU\\u0073ed":4}}}\n']){
  assert.equal(await quota347ProjectFlight(body(wrong,7)),null);
 }
 console.log('PASS malformed/ambiguous/unknown/contradictory response/schema rejected');
 for(const [http,out] of [[401,'auth'],[403,'auth'],[429,'throttled'],[500,'blocked']]){
  const before=posted,r=await quota347ExecuteSubscription(origin,id,fetcher(http),new AbortController().signal);assert.equal(r.status,out);assert.equal(posted-before,1);assert(!('value'in r));
 }
 assert.equal((await quota347ExecuteSubscription(origin,id,fetcher(200,row({percentUsed:3}),'text/html'),new AbortController().signal)).status,'unrecognized');
 const before=posted,aborted=new AbortController();aborted.abort();
 assert.equal((await quota347ExecuteSubscription(origin,id,fetcher(),aborted.signal)).attempted,false);
 assert.equal((await quota347ExecuteSubscription('https://app.muse.ai',id,fetcher(),new AbortController().signal)).attempted,false);
 assert.equal(posted,before);console.log('PASS auth/403/429/HTTP/unknown-media and abort/wrong-origin no retry or data');
 const native=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/Quota347Direct.cs'),'utf8');
 assert(native.includes('!test&&!Quota347HasVerified()&&(automatic||!priorOfficial)'));
 assert(native.includes('Quota347DirectEval(core,lease,"check")')&&native.includes('status=="resource-changed"&&!attempted&&r.ContainsKey("attempted")&&false.Equals(r["attempted"])'));
 assert(native.includes('FileMode.CreateNew,FileAccess.Write,FileShare.None')&&native.includes('reader.ReadToEnd()!=expected')&&native.includes('quota343AutoSeen.Remove(account)'));console.log('PASS unverified live budget only prior known explicit manual; later real binds after verified cache mark');
})().catch(e=>{console.error(e);process.exitCode=1});