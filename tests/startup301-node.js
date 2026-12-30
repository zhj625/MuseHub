// Pure synthetic startup regression. Run: node tests/startup301-node.js
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');let n=0;
async function launch(raw,mode='',failProvider=false){
 const events=[],fixture=vm.createContext({structuredClone,uid:()=>String(++n).padStart(12,'0'),mode,call:async op=>{assert.equal(op,'load');if(raw instanceof Error)throw raw;return raw},loadProviders:async()=>{if(failProvider)throw Error('provider failed')},appearance:()=>{},firstVisible:()=>'',startWatch:()=>{},$:()=>({addEventListener(){}}),window:{addEventListener(){}},events});
 for(const f of ['messages.js','ui.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8'),fixture,{filename:f});
 vm.runInContext("write=async()=>events.push('save');navigate=to=>events.push('navigate:'+to);startupPages=()=>{if(db.prefs.autoOpen)events.push('autoOpen')}",fixture);
 let error;try{await vm.runInContext('home()',fixture)}catch(e){error=e}
 return {events,error,state:vm.runInContext('db',fixture)};
}
(async()=>{
 const fresh=await launch('');assert.deepEqual(fresh.events,['save','navigate:official']);assert.equal(fresh.state.prefs.autoOpen,true);assert.equal(fresh.state.accounts.length,3);
 const fixture=await launch('','--ui');assert.deepEqual(fixture.events,['save','navigate:inbox']);assert.equal(fixture.state.prefs.autoOpen,true);
 const batch=await launch('','--batch');assert.deepEqual(batch.events,['save','navigate:inbox','autoOpen']);assert.equal(batch.state.prefs.autoOpen,true);
 const directFixture=await launch('','--official410');assert.deepEqual(directFixture.events,['save','navigate:official']);
 const previous=await launch(JSON.stringify(fresh.state));assert.deepEqual(previous.events,['save','navigate:official']);assert.equal(JSON.stringify(previous.state),JSON.stringify(fresh.state));
 const oldEmpty=await launch(JSON.stringify({accounts:[]}));assert.equal(oldEmpty.state.accounts.length,0);
 for(const raw of [null,undefined,{},'null',' ','{','{}','[]','0','true','"x"',new Error('load failure')]){const invalid=await launch(raw);assert.ok(invalid.error?.storageRecovery);assert.deepEqual(invalid.events,[])}
 const providerError=await launch(JSON.stringify(fresh.state),'',true);assert.equal(providerError.error.message,'provider failed');assert.equal(providerError.error.storageRecovery,undefined);assert.deepEqual(providerError.events,[]);
 console.log('PASS official startup with no legacy batch; explicit --batch and --ui preserved; 12 invalid/failed loads rejected without persistence; provider errors untagged');
})().catch(e=>{console.error(e);process.exitCode=1});
