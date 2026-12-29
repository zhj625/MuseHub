'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {quota345Layout:L,quota345PublicAssets:A,quota342ParseUsage:P}=require('../src/quota342-page.js');
const loc=new URL('https://muse.ai/');let n=0;function pass(x){n++;console.log('PASS '+x)}
const bbox={width:200,height:30,left:20,right:220,top:20,bottom:50};
const el=(attrs,text='')=>({getClientRects:()=>[bbox],getBoundingClientRect:()=>bbox,closest:()=>null,parentElement:null,childNodes:text?[{nodeType:3,nodeValue:text}]:[],
 getAttribute:k=>attrs[k]??null,matches:()=>false});
const field=el({autocomplete:'username webauthn','aria-label':'Mobile number or email',placeholder:'Mobile number or email'});
Object.defineProperty(field,'value',{get(){throw Error('no field values')}});
const heading=el({},'Log in or create an account');
const viewport={innerWidth:800,innerHeight:600,getComputedStyle:()=>({visibility:'visible',display:'block',opacity:'1'})};
const doc=(logged)=>({readyState:'complete',defaultView:viewport,querySelectorAll:s=>logged&&s==='input,iframe[src*="captcha"],iframe[src*="challenge"]'?[field]:logged&&s.startsWith('h1,h2,h3')?[heading]:[]});
const login=L(doc(true),loc);assert.equal(login.login,true);assert.equal(login.loginAutocomplete,true);assert.equal(login.loginLabel,true);assert.equal(login.loginHeading,true);pass('official public default input with username webauthn detected, no field value read');
const chinese=P(['使用情况','免费版','周限额将于 12月16日 重置','已使用 3%','已使用 3%，剩余']);assert.deepEqual(chinese,{kind:'usedPct',value:3,period:'week',resetAt:null,extraTokens:null,planLabel:'免费版',resetDateLabel:'12月16日'});assert.equal(P(['免费版','已使用 3%','已使用 4%']),null);pass('real observed localized Usage plan/weekly reset/used percentage; no guessed reset time or conflicting value');
const enc=new TextEncoder();function response(url,s){let done=false;return {ok:true,url,headers:{get:()=> 'application/javascript'},body:{getReader:()=>({read:async()=>done?{done:true}:(done=true,{done:false,value:enc.encode(s)}),cancel:async()=>{}})}}}
const resource='https://muse.ai/_next/static/chunks/a.js', perf={getEntriesByType:()=>[
 {initiatorType:'script',name:resource},{initiatorType:'script',name:'https://muse.ai/settings/private.js'},
 {initiatorType:'fetch',name:'https://muse.ai/_next/static/chunks/private.js'},{initiatorType:'script',name:'https://other.invalid/_next/static/chunks/a.js'},
 {initiatorType:'script',name:resource+'?x=1'}]};
(async()=>{
 let calls=0;
 const get=async(url,options)=>{calls++;assert.equal(url,resource);assert.equal(options.credentials,'omit');assert.equal(options.cache,'only-if-cached');assert.equal(options.redirect,'error');assert.equal(options.mode,'same-origin');return response(url,'createServerReference("'+('a'.repeat(42))+'","fetchSubscriptionAction")')};
 let r=await A(doc(false),loc,get,perf);assert.equal(calls,1);assert.equal(r.checked,1);assert.equal(r.complete,true);assert.equal(r.found,true);assert.equal(r.unique,true);
 assert.deepEqual(Object.keys(r).sort(),['available','candidates','checked','complete','found','unique'].sort());
 await A(doc(true),loc,get,perf);assert.equal(calls,1);pass('only exact already-loaded public cache resource, no credentials or redirect, no raw URL/body/action ID returned, login stops');
 const none=await A(doc(false),loc,async url=>response(url,'unrelated'),perf);assert.equal(none.found,false);assert.equal(none.unique,false);
 const missing=await A(doc(false),loc,async url=>({ok:false,url}),perf);assert.equal(missing.complete,false);assert.equal(missing.unique,false);pass('missing or incomplete static evidence is unknown, never authorizes action');
 const context=vm.createContext({mode:'',Date,Map,Set});vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/accounts.js'),'utf8'),context);
 assert.equal(vm.runInContext('quota345StartupLimit()',context),1);context.mode='--quota345';assert.equal(vm.runInContext('quota345StartupLimit()',context),2);pass('actual first verification cap1, synthetic mode cap2');
 console.log('PASS '+n+' quota345 synthetic checks');
})().catch(e=>{console.error(e);process.exitCode=1});
