(()=>{const RESEARCH_CAP=Object.freeze({resources:150,totalBytes:12*1024*1024,itemBytes:2*1024*1024,timeoutMs:8000,concurrency:4,candidates:24});
const OFFICIAL=new Set(['https://muse.ai','https://www.muse.ai','https://app.muse.ai']);
function approvedResource(raw,origin){
 try{
  const u=new URL(raw);
  return u.origin===origin&&!u.username&&!u.password&&!u.search&&!u.hash&&
    /^\/_next\/(?:static\/(?:immutable\/)?|immutable\/)chunks\/[A-Za-z0-9_~.%/-]+\.js$/.test(u.pathname)&&
    !/(?:%2e|%2f|%5c|\/\.\.?\/)/i.test(u.pathname)?u.href:null;
 }catch{return null;}
}
function actualResources(entries,origin){
 const urls=new Set();
 for(const entry of entries||[]){
  if(!entry||!['script','link'].includes(entry.initiatorType))continue;
  const url=approvedResource(entry.name,origin);if(url)urls.add(url);
 }
 const count=urls.size;return {urls:[...urls].slice(0,RESEARCH_CAP.resources),count,truncated:count>RESEARCH_CAP.resources};
}
// Exact documented public Turbopack server-reference declaration pattern, NOT an invocation.
// Named export plus callServer/source-map shape required; arbitrary occurrence or guessed ID ignored.
function inspectReferences(jsText){
 const ids=new Set(),re=/(?:\(\s*0\s*,\s*[A-Za-z_$][\w$]*\.createServerReference\s*\)|[A-Za-z_$][\w$]*\.createServerReference)\s*\(\s*["']([0-9a-f]{40,64})["']\s*,\s*[A-Za-z_$][\w$]*\.callServer\s*,\s*void\s+0\s*,\s*[A-Za-z_$][\w$]*\.findSourceMapURL\s*,\s*["']fetchSubscriptionAction["']\s*\)/g;
 const matches=[...jsText.matchAll(re)],at=new Map(matches.map(x=>[x.index,x[1]]));
 // Exclude comments and string examples without executing a single public script.
 // Skip template literals conservatively rather than interpret embedded code.
 for(let i=0,quote='',comment='';i<jsText.length;i++){
  const ch=jsText[i],next=jsText[i+1];
  if(comment==='line'){if(ch==='\n'||ch==='\r')comment='';continue;}
  if(comment==='block'){if(ch==='*'&&next==='/'){comment='';i++;}continue;}
  if(quote){if(ch==='\\')i++;else if(ch===quote)quote='';continue;}
  if(at.has(i))ids.add(at.get(i));
  if(ch==='/'&&next==='/'){comment='line';i++;continue;}
  if(ch==='/'&&next==='*'){comment='block';i++;continue;}
  if(ch==='"'||ch==="'"||ch.charCodeAt(0)===96)quote=ch;
 }
 return ids;
}

async function quota347Hash(clear){
 const bytes=new TextEncoder().encode(clear),hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
async function quota347PublicScan(origin,entries,fetcher,digest=quota347Hash,fixture=false){
 const out={status:'unknown',eligibleCount:0,checked:0,truncated:false,complete:false,uniqueReference:false};
 if(!OFFICIAL.has(origin)&&!(fixture&&origin==='https://fixture.example'))return {...out,status:'wrong-origin'};
 const resources=actualResources(entries,origin);out.eligibleCount=Math.min(RESEARCH_CAP.resources+1,resources.count);out.truncated=resources.truncated;
 if(!resources.urls.length||resources.truncated)return {...out,status:'resource-incomplete'};
 const controller=new AbortController();let total=0,next=0,complete=true,timedOut=false,timer;
 const deadline=new Promise(resolve=>{timer=setTimeout(()=>{timedOut=true;controller.abort();resolve();},RESEARCH_CAP.timeoutMs);});
 const ids=new Set();
 const worker=async()=>{
  while(!controller.signal.aborted){
   const index=next++;if(index>=resources.urls.length)return;const url=resources.urls[index];
   try{
    const r=await fetcher(url,{method:'GET',credentials:'omit',mode:'same-origin',cache:'force-cache',redirect:'error',signal:controller.signal});
    if(!r.ok||r.url!==url||!/javascript|ecmascript/i.test(r.headers.get('content-type')||'')||!r.body){complete=false;continue;}
    const decoder=new TextDecoder(),reader=r.body.getReader();let local=0,source='',allowed=true;
    try{while(!controller.signal.aborted){
      const entry=await reader.read();if(entry.done)break;local+=entry.value.byteLength;total+=entry.value.byteLength;
      if(local>RESEARCH_CAP.itemBytes||total>RESEARCH_CAP.totalBytes){complete=false;allowed=false;controller.abort();await reader.cancel();break;}
      source+=decoder.decode(entry.value,{stream:true});
    }
    if(controller.signal.aborted){complete=false;allowed=false;}
    if(!allowed){try{await reader.cancel()}catch{}continue;}
    source+=decoder.decode();out.checked++;
    for(const id of inspectReferences(source)){if(ids.size<2||ids.has(id))ids.add(id);}
    }catch{complete=false;try{await reader.cancel()}catch{}}
   }catch{complete=false;}
  }
 };
 try{await Promise.race([Promise.all(Array.from({length:RESEARCH_CAP.concurrency},()=>worker())),deadline]);}finally{clearTimeout(timer);}
 out.complete=complete&&!timedOut&&!controller.signal.aborted&&out.checked===resources.urls.length;
 out.uniqueReference=out.complete&&ids.size===1;
 if(!out.complete)return {...out,status:'resource-incomplete'};
 if(!out.uniqueReference)return {...out,status:'reference-unverified'};
 // This fingerprint exists ONLY in the native observer's private memory. It is
 // removed before any anonymous receipt or desk message; raw reference never leaves page.
 const fingerprint=await digest([...ids][0]);ids.clear();
 return {...out,status:'unique-reference',fingerprint};
}
// No known documented public direct read entry presently exists. A normal Settings
// correlation is insufficient to call an internal action; future host adapters
// must pass every independent public-contract, current-binding and privacy check.
function quota347EntryAllowed(e){return !!e&&['normalActionMatched','officialPublicEntry','documentedReadOnlyContract','sameCurrentBoundView','authorizedRead','noChallenge','ordinarySessionAuthentication','noCustomRequest','noPrivateRuntime','returnsUsageProjectionOnly'].every(k=>e[k]===true);}
if(typeof module==='object'&&module.exports)module.exports={RESEARCH_CAP,quota347PublicScan,quota347EntryAllowed};
else return quota347PublicScan(location.origin,performance.getEntriesByType('resource'),fetch,quota347Hash,/*quota347-fixture*/false);
})();
