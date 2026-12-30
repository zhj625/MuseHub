'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src');
const a={id:'AAAAAAAAAAAA',name:'Alpha',group:'Team',role:'Review'},b={id:'BBBBBBBBBBBB',name:'Beta',group:'Team',role:'Plan'},c={id:'CCCCCCCCCCCC',name:'Gamma',group:'Team',role:'Alpha'},provider={id:'DDDDDDDDDDDD',name:'Alpha provider',provider:'synthetic'};
const accounts=[a,b,c,provider],find=id=>accounts.find(a=>a.id===id),main=id=>({id:'T-'+id,ids:[id],group:false});
const element=()=>({textContent:'',innerHTML:'',hidden:false,disabled:false,checked:false,indeterminate:false,dataset:{},setAttribute(){}});
const boxes=accounts.map(a=>{const card=element(),box=element();box.dataset.batch=a.id;box.hidden=box.disabled=!!a.provider;box.closest=sel=>sel==='.record'?card:null;box.card=card;return box});
const nodes=new Map(['scopeFilter','counts','batchProgress','pickAll','accountBatchScope','openEvery','openPicks','linkDirect','retryBad','closeEvery','batchOps','pauseBatch','cancelBatch','freeIdle','resource33','quota342Selected','quota342Stop','list'].map(k=>['#'+k,element()]));
nodes.get('#scopeFilter').value='all';
let listed=[],busy=false,env;const actions={},opened=[],read=[],notices=[];
env=vm.createContext({console,Date,Map,Set,mode:'--synthetic',screen:'accounts',filter:'',db:{accounts,prefs:{}},find,direct:main,slots:new Map(),opens:new Set(),linked:new Set([a.id]),configured:new Map(),jobs:new Map(),batch:null,lastBatch:null,closingPages:false,
 privateSessionBusy:()=>busy,document:{querySelectorAll:()=>[]},window:{addEventListener:()=>{}},$:sel=>nodes.get(sel)||null,$$:sel=>sel==='[data-batch]'?boxes:sel==='#list [data-thread]'?listed:[],esc:String,notice:s=>notices.push(s),
 act:(id,cb)=>actions[id]=cb,renderList:()=>{listed=accounts.filter(a=>env.accountBatchMatches(a)).map(a=>({dataset:{thread:main(a.id).id}}))},batchTargets:ids=>ids.filter(id=>!find(id).provider),allDirect:()=>accounts.filter(a=>!a.provider).map(a=>a.id),startBatch:(ids,opts)=>{opened.push({ids:[...ids],opts});},failedPages:()=>[],retryFailures:()=>{},releaseAll:()=>{},pauseBatch:()=>{},cancelBatch:()=>{},setTimeout:()=>0,clearTimeout:()=>{},
 call:async()=>{throw Error('Unexpected actual RPC');}});
for(const f of ['batchUI.js','resources.js','accounts.js'])vm.runInContext(fs.readFileSync(path.join(src,f),'utf8'),env,{filename:f});
env.measure=async()=>{};env.quota342Refresh=async a=>{read.push(a.id);return 'ok'};
const state=id=>boxes.find(x=>x.dataset.batch===id),ids=()=>Array.from(env.accountBatchSelectedIds()),scope=value=>{nodes.get('#scopeFilter').value=value;nodes.get('#scopeFilter').onchange()},search=value=>{env.filter=value;env.renderList();env.updateBatchUI()};
(async()=>{
 env.renderList();env.bindBatchControls();state(b.id).checked=true;env.updateBatchUI();
 search('alpha');scope('ready');
 assert.equal(state(a.id).card.hidden,false);assert.equal(state(c.id).card.hidden,true);assert.equal(state(b.id).card.hidden,true);assert.equal(state(provider.id).card.hidden,true);
 assert.equal(state(b.id).checked,true,'hidden explicitly selected account must remain checked');assert.deepEqual(ids(),[]);
 nodes.get('#pickAll').onchange({target:{checked:true}});
 assert.deepEqual(ids(),[a.id]);assert.equal(state(b.id).checked,true);assert.equal(state(provider.id).checked,false);
 assert.equal(nodes.get('#pickAll').checked,true);assert.equal(nodes.get('#pickAll').indeterminate,false);
 assert.match(nodes.get('#accountBatchScope').textContent,/另有 1 个已选账号被筛选隐藏，本次不处理/);
 assert.deepEqual(listed.map(el=>el.dataset.thread),[main(a.id).id]);
 await actions.openPicks();await env.quota342RefreshSelected();
 assert.deepEqual(opened[0].ids,[a.id]);assert.equal(opened[0].opts.auto,false);assert.deepEqual(read,[a.id]);
 nodes.get('#pickAll').onchange({target:{checked:false}});assert.equal(state(b.id).checked,true);assert.deepEqual(ids(),[]);
 assert.equal(nodes.get('#openPicks').disabled,true);assert.equal(nodes.get('#quota342Selected').disabled,true);
 scope('all');search('');assert.deepEqual(ids(),[b.id]);assert.equal(nodes.get('#pickAll').checked,false);assert.equal(nodes.get('#pickAll').indeterminate,true);assert.doesNotMatch(nodes.get('#accountBatchScope').textContent,/另有/);
 // Provider is visible but never contributes to the scope/denominator or any action.
 nodes.get('#pickAll').onchange({target:{checked:true}});assert.deepEqual(ids(),[a.id,b.id,c.id]);assert.equal(nodes.get('#pickAll').checked,true);assert(!state(provider.id).checked);
 search('alpha');scope('ready'); env.linked.delete(a.id);env.linked.add(c.id);env.updateBatchUI();
 assert.deepEqual(ids(),[c.id]);assert.deepEqual(listed.map(el=>el.dataset.thread),[main(c.id).id]);assert.equal(state(a.id).checked,true);
 await actions.openEvery();assert.deepEqual(opened.at(-1).ids,[a.id,b.id,c.id]);assert.equal(opened.at(-1).opts.auto,false);
 const before=read.length;busy=true;env.updateBatchUI();assert.deepEqual(ids(),[]);assert(nodes.get('#pickAll').disabled&&nodes.get('#openPicks').disabled&&nodes.get('#quota342Selected').disabled);await env.quota342RefreshSelected();assert.equal(read.length,before);
 busy=false;env.updateBatchUI();assert.deepEqual(ids(),[c.id]);assert.equal(state(a.id).checked,true);
 env.screen='inbox';assert.deepEqual(ids(),[]);await env.quota342RefreshSelected();assert.equal(read.length,before);
 console.log('PASS actual account search/status intersection, main card and left list agreement, visible-only all/select state, hidden selections retained/excluded, both batch actions exact scope, provider and busy excluded, global open unchanged; zero actual RPC');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
