(()=>{const RESEARCH_CAP=Object.freeze({resources:256,totalBytes:24*1024*1024,itemBytes:2*1024*1024,timeoutMs:20000,concurrency:4,candidates:24});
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
// A short-lived proof of exactly the already-loaded public resource set. The
// canonical URLs remain local to this document's lease: no persisted cache,
// alternate profile, raw URL response, or extra network request.
function quota347ResourceStamp(entries,origin){
 const resources=actualResources(entries,origin);
 return !resources.truncated&&resources.count>0&&resources.urls.length===resources.count?resources.urls.slice().sort().join('\n'):null;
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
async function quota347PublicScan(origin,entries,fetcher,digest=quota347Hash,fixture=false,capture=null,outerSignal=null){
 const out={status:'unknown',eligibleCount:0,checked:0,truncated:false,complete:false,uniqueReference:false};
 if(!OFFICIAL.has(origin)&&!(fixture&&origin==='https://fixture.example'))return {...out,status:'wrong-origin'};
 const resources=actualResources(entries,origin);out.eligibleCount=Math.min(RESEARCH_CAP.resources+1,resources.count);out.truncated=resources.truncated;
 if(!resources.urls.length||resources.truncated)return {...out,status:'resource-incomplete'};
 const controller=new AbortController();if(outerSignal){if(outerSignal.aborted)controller.abort();else outerSignal.addEventListener('abort',()=>controller.abort(),{once:true});}let total=0,next=0,complete=true,timedOut=false,timer;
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
 const ref=[...ids][0];ids.clear();
 if(capture){capture(ref);return {...out,status:'unique-reference'};}
 const fingerprint=await digest(ref);return {...out,status:'unique-reference',fingerprint};
}

function quota3412MonthDay(raw){
 if(typeof raw!=='string'||raw.length>100)return null;
 const text=raw.trim().replace(/[ \t\u00a0]+/g,' ');
 const cn=text.match(/^(?:周限额(?:重置时间|重置日期)\s*[:：]\s*|周限额(?:将于|将在)\s*)?([0-9]{1,2})月\s*([0-9]{1,2})日(?:\s*重置)?[。.]?$/);
 const en=text.match(/^(?:weekly (?:usage )?limit resets? (?:on|at) )?(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+([0-9]{1,2})[.]?$/i);
 const short=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 let month=cn?Number(cn[1]):en?short.findIndex(x=>x.toLowerCase()===en[1].slice(0,3).toLowerCase())+1:0,day=Number(cn?.[2]??en?.[2]);
 if(!month||month>12||day<1||day>[31,29,31,30,31,30,31,31,30,31,30,31][month-1])return null;
 return cn?month+'月'+day+'日':short[month-1]+' '+day;
}
function quota3412PlanLabel(raw){
 if(typeof raw!=='string'||raw.length>24)return null;
 const s=raw.trim();
 return /^(?:Free plan|Power plan|Maximum plan|Plus|免费版|订阅版|赠送版)$/i.test(s)?s:null;
}
function quota3412TokenText(raw){
 if(typeof raw!=='string'||raw.length>80)return null;
 const s=raw.trim().replace(/[ \t\u00a0]+/g,' ');
 const amount='(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,16})(?:\\.[0-9]{1,6})?';
 const unit=amount+'\\s*(?:[KMBT]|万|亿|兆|千|百万|十亿)?\\s*(?:个\\s*)?(?:tokens?|词元|令牌)';
 const m=s.match(new RegExp('^(?:剩余|remaining)\\s*[:：]?\\s*('+unit+')$','i'))||s.match(new RegExp('^('+unit+')\\s+(?:left|remaining)$','i'));
 return m?'剩余 '+m[1]:null;
}
function quota3412ExtraPart(raw){
 if(typeof raw!=='string'||raw.length>120)return {};
 const s=raw.trim().replace(/[ \t\u00a0]+/g,' ').replace(/[（]/g,'(').replace(/[）]/g,')');
 const pct='([0-9]{1,3}(?:\\.[0-9]{1,6})?)\\s*%';
 const m=s.match(new RegExp('^(?:已使用|已用|used)\\s*[:：]?\\s*'+pct+'(?:\\s*\\(([^()]{1,80})\\))?$','i'))||s.match(new RegExp('^'+pct+'\\s+used(?:\\s*\\(([^()]{1,80})\\))?$','i'));
 const n=m?Number(m[1]):null,token=quota3412TokenText(m?.[2]||s);
 const out={};if(Number.isFinite(n)&&n>=0&&n<=100)out.extraUsedPct=n;if(token)out.extraTokenText=token;
 return out;
}
// Read only the precise whitelisted JSON path in a bounded Flight row. Other
// string contents, agreement, identity, plan or other response fields are
// never materialized. No body is returned/logged; no JSON.parse of the response.
class Quota347Row {
 constructor(){this.stack=[];this.started=false;this.done=false;this.bad=false;this.lex='';this.buf='';this.keep=false;this.escaped=false;this.escape=false;this.unicode=0;this.data={};this.seenPath=false;}
 frame(){return this.stack[this.stack.length-1];}
 capture(){const f=this.frame();return !!f&&f.path!==null&&(f.phase==='firstkey'||f.phase==='key'||f.phase==='value'&&!!f.key&&f.key[0]!=='@');}
 key(path,key){return path==='R'?(key==='success'?'success':key==='subscription'?'@S':null):path==='@S'?(key==='usage'?'@U':['usageRowLabel','statusSubtitle','usageRowFooter','topupBalance','topupTotal','topupRowLabel','topupRowValueLabel','topupRowFooter'].includes(key)?key:null):path==='@U'&&['percentUsed','quotaStatus','resetsAt','state'].includes(key)?key:null;}
 begin(kind,path){if(this.stack.length>=32){this.bad=true;return;}this.stack.push({kind,path,phase:kind==='obj'?'firstkey':'firstval',key:null,keys:new Set()});}
 close(){this.stack.pop();if(!this.stack.length)this.done=true;}
 value(f,type,v,escaped){
  const k=f.kind==='obj'?f.key:null;f.phase='comma';
  if(k==='@S'||k==='@U'){this.seenPath=true;if(type!=='{'){this.bad=true;return;}this.begin('obj',k);return;}
  if(k&&['usageRowLabel','statusSubtitle','usageRowFooter','topupBalance','topupTotal','topupRowLabel','topupRowValueLabel','topupRowFooter'].includes(k)){
   // Optional, bounded public Usage fields only; malformed additions must not erase verified weekly usage.
   if(type==='{')this.begin('obj',null);else if(type==='[')this.begin('arr',null);
   else if(!escaped){if(k==='topupBalance'||k==='topupTotal'){if(type==='atom'&&v!=='null'){const n=Number(v);if(Number.isFinite(n)&&n>=0)this.data[k]=n;}}
    else if(type==='str')this.data[k]=v;}
   return;
  }
  if(k){
   if(escaped||type!=='str'&&type!=='atom'){this.bad=true;return;}
   if(k==='success'){if(type!=='atom'||!['true','false'].includes(v))this.bad=true;else this.data.success=v==='true';}
   else if(k==='percentUsed'||k==='resetsAt'){if(k==='resetsAt'&&v==='null'&&type==='atom')this.data[k]=null;else if(type!=='atom'||!/^[-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v))this.bad=true;else this.data[k]=Number(v);}
   else {if(type!=='str'||!/^[A-Z_]{1,32}$/.test(v))this.bad=true;else this.data[k]=v;}
   return;
  }
  if(type==='{')this.begin('obj',null);
  else if(type==='[')this.begin('arr',null);
  else if(type!=='str'&&type!=='atom')this.bad=true;
 }
 token(type,v='',escaped=false){
  if(this.bad)return;
  if(!this.started){if(type!=='{'){this.bad=true;return;}this.started=true;this.begin('obj','R');return;}
  const f=this.frame();if(!f){this.bad=true;return;}
  if(f.kind==='obj'){
   if(f.phase==='firstkey'||f.phase==='key'){
    if(type==='}'&&f.phase==='firstkey'){this.close();return;}
    if(type!=='str'){this.bad=true;return;}
    if(f.path!==null&&escaped){this.bad=true;return;}
    f.key=this.key(f.path,v);if(f.key){if(f.keys.has(f.key)){this.bad=true;return;}f.keys.add(f.key);}
    f.phase='colon';return;
   }
   if(f.phase==='colon'){if(type!==':')this.bad=true;else f.phase='value';return;}
   if(f.phase==='value'){this.value(f,type,v,escaped);return;}
   if(f.phase==='comma'){if(type===',')f.phase='key';else if(type==='}')this.close();else this.bad=true;return;}
  }else{
   if(f.phase==='firstval'||f.phase==='value'){
    if(type===']'&&f.phase==='firstval'){this.close();return;}this.value(f,type,v,escaped);return;
   }
   if(f.phase==='comma'){if(type===',')f.phase='value';else if(type===']')this.close();else this.bad=true;return;}
  }
  this.bad=true;
 }
 atomEnd(){const v=this.buf;this.lex='';this.buf='';if(!/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)$/.test(v)){this.bad=true;return;}this.token('atom',v);}
 ch(ch){
  if(this.bad)return;
  if(this.lex==='str'){
   if(this.unicode){if(!/[0-9a-f]/i.test(ch)){this.bad=true;return;}this.unicode--;return;}
   if(this.escape){this.escape=false;if(ch==='u')this.unicode=4;else if(!'"\\/bfnrt'.includes(ch))this.bad=true;return;}
   if(ch==='\\'){this.escape=true;this.escaped=true;return;}
   if(ch==='"'){const v=this.buf,esc=this.escaped;this.lex='';this.buf='';this.token('str',v,esc);return;}
   if(ch.charCodeAt(0)<32){this.bad=true;return;}
   if(this.keep){if(this.buf.length<64)this.buf+=ch;else this.escaped=true;}return;
  }
  if(this.lex==='atom'){
   if(/[,\]}:\s]/.test(ch)){this.atomEnd();this.ch(ch);return;}
   if(this.buf.length>=64){this.bad=true;return;}this.buf+=ch;return;
  }
  if(/\s/.test(ch))return;
  if(ch==='"'){this.lex='str';this.keep=this.capture();this.buf='';this.escaped=false;return;}
  if('{}[]:,'.includes(ch)){this.token(ch);return;}
  this.lex='atom';this.buf=ch;
 }
 finish(){
  if(this.lex==='atom')this.atomEnd();
  if(this.bad||!this.done||this.lex||this.stack.length)return {bad:true};
  if(!this.seenPath&&this.data.success===undefined)return {ignored:true};
  const d=this.data;if(d.success!==true||!this.seenPath||d.state==='UNLIMITED')return {bad:true};
  const p=d.percentUsed,q=d.quotaStatus;
  if(p!==undefined&&(!Number.isFinite(p)||p<0||p>100))return {bad:true};
  if(q==='DEPLETED'&&p!==undefined&&p!==100)return {bad:true};
  let resetAt=null;
  if(d.resetsAt!==undefined&&d.resetsAt!==null){
   const sec=d.resetsAt;if(!Number.isFinite(sec)||sec<1000000000||sec>=100000000000||!Number.isSafeInteger(sec*1000))return {bad:true};resetAt=sec*1000;
  }
  if(p===undefined&&q!=='DEPLETED')return {bad:true};
  const dateOnly=x=>typeof x==='string'&&/^(?:周限额|weekly (?:usage )?limit resets?)/i.test(x.trim())?quota3412MonthDay(x):null;
  const extra={},plan=quota3412PlanLabel(d.usageRowLabel),dates=[...new Set([dateOnly(d.statusSubtitle),dateOnly(d.usageRowFooter)].filter(Boolean))];
  if(plan)extra.planLabel=plan;if(dates.length===1)extra.resetDateLabel=dates[0];
  // Separate supplemental pool. The numeric balance/total establish a ratio,
  // not a token unit. Only an explicit official remaining-token label supplies a unit.
  const label=quota3412ExtraPart(d.topupRowValueLabel),b=d.topupBalance,t=d.topupTotal;
  const ratio=Number.isFinite(t)&&t>0&&Number.isFinite(b)&&b>=0&&b<=t?Math.round((1-b/t)*100*1e6)/1e6:null;
  const ep=label.extraUsedPct??null;
  const knownLabel=!d.topupRowLabel||/^(?:额外的使用额度|额外使用额度|additional usage|extra usage|additional tokens|extra tokens)$/i.test(d.topupRowLabel.trim());
  if(knownLabel&&(ep==null||ratio==null||Math.abs(ep-ratio)<=0.500001)){
   if(ep!=null||ratio!=null)extra.extraUsedPct=ep??ratio;
   if(label.extraTokenText)extra.extraTokenText=label.extraTokenText;
   if((extra.extraUsedPct!=null||extra.extraTokenText)&&typeof d.topupRowFooter==='string'&&/^(?:从不过期|永不过期|never expires)[。.]?$/i.test(d.topupRowFooter.trim()))extra.extraNoExpiry=true;
  }
  return {value:{kind:p===undefined?'limited':'usedPct',value:p===undefined?null:p,period:'week',resetAt,extraTokens:null,...extra}};
 }
}
async function quota347ProjectFlight(stream,signal){
 if(!stream)return null;const reader=stream.getReader(),dec=new TextDecoder('utf-8',{fatal:true});
 let prefix='',mode='prefix',row=null,found=null,bad=false,bytes=0,rows=0;
 function end(){if(row){const out=row.finish();if(out.bad||out.value&&found)bad=true;else if(out.value)found=out.value;}
  rows++;if(rows>256)bad=true;prefix='';mode='prefix';row=null;}
 function feed(text){for(const ch of text){
  if(bad)break;if(ch==='\n'){end();continue;}if(ch==='\r'&&mode!=='json')continue;
  if(mode==='prefix'){if(ch===':'){if(!/^[0-9a-f]{1,16}$/i.test(prefix)){bad=true;break;}mode='start';}
   else if(prefix.length>=16){bad=true;break;}else prefix+=ch;continue;}
  if(mode==='start'){if(/\s/.test(ch))continue;if(ch==='{'){mode='json';row=new Quota347Row();row.ch(ch);}else mode='skip';continue;}
  if(mode==='json')row.ch(ch);
 }}
 try{
  while(!bad&&!signal?.aborted){const q=await reader.read();if(q.done)break;
   bytes+=q.value.byteLength;if(bytes>1024*1024){bad=true;break;}
   feed(dec.decode(q.value,{stream:true}));
  }
  if(!bad&&!signal?.aborted){feed(dec.decode());if(mode!=='prefix'||prefix)end();}
  if(bad||signal?.aborted){try{await reader.cancel()}catch{}return null;}return found;
 }catch{try{await reader.cancel()}catch{}return null;}
}
function quota347PageSafe(doc,loc,fixture){
 if(!doc||!loc||(!OFFICIAL.has(loc.origin)&&!(fixture&&loc.origin==='https://fixture.example'))||doc.readyState!=='complete'||doc.hasFocus())return false;
 const w=doc.defaultView;if(!w||w.innerWidth<=0||w.innerHeight<=0)return false;
 const visible=e=>{const b=e.getBoundingClientRect(),s=w.getComputedStyle(e);return b.width>0&&b.height>0&&b.bottom>0&&b.right>0&&b.top<w.innerHeight&&b.left<w.innerWidth&&s.display!=='none'&&s.visibility==='visible'&&!e.closest('[hidden],[aria-hidden="true"],[inert]');};
 return !Array.from(doc.querySelectorAll('input[type=password],input[type=email],input[type=tel],input[autocomplete~="username"],input[autocomplete~="one-time-code"],input[aria-label="Mobile number or email" i],iframe[src*="captcha"],iframe[src*="challenge"]')).some(visible);
}
async function quota347ExecuteSubscription(origin,ref,fetcher,signal,fixture=false){
 const result=(status,responseClass='unknown')=>({status,responseClass,attempted:true});
 if((origin!=='https://muse.ai'&&!(fixture&&origin==='https://fixture.example'))||!/^[a-f0-9]{40,64}$/.test(ref))return {status:'reference-unverified',responseClass:'unknown',attempted:false};
 if(signal?.aborted)return {status:'cancelled',responseClass:'cancelled',attempted:false};
 try{
  const response=await fetcher(origin+'/',{method:'POST',mode:'cors',credentials:'same-origin',redirect:'error',cache:'no-store',
   headers:{'Next-Action':ref,'Accept':'text/x-component','Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify([{includeAgreement:true}]),signal});
  if(signal?.aborted)return result('cancelled','cancelled');
  if(response.status===401||response.status===403)return result('auth','auth');
  if(response.status===429)return result('throttled','throttled');
  if(!response.ok||response.redirected||response.url!==origin+'/')return result('blocked','http-error');
  if(!/^text\/x-component(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return result('unrecognized','unexpected-media');
  const usage=await quota347ProjectFlight(response.body,signal);if(signal?.aborted)return result('cancelled','cancelled');
  if(!usage)return result('unrecognized','unknown-schema');
  return {status:'ok',responseClass:'rsc-success',attempted:true,...usage};
 }catch{return result(signal?.aborted?'cancelled':'unrecognized',signal?.aborted?'cancelled':'network-error');}
}
async function quota347DirectStep(doc,loc,op,id,fixture){
 const r=(status,attempted=false)=>({status,responseClass:'unknown',attempted});
 if(!doc?.defaultView||!/^[a-f0-9]{32}$/.test(id))return r('lease-lost');
 const w=doc.defaultView,key='__museHub347DirectLease',events=['pointerdown','pointermove','keydown','beforeinput','input','compositionstart','compositionend','focusin','focusout'];
 const clear=s=>{if(!s)return;s.abort.abort();s.clear();for(const t of events)doc.removeEventListener(t,s.listener,true);w.removeEventListener('focus',s.listener,true);clearTimeout(s.timer);if(w[key]===s)delete w[key];};
 if(op==='settle'){
  // Passive exact public-resource metadata only. No page navigation, DOM
  // content, credentials or network request. Require four consecutive
  // identical complete stamps, then the usual scan/check/execute still prove
  // the same set independently before any action reservation and request.
  if(w[key]||!quota347PageSafe(doc,loc,fixture))return r('proof-not-ready');
  const href=loc.href,until=Date.now()+8000;let previous=null,stable=0;
  while(Date.now()<until){
   if(w[key]||loc.href!==href||!quota347PageSafe(doc,loc,fixture))return r('cancelled');
   const stamp=quota347ResourceStamp(w.performance.getEntriesByType('resource'),loc.origin);
   if(stamp!==null&&stamp===previous)stable++;else stable=stamp!==null?1:0;
   previous=stamp;
   if(stable>=4)return r('ready');
   await new Promise(resolve=>w.setTimeout(resolve,600));
  }
  return r('resource-changed');
 }
 if(op==='cancel'||op==='release'){const s=w[key];if(s?.id===id){const active=s.interrupted;clear(s);return r(active?'cancelled':'released');}return r('lease-lost');}
 if(op==='scan'){
  if(w[key]||!quota347PageSafe(doc,loc,fixture))return r('proof-not-ready');
  const initialEntries=w.performance.getEntriesByType('resource');
  let ref=null,resourceStamp=quota347ResourceStamp(initialEntries,loc.origin);
  const state={id,href:loc.href,origin:loc.origin,interrupted:false,deadline:Date.now()+38000,abort:new AbortController(),set:x=>{ref=x},take:()=>{const v=ref;ref=null;return v},sameResources:()=>resourceStamp!==null&&resourceStamp===quota347ResourceStamp(w.performance.getEntriesByType('resource'),loc.origin),clear:()=>{ref=null;resourceStamp=null}};
  state.listener=e=>{if(e?.isTrusted){state.interrupted=true;state.clear();state.abort.abort();}};
  w[key]=state;for(const t of events)doc.addEventListener(t,state.listener,true);w.addEventListener('focus',state.listener,true);state.timer=setTimeout(()=>clear(state),38500);
  const scan=await quota347PublicScan(loc.origin,initialEntries,w.fetch.bind(w),quota347Hash,fixture,state.set,state.abort.signal);
  if(state.interrupted||!quota347PageSafe(doc,loc,fixture)||state.href!==loc.href||w[key]!==state){clear(state);return r('cancelled');}
  if(scan.complete&&scan.uniqueReference&&!state.sameResources()){clear(state);return {...scan,status:'resource-changed',complete:false,uniqueReference:false,leaseReady:false,attempted:false};}
  if(!scan.complete||!scan.uniqueReference)state.clear();
  return {...scan,leaseReady:scan.complete&&scan.uniqueReference,attempted:false};
 }
 const s=w[key];if(!s||s.id!==id||s.href!==loc.href||s.interrupted||Date.now()>=s.deadline||!quota347PageSafe(doc,loc,fixture))return r('lease-lost');
 if(op!=='check'&&op!=='execute')return r('lease-lost');
 if(!s.sameResources()){clear(s);return r('resource-changed');}
 if(op==='check')return r('ready');
 const ref=s.take();if(!ref)return r('lease-lost');
 const timer=setTimeout(()=>s.abort.abort(),10500);
 try{
  const response=await quota347ExecuteSubscription(s.origin,ref,w.fetch.bind(w),s.abort.signal,fixture);
  if(s.interrupted||s.href!==loc.href||w[key]!==s||!quota347PageSafe(doc,loc,fixture))return r('cancelled',response.attempted===true);
  if(!s.sameResources()){clear(s);return r('resource-changed',response.attempted===true);}
  return response;
 }finally{clearTimeout(timer);}
}
if(typeof module==='object'&&module.exports)module.exports={RESEARCH_CAP,quota347PublicScan,quota347ProjectFlight,quota347ExecuteSubscription,quota347DirectStep};
else return quota347DirectStep(document,location,/*quota347-op*/'scan',/*quota347-lease*/'none',/*quota347-fixture*/false);
})();
