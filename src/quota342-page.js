(()=>{
/* Read-only extractor for the already visible first-party settings Usage area.
   No custom requests, credential/local storage access, or raw text returned. The explicit reader alone may click known navigation controls. */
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

const quota3412ExtraHeading=/^(?:additional (?:usage(?: quota)?|(?:muse )?tokens?)|extra (?:usage(?: quota)?|tokens?)|额外(?:的)?(?:使用额度|额度|Token|令牌|用量))(?:\s*[:：]\s*|\s+|$)/i;
function quota3412ExtraRows(lines){
 const pcts=new Set(),tokens=new Set();let noExpiry=false;
 for(let raw of lines){if(typeof raw!=='string'||raw.length>160)continue;
  const line=raw.trim().replace(quota3412ExtraHeading,'').trim(),part=quota3412ExtraPart(line);
  if(part.extraUsedPct!=null)pcts.add(part.extraUsedPct);
  if(part.extraTokenText)tokens.add(part.extraTokenText);
  if(/^(?:从不过期|永不过期|never expires)[。.]?$/i.test(line))noExpiry=true;
 }
 if(pcts.size>1||tokens.size>1)return {};
 const out={};if(pcts.size===1)out.extraUsedPct=[...pcts][0];if(tokens.size===1)out.extraTokenText=[...tokens][0];
 if(noExpiry&&(out.extraUsedPct!=null||out.extraTokenText))out.extraNoExpiry=true;return out;
}
function quota342ParseUsage(lines,resetAt=null){
  if(!Array.isArray(lines)||lines.length>60)return null;
  const row=s=>String(s).trim().replace(/[ \t]+/g,' ');
  const pct='([0-9]{1,3}(?:\\.[0-9]{1,6})?)\\s*%';
  const weekly=/^(?:weekly (?:usage|tokens?|(?:token )?limit|(?:token )?allowance)|(?:this week(?:'s)? usage)|每周(?:用量|额度)|本周(?:用量|额度))(?:\s*[:：]\s*|$)/i;
  const extra=quota3412ExtraHeading;
  const amount='([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,16})';
  const token='(?:muse )?tokens?';
  let period='unknown',section='base',found=[],additional=[],extraLines=[],dateLabels=new Set(),planLabels=new Set();
  for(let line of lines){line=row(line);if(!line||line.length>160)continue;
    // Real public Muse screenshot: "Free plan 0% used" shares a visual row.
    const date=section==='base'&&/^(?:周限额|weekly (?:usage )?limit resets?)/i.test(line)?quota3412MonthDay(line):null;
    if(date){dateLabels.add(date);period='week';continue;}
    if(/^weekly (?:usage )?limit resets?(?:\s+on|\s+at|\s+in)\b/i.test(line)||/^周限额.{0,80}重置[。.]?$/.test(line)){period='week';continue;}
    const plan=line.match(/^((?:Free|Power|Maximum) plan|免费版)(?:\s*[:：·•]\s*|\s+|$)(.*)$/i);
    if(plan){section='base';const label=quota3412PlanLabel(plan[1]);if(label)planLabels.add(label);line=row(plan[2]);if(!line)continue;}
    if(weekly.test(line)){period='week';section='base';line=line.replace(weekly,'');if(!line)continue;}
    else if(extra.test(line)){section='extra';line=line.replace(extra,'');if(!line)continue;}
    if(section==='extra'){
      extraLines.push(line);
      const m=line.match(new RegExp('^'+amount+'\\s+'+token+'\\s+(?:remaining|left)$','i'))||line.match(new RegExp('^(?:remaining|剩余)\\s*[:：]?\\s*'+amount+'\\s*'+token+'$','i'));
      if(m){const n=Number(m[1].replace(/,/g,''));if(Number.isSafeInteger(n)&&n>=0)additional.push(n);}continue;
    }
    let m=line.match(new RegExp('^'+pct+'\\s+(?:of (?:your |the )?weekly (?:usage |token )?(?:limit|allowance) )?used(?:\\s*\\([0-9]+(?:\\.[0-9]+)?[KMB]?\\s+tokens?\\s+left\\))?$','i'))||line.match(new RegExp('^(?:used|已使用|已用)\\s*[:：]?\\s*'+pct+'$','i'));
    let kind='usedPct',value;
    if(!m){kind='remainingPct';m=line.match(new RegExp('^'+pct+'\\s+(?:remaining|left)$','i'))||line.match(new RegExp('^(?:remaining|剩余)\\s*[:：]?\\s*'+pct+'$','i'));}
    if(m){value=Number(m[1]);if(!Number.isFinite(value)||value<0||value>100)return null;if(/weekly/i.test(line))period='week';found.push({kind,value});continue;}
    m=line.match(new RegExp('^'+amount+'\\s+'+token+'\\s+(?:remaining|left)$','i'))||line.match(new RegExp('^(?:remaining|剩余)\\s*[:：]?\\s*'+amount+'\\s*'+token+'$','i'));
    if(m){value=Number(m[1].replace(/,/g,''));if(!Number.isSafeInteger(value)||value<0)return null;found.push({kind:'tokens',value});continue;}
    if(/^(?:weekly usage limit reached|you(?:'ve| have) reached your weekly usage limit|已达本周(?:用量|额度)上限)[.!。]?$/.test(line.toLowerCase())){period='week';found.push({kind:'limited',value:null});}
  }
  // No ambiguous or conflicting metrics. Do not merge supplemental tokens into weekly allowance.
  const distinct=[...new Map(found.map(x=>[JSON.stringify(x),x])).values()];
  if(new Set(additional).size>1)return null;
  let result=distinct[0];
  if(distinct.length===2){const used=distinct.find(x=>x.kind==='usedPct'),remaining=distinct.find(x=>x.kind==='remainingPct');if(!used||!remaining||Math.abs(used.value+remaining.value-100)>1e-8)return null;result=used;}
  else if(distinct.length!==1)return null;
  const extras=quota3412ExtraRows(extraLines);
  if(dateLabels.size===1)extras.resetDateLabel=[...dateLabels][0];if(planLabels.size===1)extras.planLabel=[...planLabels][0];
  return {kind:result.kind,value:result.value,period,resetAt:Number.isSafeInteger(resetAt)&&resetAt>0?resetAt:null,extraTokens:additional.length?additional[0]:null,...extras};
}
// A Settings link is allowed only if the visible official control points to the exact
// ordinary same-origin settings page or a narrowly identified in-page Settings entry.
function quota342SettingsHref(raw,loc,role='',target=''){
  if(typeof raw!=='string'||!raw||!loc||target&&target!=='_self')return false;
  if(raw==='#settings'||(raw==='#'&&role==='menuitem'))return true;
  try{
    const u=new URL(raw,loc.href);
    return u.protocol==='https:'&&u.origin===loc.origin&&!u.username&&!u.password&&
      (u.pathname==='/settings'||u.pathname==='/settings/')&&!u.search&&!u.hash;
  }catch{return false}
}
// Fixed, anonymous, in-page structure diagnostic. Unknown labels and content are never returned.
function quota345Layout(doc,loc){
 const output={ready:false,viewport:false,login:false,loginAutocomplete:false,loginLabel:false,loginHeading:false,challenge:false,knownMenu:0,menuNav:0,menuMain:0,menuMainNav:0,menuHit:0,menuLower:0,iconOnlyLower:0,settingsKnown:0,settingsExpand:0,settingsDialog:0,usageLabel:0};
 if(!doc||!loc||!['muse.ai','www.muse.ai','app.muse.ai','fixture.example'].includes(loc.hostname)||loc.protocol!=='https:')return output;
 const w=doc.defaultView;output.ready=doc.readyState==='complete';output.viewport=!!w&&w.innerWidth>0&&w.innerHeight>0;if(!output.viewport)return output;
 const vis=e=>{if(!e||!e.getClientRects().length||e.closest('[hidden],[inert],[aria-hidden="true"]'))return false;const b=e.getBoundingClientRect();if(b.right<=0||b.bottom<=0||b.left>=w.innerWidth||b.top>=w.innerHeight||b.width<=0||b.height<=0)return false;for(let n=e;n;n=n.parentElement){const c=w.getComputedStyle(n);if(c.visibility!=='visible'||c.display==='none'||Number(c.opacity)===0)return false;}return true;};
 const loginName=/^(?:Mobile number or email|手机号或电子邮件|手机号或邮箱)$/i;
 const textLeaf=e=>Array.from(e.childNodes||[]).filter(n=>n.nodeType===3).map(n=>(n.nodeValue||'').trim()).join(' ').trim();
 const named=(e,re)=>re.test((e.getAttribute('aria-label')||e.getAttribute('title')||textLeaf(e)).trim());
 const heads='h1,h2,h3,h4,h5,h6,[role="heading"]';
 const inputs=Array.from(doc.querySelectorAll('input,iframe[src*="captcha"],iframe[src*="challenge"]')).filter(vis);
 output.loginAutocomplete=inputs.some(e=>/\busername\b/i.test(e.getAttribute('autocomplete')||''));
 output.loginLabel=inputs.some(e=>loginName.test((e.getAttribute('aria-label')||e.getAttribute('placeholder')||'').trim()));
 output.loginHeading=Array.from(doc.querySelectorAll(heads)).some(e=>vis(e)&&/^(?:Log in or create an account|登录或创建账号)$/i.test(textLeaf(e)));
 output.challenge=inputs.some(e=>e.matches('input[type=password],input[type=email],input[type=tel],input[autocomplete~="one-time-code"],iframe[src*="captcha"],iframe[src*="challenge"]'));
 output.login=output.loginAutocomplete||output.loginLabel||output.loginHeading||output.challenge;
 const inc=k=>output[k]=Math.min(2,output[k]+1),navScope='nav,aside,[role="navigation"],[role="menu"],[role="menubar"]',menuName=/^(?:menu|open menu|主菜单|菜单|打开菜单|=|≡)$/i,settingsName=/^(?:settings|设置)$/i;
 for(const e of Array.from(doc.querySelectorAll('button,[role="button"],[role="menuitem"],a[href]')).slice(0,500)){
  if(!vis(e)||e.closest('form,article,[role="log"],[data-message-id],[contenteditable],[role="listitem"],[aria-label*="conversation" i],[data-testid*="conversation" i],[data-testid*="history" i],[data-testid*="chat-list" i]'))continue;
  const b=e.getBoundingClientRect(),lower=b.left<w.innerWidth*.35&&b.bottom>w.innerHeight*.66,nav=!!e.closest(navScope),main=!!e.closest('main,[role="main"]');
  const expand=e.matches('button,[role="button"]')&&named(e,settingsName)&&(e.getAttribute('aria-expanded')==='false'||/^(?:menu|dialog|true)$/.test(e.getAttribute('aria-haspopup')||''));if(expand)inc('settingsExpand');
   if(!lower&&!nav&&!expand)continue;
  if(named(e,menuName)){inc('knownMenu');if(nav)inc('menuNav');if(main)inc('menuMain');if(main&&nav)inc('menuMainNav');if(lower)inc('menuLower');const hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);if(hit&&(hit===e||e.contains(hit)))inc('menuHit');}
  else if(lower&&!e.getAttribute('aria-label')&&!e.getAttribute('title')&&!textLeaf(e)&&b.width<=82&&b.height<=82)inc('iconOnlyLower');
  if((nav||expand)&&named(e,settingsName))inc('settingsKnown');
 }
 for(const dialog of Array.from(doc.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"]')).filter(vis).slice(0,12)){
  const elements=Array.from(dialog.querySelectorAll(heads+',div,span,p,label')).filter(e=>vis(e)&&(!e.childElementCount||e.matches(heads))&&!e.closest('button,a[href],[role="tab"],form,article'));
  if(settingsName.test((dialog.getAttribute('aria-label')||'').trim())||elements.some(e=>settingsName.test(textLeaf(e)))){inc('settingsDialog');for(const e of elements)if(/^(?:usage|用量|使用量|使用情况)$/i.test(textLeaf(e)))inc('usageLabel');}
 }
 return output;
}
// Only examine already-loaded, explicitly public, same-origin immutable JS via the browser cache.
// Never identify or replay a request, never capture private responses, never return asset URLs/body/action IDs.
async function quota345PublicAssets(doc,loc,fetcher=fetch,perf=performance){
 const result={checked:0,candidates:0,complete:false,found:false,unique:false,available:false};
 const layout=quota345Layout(doc,loc);if(layout.login||!layout.ready)return result;
 let urls=[];try{
  for(const entry of perf.getEntriesByType('resource')){
   if(entry.initiatorType!=='script')continue;
   const u=new URL(entry.name,loc.href);
   if(u.origin!==loc.origin||u.username||u.password||u.search||u.hash||!/^\/_next\/(?:static|immutable)\/[A-Za-z0-9_./~%-]+\.js$/.test(u.pathname))continue;
   if(!urls.includes(u.href))urls.push(u.href);
  }
 }catch{return result;}
 const max=32;result.candidates=Math.min(max+1,urls.length);if(!urls.length)return result;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
 let count=0,complete=urls.length<=max;
 try{
  for(const url of urls.slice(0,max)){
   if(controller.signal.aborted){complete=false;break;}
   try{
    const r=await fetcher(url,{credentials:'omit',mode:'same-origin',cache:'only-if-cached',redirect:'error',signal:controller.signal});
    if(!r.ok||r.url!==url||!/javascript|ecmascript/i.test(r.headers.get('content-type')||'')||!r.body){complete=false;continue;}
    const decoder=new TextDecoder(),reader=r.body.getReader();let total=0,text='';
    try{while(true){const chunk=await reader.read();if(chunk.done)break;total+=chunk.value.byteLength;if(total>262144){complete=false;await reader.cancel();text='';break;}text+=decoder.decode(chunk.value,{stream:true});}text+=decoder.decode();}catch{complete=false;try{await reader.cancel()}catch{};continue;}
    if(total>262144)continue;
    result.checked++;result.available=true;
    // Confirm adjacent public server-reference declaration by pattern only, never capture the opaque identifier.
    for(let i=text.indexOf('fetchSubscriptionAction');i>=0;i=text.indexOf('fetchSubscriptionAction',i+1)){
     if(/createServerReference/.test(text.slice(Math.max(0,i-240),i))&&/["'][0-9a-f]{32,64}["']/.test(text.slice(Math.max(0,i-160),i)))count=Math.min(2,count+1);
    }
   }catch{complete=false;}
  }
 }finally{clearTimeout(timer);}
 result.complete=complete&&result.checked===urls.length;result.found=count>0;result.unique=result.complete&&count===1;return result;
}
// Same-document lease buttons must express a popup, never a route/link.
// This is stricter than the isolated manual reader's ordinary Settings navigation.
function quota346PopupOnly(e){
 if(!e||!e.matches('button,[role="button"],[role="menuitem"]')||e.matches('a,area,form')||e.form)return false;
 for(const key of e.getAttributeNames()){
   if(/^(?:href|target|download|form(?:action|target|method|enctype)?|to|router-?link|data-(?:href|url|route|path|link|to|nav-to|destination|target|router(?:-link)?|navigation|navigate|nav))$/i.test(key))return false;
 }
 const action=e.getAttribute('data-action')||'';
 return !action||/^(?:settings|menu|dialog|(?:open|close|toggle)-(?:settings|menu|dialog))$/i.test(action);
}
function quota342ReadPage(doc,loc,action='read',lease=null){
  const status=s=>({status:s});
  if(!doc||!loc||doc.readyState!=='complete')return status('waiting');
  const h=String(loc.hostname||'').toLowerCase(),scheme=String(loc.protocol||'');
  if(scheme!=='https:'||loc.port&&loc.port!=='443'||!['muse.ai','www.muse.ai','app.muse.ai','fixture.example'].includes(h))return status('wrong-source');
  const viewport=doc.defaultView, clip=(a,b)=>({left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)});
  const area=e=>{
    if(!e||!e.getClientRects().length||e.closest('[hidden],[aria-hidden="true"],[inert]'))return null;
    let box={left:0,top:0,right:viewport.innerWidth,bottom:viewport.innerHeight};
    for(let n=e;n;n=n.parentElement){
      const cs=viewport.getComputedStyle(n);
      if(cs.visibility!=='visible'||cs.display==='none'||Number(cs.opacity)===0)return null;
      if(n!==e&&/(?:hidden|clip|auto|scroll)/.test(cs.overflowX+' '+cs.overflowY)){
        const b=n.getBoundingClientRect();
        box=clip(box,{left:/hidden|clip|auto|scroll/.test(cs.overflowX)?b.left:box.left,right:/hidden|clip|auto|scroll/.test(cs.overflowX)?b.right:box.right,top:/hidden|clip|auto|scroll/.test(cs.overflowY)?b.top:box.top,bottom:/hidden|clip|auto|scroll/.test(cs.overflowY)?b.bottom:box.bottom});
      }
    }
    return box;
  };
  const vis=e=>{const a=area(e);if(!a)return false;const b=clip(a,e.getBoundingClientRect());return b.right>b.left&&b.bottom>b.top;};
  const visibleLines=e=>{
    const walker=doc.createTreeWalker(e,4),ranges=[],r=doc.createRange();let n,i=0;
    while((n=walker.nextNode())){
      if(++i>400)return null;
      const text=n.nodeValue?.trim();if(!text)continue;
      const a=area(n.parentElement);if(!a)continue;r.selectNodeContents(n);
      const boxes=Array.from(r.getClientRects());if(!boxes.length)continue;
      // Only fully shown text fragments; no offscreen or clipped numbers.
      if(boxes.some(b=>b.left<a.left-1||b.right>a.right+1||b.top<a.top-1||b.bottom>a.bottom+1))continue;
      if(boxes.length!==1&&text.length>160)continue;
      ranges.push({top:boxes[0].top,left:boxes[0].left,text});
    }
    ranges.sort((a,b)=>a.top-b.top||a.left-b.left);
    const lines=[];let top=-Infinity;
    for(const q of ranges){if(Math.abs(q.top-top)>3){lines.push(q.text);top=q.top;}else lines[lines.length-1]+=' '+q.text;}
    return lines.join('\n');
  };
  const visibleRootLogin=quota345Layout(doc,loc).login;
  if(visibleRootLogin)return status('auth');
  // Live UIA evidence: the official page has a unique "设置" (Settings) button with
  // public expand/collapse semantics rather than a "Menu" label. Only the same narrow control is admitted.
  const expandableSettings=e=>{
    if(!e.matches('button,[role="button"]'))return false;
    const expanded=e.getAttribute('aria-expanded'),popup=e.getAttribute('aria-haspopup');
    if(expanded==='true'||!(expanded==='false'||/^(?:menu|dialog|true)$/.test(popup||'')))return false;
    const label=(e.getAttribute('aria-label')||e.getAttribute('title')||(visibleLines(e)||'')).trim();
    return /^(?:settings|设置)$/i.test(label);
  };
  const controls=()=>Array.from(doc.querySelectorAll('button,[role="button"],[role="menuitem"],a[href]')).filter(e=>{
    if(!vis(e)||e.disabled||e.getAttribute('aria-disabled')==='true'||e.closest('form,article,[role="log"],[data-message-id],[contenteditable],[role="listitem"],[aria-label*="conversation" i],[aria-label*="history" i],[aria-label*="chat history" i],[data-testid*="conversation" i],[data-testid*="history" i],[data-testid*="chat-list" i]'))return false;
    const b=e.getBoundingClientRect(),lowerLeft=b.left<viewport.innerWidth*.35&&b.bottom>viewport.innerHeight*.66;
    // A genuine navigation/aside may live inside an app-wide main shell; chat content still remains excluded.
    if(e.closest('main,[role="main"]')&&!e.closest('nav,aside,[role="navigation"],[role="menu"],[role="menubar"]')&&!expandableSettings(e))return false;
    if(!e.closest('[role="menu"],[role="menubar"]')&&!lowerLeft&&!e.getAttribute('aria-label')&&!e.getAttribute('title')&&!expandableSettings(e))return false;
    if(!e.closest('[role="menu"],[role="menubar"],nav,aside,[role="navigation"]')&&!lowerLeft&&!expandableSettings(e))return false;
    const hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    return !!hit&&(hit===e||e.contains(hit));
  });
  const named=(e,re)=>{
    let label=(e.getAttribute('aria-label')||e.getAttribute('title')||'').trim();
    if(!label){
      const b=e.getBoundingClientRect(),lowerLeft=b.left<viewport.innerWidth*.35&&b.bottom>viewport.innerHeight*.66;
      if(!e.closest('[role="menu"],[role="menubar"]')&&!lowerLeft)return false;
      label=(visibleLines(e)||'').trim();if(label.length>24)return false;
    }
    return re.test(label);
  };
  const danger=/manage|billing|payment|purchase|checkout|subscri(?:be|ption)|upgrade|auth|log[-_ ]?in|sign[-_ ]?in|verify|verification|challenge|captcha|switch[-_ ]?account|_blank|new[-_ ]?window/i;
  const routeAttrs=['data-href','data-url','data-route','data-path','data-link','data-to','data-nav-to','data-destination'];
  const basicControl=e=>{
    if(e.form||e.hasAttribute('form')||e.hasAttribute('formaction')||e.hasAttribute('formtarget')||e.hasAttribute('formmethod')||(e.getAttribute('type')||'').toLowerCase()==='submit')return false;
    const target=e.getAttribute('target');if(target&&target!=='_self')return false;
    for(const key of ['id','name','title','aria-label','aria-controls','data-testid','data-action','data-target','data-namespace','href',...routeAttrs]){
      const raw=e.getAttribute(key);if(!raw)continue;
      let decoded=raw;try{decoded=decodeURIComponent(raw)}catch{return false}
      if(danger.test(decoded))return false;
    }
    return true;
  };
  // The real localized Settings menu gives its sole ordinary item a documented keyboard shortcut.
  // Accept that suffix only for a genuine menuitem inside the exact named Settings menu.
  const shortcutSettingsName=/^(?:settings|设置|設定|设定)\s*(?:\([Cc]trl\s*\+\s*,\)|（[Cc]trl\s*\+\s*,）|[Cc]trl\s*\+\s*,|⌘,|⌘ ,)$/i;
  const shortcutSettings=e=>{
    if(!e.matches('[role="menuitem"]'))return false;
    const menu=e.closest('[role="menu"]');if(!menu||!vis(menu))return false;
    const ref=menu.getAttribute('aria-labelledby')||'',label=menu.getAttribute('aria-label')||menu.getAttribute('title')||(ref&&!/\s/.test(ref)?(doc.getElementById(ref)?visibleLines(doc.getElementById(ref))||'':''):'');
    if(!/^(?:settings|设置|設定|设定)$/i.test(label.trim()))return false;
    return shortcutSettingsName.test((e.getAttribute('aria-label')||e.getAttribute('title')||(visibleLines(e)||'')).trim());
  };
  const safeSettings=e=>{
    if(!basicControl(e))return false;
    // An aria-label cannot authorize a visibly different action or a poisonous subtitle.
    const visible=visibleLines(e);if(visible==null||visible.trim()&&!/^(?:settings|设置)$/i.test(visible.trim())&&!(shortcutSettings(e)&&shortcutSettingsName.test(visible.trim())))return false;
    const role=e.getAttribute('role')||'',target=e.getAttribute('target')||'';
    for(const key of routeAttrs){
      const raw=e.getAttribute(key);if(raw&&!/^(?:settings|settings-dialog)$/i.test(raw)&&!quota342SettingsHref(raw,loc,role,target))return false;
    }
    const action=e.getAttribute('data-action')||'',dest=e.getAttribute('data-target')||'';
    if(/[/?#]/.test(action)&&!quota342SettingsHref(action,loc,role,target))return false;
    if(/[/?#]/.test(dest)&&!/^#settings(?:-dialog)?$/.test(dest)&&!quota342SettingsHref(dest,loc,role,target))return false;
    if(e.matches('a[href]'))return quota342SettingsHref(e.getAttribute('href'),loc,role,target);
    return !e.hasAttribute('href')&&e.matches('button,[role="button"],[role="menuitem"]');
  };
  const menuName=/^(?:menu|open menu|主菜单|菜单|打开菜单|=|≡)$/i;
  const safeMenu=e=>{
    if(!basicControl(e)||e.hasAttribute('href')||!e.matches('button,[role="button"],[role="menuitem"]'))return false;
    const visible=visibleLines(e);if(visible==null||visible.trim()&&!menuName.test(visible.trim()))return false;
    if(/^(?:=|≡)$/.test(visible.trim())){const b=e.getBoundingClientRect();if(b.left>=viewport.innerWidth*.35||b.bottom<=viewport.innerHeight*.66||b.width>82||b.height>82)return false;}
    for(const key of routeAttrs){const raw=e.getAttribute(key);if(raw&&!/^#?menu(?:-dialog)?$/i.test(raw))return false;}
    for(const key of ['data-target','data-action']){const raw=e.getAttribute(key);if(raw&&/[/?#]/.test(raw)&&!/^#menu(?:-dialog)?$/i.test(raw))return false;}
    return true;
  };
  // This path is reachable ONLY from the dedicated, explicit, visible reader window;
  // a passive read on the user's normal chat page never clicks anything.
  const advance=()=>{
    if(action!=='menu'&&action!=='settings')return status('not-usage');
    const c=controls();
    if(lease){
      // The actual signed-in original view has the uniquely verified Settings expansion,
      // followed by its exact named Settings menu/item. Never navigate or click generic controls.
      if(action==='menu'){
        const candidates=c.filter(expandableSettings);
        if(candidates.length!==1)return status(candidates.length?'ambiguous-nav':'not-usage');
        if(!safeSettings(candidates[0])||!quota346PopupOnly(candidates[0]))return status('ambiguous-nav');
        lease.opener=candidates[0];
        return status(lease.click(lease.opener,'menu')?'clicked-menu':'lease-lost');
      }
      if(!lease.menu||!lease.menu.isConnected)return status('not-usage');
      const candidates=c.filter(e=>lease.menu.contains(e)&&shortcutSettings(e));
      if(candidates.length!==1)return status(candidates.length?'ambiguous-nav':'not-usage');
      if(!safeSettings(candidates[0])||!quota346PopupOnly(candidates[0]))return status('ambiguous-nav');
      return status(lease.click(candidates[0],'dialog')?'clicked-settings':'lease-lost');
    }
    if(c.some(e=>named(e,/^(?:log in|sign in|登录|登入|verify|验证)$/i)))return status('auth');
    const setting=c.filter(e=>e.getAttribute('aria-expanded')!=='true'&&(expandableSettings(e)?action==='menu':(named(e,/^(?:settings|设置)$/i)||shortcutSettings(e))&&!!e.closest('[role="menu"],nav,aside,[role="navigation"]')));
    if(setting.length===1){if(!safeSettings(setting[0]))return status('ambiguous-nav');const expansion=expandableSettings(setting[0]);setting[0].click();return status(expansion?'clicked-menu':'clicked-settings');}
    if(setting.length>1)return status('ambiguous-nav');
    if(action!=='menu')return status('not-usage');
    const menu=c.filter(e=>named(e,menuName)&&!e.matches('a[href]')&&(
      !!e.closest('nav,aside,[role="navigation"]')||(e.getBoundingClientRect().left<viewport.innerWidth*.35&&e.getBoundingClientRect().bottom>viewport.innerHeight*.66)
    ));
    if(menu.length!==1)return status(menu.length>1?'ambiguous-nav':'not-usage');
    if(!safeMenu(menu[0]))return status('ambiguous-nav');
    menu[0].click();return status('clicked-menu');
  };
  // Never inspect whole chat text. Require a visible Settings dialog or semantically dedicated settings page.
  const heads='h1,h2,h3,h4,h5,h6,[role="heading"]';
  const exact=(e,regex)=>vis(e)&&regex.test((visibleLines(e)||'').trim());
  const settingsName=/^(?:settings|设置)$/i;
  const plainLabels=(scope,re)=>Array.from(scope.querySelectorAll(heads+',legend,div,span,p,label')).filter(e=>{
    if(!e.matches(heads+',legend')&&e.childElementCount!==0)return false;
    if(e.closest('button,[role="button"],[role="tab"],[role="menuitem"],a[href],form,article,[role="log"],[role="message"],[data-message-id],[contenteditable]'))return false;
    // Compare exact visible label only; never return text or scan a whole unrelated page.
    return exact(e,re);
  }).filter((e,i,all)=>!all.some(q=>q!==e&&e.contains(q)));
  const rootNamed=e=>{
    if(Array.from(e.querySelectorAll(heads)).some(x=>exact(x,/^(?:billing|payment|checkout|manage subscription|buy tokens|account management|账单|支付|购买|订阅管理)$/i)))return false;
    // Some actual dialogs use an ordinary visually shown Settings label, or an accessible dialog name.
    if(settingsName.test((e.getAttribute('aria-label')||'').trim()))return true;
    const id=e.getAttribute('aria-labelledby');
    if(id&&/^[^\s]+$/.test(id)){const label=doc.getElementById(id);if(label&&e.contains(label)&&exact(label,settingsName))return true;}
    return plainLabels(e,settingsName).length>0;
  };
  const selectTop=(selector)=>{const all=Array.from(doc.querySelectorAll(selector)).filter(vis);return all.filter(r=>!all.some(q=>q!==r&&r.contains(q)));};
  const dialogs=selectTop('dialog[open],[role="dialog"],[aria-modal="true"]');
  const menus=selectTop('[role="menu"],[role="menubar"]');
  let roots=Array.from(doc.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"]')).filter(vis);
  if(/^\/settings(?:\/|$)/i.test(loc.pathname||''))roots.push(...Array.from(doc.querySelectorAll('main,[role="main"]')).filter(vis));
  roots=[...new Set(roots)].filter(rootNamed);
  // Nested duplicate settings scopes are not two accounts: choose the deepest.
  roots=roots.filter(r=>!roots.some(q=>q!==r&&r.contains(q)));
  if(lease){
    const ownsSettingsMenu=m=>{
      const ref=m.getAttribute('aria-labelledby')||'',label=m.getAttribute('aria-label')||m.getAttribute('title')||(ref&&!/\s/.test(ref)&&doc.getElementById(ref)?visibleLines(doc.getElementById(ref))||'':'');
      return settingsName.test(label.trim());
    };
    const exactRoot=dialogs.length===1&&roots.length===1&&roots[0]===dialogs[0]?roots[0]:null;
    if(lease.initial){
      lease.initial=false;
      if(dialogs.length||menus.length){if(!exactRoot||menus.length)return status('foreign-popup');lease.existing=exactRoot;}
      else if(roots.length)return status('foreign-popup');
    }
    if(lease.existing){
      if(exactRoot!==lease.existing||menus.length)return status('foreign-popup');
      if(action==='close'||action==='finalize')return status('existing');
      // A user-owned Settings dialog is strictly passive; never navigate or close it.
      if(action!=='read')return status('existing');
    }else if(lease.pending==='menu'){
      if(dialogs.length){
        if(!exactRoot||menus.length)return status('foreign-popup');
        lease.dialog=exactRoot;lease.pending=null;
      }else if(menus.length){
        if(menus.length!==1||!ownsSettingsMenu(menus[0]))return status('foreign-popup');
        lease.menu=menus[0];lease.pending=null;
      }
    }else if(lease.pending==='dialog'){
      if(dialogs.length){
        if(!exactRoot||menus.some(m=>m!==lease.menu))return status('foreign-popup');
        lease.dialog=exactRoot;lease.pending=null;
      }else if(menus.some(m=>m!==lease.menu))return status('foreign-popup');
    }else if(!lease.closing){
      if(dialogs.some(x=>x!==lease.dialog)||menus.some(x=>x!==lease.menu))return status('foreign-popup');
      if(lease.dialog&&(!lease.dialog.isConnected||exactRoot!==lease.dialog))return status('lease-lost');
    }
    if(action==='close'){
      if(lease.closing)return status('closing');
      if(lease.dialog){
        if(exactRoot!==lease.dialog||menus.some(x=>x!==lease.menu))return status('foreign-popup');
        const closeName=/^(?:close|关闭|關閉)$/i;
        const candidates=Array.from(lease.dialog.querySelectorAll('button,[role="button"]')).filter(el=>{
          if(!vis(el)||el.disabled||el.getAttribute('aria-disabled')==='true'||!basicControl(el)||!quota346PopupOnly(el)||el.closest('form,article,[role="log"]'))return false;
          const n=(el.getAttribute('aria-label')||el.getAttribute('title')||visibleLines(el)||'').trim(),v=(visibleLines(el)||'').trim();
          if(!closeName.test(n)||v&&!closeName.test(v)&&v!=='×')return false;
          const b=el.getBoundingClientRect(),hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !!hit&&(hit===el||el.contains(hit));
        });
        if(candidates.length!==1)return status('cleanup-unavailable');
        lease.closing=true;return status(lease.click(candidates[0],null)?'closing':'lease-lost');
      }
      if(lease.menu){
        if(dialogs.length||menus.length!==1||menus[0]!==lease.menu||!lease.opener?.isConnected||!vis(lease.opener)||lease.opener.getAttribute('aria-expanded')!=='true'||!safeSettings(lease.opener)||!quota346PopupOnly(lease.opener))return status('cleanup-unavailable');
        const b=lease.opener.getBoundingClientRect(),hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        if(!hit||!(hit===lease.opener||lease.opener.contains(hit)))return status('cleanup-unavailable');
        lease.closing=true;return status(lease.click(lease.opener,null)?'closing':'lease-lost');
      }
      return status('closed');
    }
    if(action==='finalize'){
      if(dialogs.length||menus.length)return status('closing');
      // Restore only prior DOM focus, never activate OS windows. A changed focus or input already revoked this lease.
      if(!lease.prior?.isConnected)return status('cleanup-unavailable');
      if(!lease.interrupted&&!doc.hasFocus()&&doc.activeElement!==lease.prior&&lease.prior!==doc.body&&lease.prior!==doc.documentElement){
        lease.ownAction=true;try{lease.prior.focus({preventScroll:true});}catch{}finally{lease.ownAction=false;}
        if(doc.hasFocus())return status('user-active');
      }
      if(doc.activeElement!==lease.prior)return status('cleanup-unavailable');
      return status('closed');
    }
    if(roots.length&&!exactRoot)return status('foreign-popup');
    if(action==='read'&&!roots.length)return status(lease.pending?'waiting':'ready');
    if(action==='settings'&&!lease.menu&&lease.pending)return status('waiting');
    if(lease.existing&&roots.length!==1)return status('foreign-popup');
  }
  if(roots.length!==1)return roots.length>1?status('ambiguous-nav'):advance();
  const root=roots[0];
  if(root.querySelector('input[type="password"],input[autocomplete="one-time-code"]'))return status('not-usage');
  const usageName=/^(?:usage|用量|使用量|使用情况)$/i;
  function advanceUsage(){
    if(lease)return status('not-usage');
    if(!['menu','settings','usage','general'].includes(action))return status('not-usage');
    // The sole Settings root is already verified. Do not treat headings or generic text as tabs.
    const candidates=Array.from(root.querySelectorAll('button,[role="button"],[role="tab"],[role="menuitem"],a[href]')).filter(e=>{
      if(!vis(e)||e.closest(heads)||e.closest('form,article,[role="log"],[role="message"],[contenteditable],[data-message-id]'))return false;
      const label=(e.getAttribute('aria-label')||e.getAttribute('title')||(visibleLines(e)||'')).trim();
      return label.length<=24&&usageName.test(label);
    });
    if(!candidates.length&&action!=='general'){
      const generalName=/^(?:general|常规|通用)$/i;
      const general=Array.from(root.querySelectorAll('[role="tab"],button[aria-controls],button[aria-selected]')).filter(e=>{
        if(!vis(e)||e.closest(heads)||e.closest('form,article,[role="log"],[data-message-id],[contenteditable]'))return false;
        const name=(e.getAttribute('aria-label')||e.getAttribute('title')||(visibleLines(e)||'')).trim();
        return generalName.test(name);
      });
      if(general.length>1)return status('ambiguous-nav');
      if(general.length===1){
        const g=general[0],visible=visibleLines(g);
        if(visible==null||visible.trim()&&!generalName.test(visible.trim())||!basicControl(g)||g.disabled||g.getAttribute('aria-disabled')==='true'||g.getAttribute('aria-selected')==='true'||g.getAttribute('aria-current')==='page'||g.getAttribute('data-state')==='active'||g.hasAttribute('href'))return status('not-usage');
        for(const key of routeAttrs){const raw=g.getAttribute(key);if(raw&&!/^(?:general|settings|#general)$/i.test(raw))return status('ambiguous-nav');}
        const b=g.getBoundingClientRect(),hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        if(!hit||!(hit===g||g.contains(hit)))return status('not-usage');
        g.click();return status('clicked-general');
      }
    }
    if(candidates.length!==1)return status(candidates.length>1?'ambiguous-nav':'not-usage');
    const tab=candidates[0];
    const visible=visibleLines(tab);if(visible==null||visible.trim()&&!usageName.test(visible.trim()))return status('ambiguous-nav');
    if(!basicControl(tab)||tab.disabled||tab.getAttribute('aria-disabled')==='true'||tab.getAttribute('aria-selected')==='true'||tab.getAttribute('aria-current')==='page'||tab.getAttribute('type')==='submit')return status('not-usage');
    if(tab.matches('a[href]')){
      const raw=tab.getAttribute('href')||'',target=tab.getAttribute('target')||'';
      if(target&&target!=='_self')return status('ambiguous-nav');
      try{
        const u=new URL(raw,loc.href),path=u.pathname.replace(/\/$/,'');
        const inPage=raw==='#usage'||(raw==='#'&&tab.matches('[role="tab"],[role="menuitem"]'));
        const settingsUsage=u.origin===loc.origin&&(
          (path==='/settings/usage'&&!u.search&&(!u.hash||u.hash==='#usage'))||
          (path==='/settings'&&(!u.search&&u.hash==='#usage'||u.search==='?tab=usage'&&!u.hash))
        );
        if(!inPage&&!settingsUsage)return status('ambiguous-nav');
      }catch{return status('ambiguous-nav')}
    }
    const b=tab.getBoundingClientRect(),hit=doc.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    if(!hit||!(hit===tab||tab.contains(hit)))return status('not-usage');
    tab.click();return status('clicked-usage');
  }
  const titles=plainLabels(root,usageName);
  if(titles.length!==1)return titles.length>1?status('ambiguous-nav'):advanceUsage();
  const title=titles[0];
  const semantic=title.closest('section,[role="region"],fieldset');
  const unsafe=s=>!s||s===root||!root.contains(s)||!vis(s)||s.querySelector('textarea,[contenteditable],input,form,[role="textbox"],article,[role="log"],[role="message"],[data-message-id]')||
    Array.from(s.querySelectorAll(heads)).some(x=>vis(x)&&!exact(x,/^(?:usage|用量|使用量|使用情况|weekly usage|weekly limit|weekly allowance|(?:Free|Power|Maximum) plan|免费版|本周用量|本周额度|每周额度|每周用量|additional (?:muse )?tokens?|extra tokens?|additional (?:usage|usage quota)|extra (?:usage|usage quota)|额外(?:的)?(?:使用额度|额度|Token|令牌|用量))$/i));
  const parseScope=(s,adjacent=false)=>{
    if(unsafe(s))return null;
    const text=visibleLines(s);
    if(typeof text!=='string'||text.length>1800)return null;
    // Ordinary adjacent cards need the known plan/weekly semantics to disambiguate from other settings.
    if(adjacent&&!/^(?:(?:(?:Free|Power|Maximum) plan|免费版)(?:\s|$)|Weekly (?:usage|limit|allowance)(?:\s|$)|周限额|本周(?:用量|额度)|每周(?:用量|额度))/im.test(text))return null;
    let times=Array.from(s.querySelectorAll('time[datetime]')).filter(t=>vis(t)&&/^(?:resets?|refreshes?|重置|刷新|weekly (?:usage )?limit resets?|周限额重置时间|周限额重置日期)(?:\s|[:：])/i.test((visibleLines(t.parentElement)||'').trim()));
    let resetAt=null;
    if(times.length===1){const iso=times[0].getAttribute('datetime')||'';if(/^\d{4}-\d\d-\d\dT\d\d:\d\d(?:\:\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(iso)){const ts=Date.parse(iso);if(Number.isSafeInteger(ts)&&ts>0)resetAt=ts;}}
    return quota342ParseUsage(text.split(/\r?\n/),resetAt);
  };
  let parsed=null;
  if(semantic&&semantic!==root&&root.contains(semantic))parsed=parseScope(semantic);
  else{
    // Public real Settings layout: a simple Usage title followed by one plan card.
    // Prefer only this immediately adjacent card, not the surrounding account/payment/settings pane.
    const host=title.parentElement;
    const adjacent=title.nextElementSibling||(host&&host!==root&&host.childElementCount===1?host.nextElementSibling:null);
    if(adjacent&&root.contains(adjacent)&&vis(adjacent)&&adjacent.childElementCount>0){
      parsed=parseScope(adjacent,true);
      // The real Usage UI may have a separate supplemental card immediately after
      // the weekly card. Only read that bounded exact-labeled sibling, never its parent.
      const supplemental=adjacent.nextElementSibling;
      if(parsed&&supplemental&&root.contains(supplemental)&&!unsafe(supplemental)&&parsed.extraUsedPct==null&&!parsed.extraTokenText&&parsed.extraTokens==null){
        const text=visibleLines(supplemental);if(typeof text==='string'&&text.length<=600){
          const rows=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
          if(rows.length<=12&&rows.length&&quota3412ExtraHeading.test(rows[0]))Object.assign(parsed,quota3412ExtraRows(rows));
        }
      }
      // No broad ancestor fallback if an adjacent card exists but cannot be safely read.
    }else if(host&&host!==root){
      let bounded=host;
      if(host.childElementCount<=1&&host.parentElement!==root&&host.parentElement?.childElementCount<=3)bounded=host.parentElement;
      parsed=parseScope(bounded);
    }
  }
  return parsed?{status:'ok',...parsed}:status('unrecognized');}

/* A short-lived capability on ONE already-bound document. No values, chat text,
   tokens, storage or network APIs. A trusted user event irrevocably revokes it. */
function quota346LeaseEvent(state,event){if(event&&event.isTrusted&&!state.ownAction)state.interrupted=true;}
// Optional standard web Navigation API: prevent only a non-user navigation
// synchronously attempted by our exact popup click. User navigation revokes the
// lease and proceeds normally; hidden native guard remains the fallback.
function quota346NavigationEvent(state,event,hasFocus){
 if(!state||!event)return;
 if(state.ownAction&&!state.interrupted&&!hasFocus&&event.userInitiated===false&&event.cancelable===true){
   event.preventDefault();if(event.defaultPrevented)state.navigationPrevented=true;
 }
 state.interrupted=true;
}
function quota346BoundStep(doc,loc,op,id){
 const result=status=>({status});
 if(!doc||!doc.defaultView||!loc||!/^[a-f0-9]{32}$/.test(id)||!['muse.ai','www.muse.ai','app.muse.ai','fixture.example'].includes(loc.hostname)||loc.protocol!=='https:')return result('lease-lost');
 const w=doc.defaultView,key='__museHubQuota346Lease';
 const events=['pointerdown','pointermove','wheel','keydown','beforeinput','input','compositionstart','compositionend','focusin','focusout'];
 const release=s=>{if(!s)return;for(const event of events)doc.removeEventListener(event,s.listener,true);w.removeEventListener('focus',s.listener,true);w.removeEventListener('blur',s.listener,true);if(s.navigationApi&&s.navigationListener)s.navigationApi.removeEventListener('navigate',s.navigationListener);clearTimeout(s.timer);if(w[key]===s)delete w[key];};
 if(op==='release'){
   const previous=w[key];if(!previous||previous.id!==id)return result('lease-lost');
   const last=previous.href!==loc.href||Date.now()>previous.deadline?'lease-lost':previous.interrupted||doc.hasFocus()?'user-active':'released';
   release(previous);return result(last);
 }
 const generation=()=>{
   const admitted=/^(?:stop|stop generating|stop response|停止|停止生成|停止回复)$/i;
   return Array.from(doc.querySelectorAll('button,[role="button"]')).some(el=>{
     const b=el.getBoundingClientRect();if(!el.getClientRects().length||b.width<=0||b.height<=0||b.right<=0||b.bottom<=0||b.left>=w.innerWidth||b.top>=w.innerHeight||el.closest('[hidden],[aria-hidden="true"],[inert]'))return false;
     return admitted.test((el.getAttribute('aria-label')||el.getAttribute('title')||'').trim())||el.getAttribute('data-testid')==='stop-button';
   });
 };
 if(op==='begin'){
   if(w[key])return result('lease-lost');
   if(doc.hasFocus())return result('user-active');
   if(generation())return result('generation-active');
   const state={id,href:loc.href,prior:doc.activeElement,interrupted:false,ownAction:false,initial:true,pending:null,opener:null,menu:null,dialog:null,existing:null,closing:false,deadline:Date.now()+12000};
   state.listener=event=>quota346LeaseEvent(state,event);
   if(w.navigation&&typeof w.navigation.addEventListener==='function'&&typeof w.NavigateEvent==='function'&&'userInitiated' in w.NavigateEvent.prototype){
     state.navigationApi=w.navigation;state.navigationListener=event=>quota346NavigationEvent(state,event,doc.hasFocus());state.navigationApi.addEventListener('navigate',state.navigationListener);
   }
   w[key]=state;for(const event of events)doc.addEventListener(event,state.listener,true);w.addEventListener('focus',state.listener,true);w.addEventListener('blur',state.listener,true);
   state.timer=setTimeout(()=>release(state),12500);
 }
 const s=w[key];
 if(!s||s.id!==id||s.href!==loc.href||Date.now()>s.deadline)return result('lease-lost');
 if(s.navigationPrevented)return result('navigation-prevented');
 if(s.interrupted||doc.hasFocus())return result('user-active');
 if(generation())return result('generation-active');
 s.click=(target,pending)=>{
   if(s.interrupted||doc.hasFocus()||s.href!==loc.href||generation()||!target.isConnected)return false;
   s.pending=pending;s.ownAction=true;
   try{target.click();return true;}finally{s.ownAction=false;}
 };
 if(op==='begin'||op==='inspect'||op==='menu'||op==='settings'||op==='read'||op==='close'||op==='finalize'){
   const answer=quota342ReadPage(doc,loc,op==='begin'||op==='inspect'?'read':op,s);
   return s.navigationPrevented?result('navigation-prevented'):answer;
 }
 return result('lease-lost');
}

return typeof module==='object'&&module.exports?module.exports={quota342ParseUsage,quota342ReadPage,quota342SettingsHref,quota345Layout,quota345PublicAssets,quota346LeaseEvent,quota346BoundStep,quota346PopupOnly,quota346NavigationEvent}:(/*quota346-op*/'none'!=='none'?quota346BoundStep(document,location,/*quota346-step*/'none',/*quota346-id*/'none'):/*quota345-diag*/'none'==='layout'?quota345Layout(document,location):/*quota345-assets*/'none'==='assets'?quota345PublicAssets(document,location):quota342ReadPage(document,location,/*quota342-phase*/'read'));

})();
