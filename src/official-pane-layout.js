// Presentation only. Match the measured official right pane by its unique
// geometry and direct flex/position chain, never by DOM indexes or chat data.
// No account, text, editor contents, location, requests, bridge or exported DOM.
(()=>{
 'use strict';
 const key='__museHubWidePane413';
 if(Object.prototype.hasOwnProperty.call(window,key)||window.top!==window)return;
 Object.defineProperty(window,key,{value:true});
 const mark='data-musehub-pane-413',styleId='musehub-pane-layout-413';
 let active=null,pending=0,failed=null,observer=null,lastScan=0;
 const rect=e=>e.getBoundingClientRect(),css=e=>getComputedStyle(e),near=(a,b,t=4)=>Math.abs(a-b)<=t;
 const div=e=>e&&e.tagName==='DIV'&&css(e).display==='flex';
 const pos=(e,p)=>div(e)&&css(e).position===p;
 const visible=r=>r.width>0&&r.height>0;
 const dimensions=()=>({w:innerWidth,h:innerHeight});
 const right=(r,v,width)=>visible(r)&&near(r.right,v.w,8)&&r.height>=v.h*.88&&near(r.width,width,12);
 const fit=(r,o)=>near(r.left,o.left,4)&&near(r.right,o.right,4)&&near(r.top,o.top,4)&&near(r.bottom,o.bottom,4);
 const unique=(e,pred)=>{const found=Array.from(e.children).filter(pred);return found.length===1?found[0]:null};
 function chain(o,v,width){
  if(!pos(o,'relative'))return null;
  const r=rect(o);if(!right(r,v,width))return null;
  const a=unique(o,e=>pos(e,'absolute')&&fit(rect(e),r));if(!a)return null;
  const b=unique(a,e=>pos(e,'relative')&&fit(rect(e),r));if(!b)return null;
  const c=unique(b,e=>pos(e,'relative')&&fit(rect(e),r)&&near(parseFloat(css(e).minWidth),312,8));if(!c)return null;
  return [o,a,b,c]
 }
 function adjacent(o,v){
  const parent=o.parentElement;
  if(!parent||css(parent).display!=='flex'||css(parent).flexDirection!=='row')return null;
  const r=rect(o),p=rect(parent);
  if(!visible(p)||p.height<v.h*.7||p.right<r.right-4)return null;
  const left=Array.from(parent.children).filter(e=>{
   if(e===o||['absolute','fixed'].includes(css(e).position))return false;
   const q=rect(e),gap=r.left-q.right;
   return q.width>=720&&q.height>=v.h*.60&&gap>=-3&&gap<=40
  });
  return left.length===1?{parent,center:left[0]}:null
 }
 function editorsFit(center,pane){
  const q=rect(center),r=rect(pane);
  // Geometry only. Never read input values, labels, messages or inner text.
  for(const e of center.querySelectorAll('textarea,[contenteditable="true"],[role="textbox"]')){
   const x=rect(e);if(x.width<120||x.height<12)continue;
   if(x.left<q.left-3||x.right>q.right+3||x.right>r.left+3)return false
  }
  return true
 }
 function scan(v,widths){
  const candidates=new Set(),seen=new Set();
  for(const y of [.10,.32,.56,.79,.93])for(const dx of [3,85,180,280]){
   const stack=document.elementsFromPoint(v.w-dx,Math.max(1,Math.min(v.h-1,v.h*y))).slice(0,16);
   for(let e of stack)for(let i=0;e&&i<24;e=e.parentElement,i++){
    if(seen.has(e))continue;seen.add(e);
    if(widths.some(width=>chain(e,v,width)))candidates.add(e)
   }
  }
  return candidates
 }
 function find(v){
  if(v.w<1280||v.h<400||!document.body||Array.from(document.querySelectorAll('input[type=password]')).some(e=>visible(rect(e))&&css(e).visibility!=='hidden'))return null;
  const candidates=scan(v,[360]);if(candidates.size!==1)return null;
  const outer=[...candidates][0],nodes=chain(outer,v,360),flow=adjacent(outer,v);
  if(!nodes||!flow)return null;
  const r=rect(outer),center=rect(flow.center);
  const target=Math.min(480,Math.floor(r.width+center.width-720));
  if(target<410||!editorsFit(flow.center,outer))return null;
  return {nodes,outer,parent:flow.parent,center:flow.center,target,initialWidth:r.width,initialCenter:center.width,viewport:v,style:null,owned:[],applying:true}
 }
 function own(s,e,value){if(e.hasAttribute(mark))return false;e.setAttribute(mark,value);s.owned.push([e,value]);return true}
 function restore(block=false){
  if(!active)return;
  const s=active;active=null;
  if(observer){observer.disconnect();observer=null}
  if(block)failed={outer:s.outer,w:s.viewport.w,h:s.viewport.h};
  for(const [e,value] of s.owned){if(e.getAttribute(mark)===value)e.removeAttribute(mark)}
  if(s.style&&s.style.isConnected)s.style.remove()
 }
 function matchesApplied(s,checkInside=true){
  const v=dimensions(),r=rect(s.outer),c=rect(s.center);
  if(v.w<1280||v.h<400||v.w!==s.viewport.w||!s.parent.isConnected||!s.center.isConnected||s.outer.parentElement!==s.parent||s.center.parentElement!==s.parent)return false;
  if(css(s.parent).display!=='flex'||css(s.parent).flexDirection!=='row'||!right(r,v,s.target)||!near(r.width,s.target,4)||c.width<720||c.right>r.left+3||r.left-c.right>40)return false;
  if(!near(s.initialCenter-c.width,r.width-s.initialWidth,8)||!editorsFit(s.center,s.outer))return false;
  for(let i=0;i<s.nodes.length;i++){
   const e=s.nodes[i];if(!e.isConnected||!pos(e,i===1?'absolute':'relative')||(i&&e.parentElement!==s.nodes[i-1]))return false;
   if(checkInside&&!fit(rect(e),r))return false
  }
  if(!near(parseFloat(css(s.nodes[3]).minWidth),312,8))return false;
  const flow=adjacent(s.outer,v);if(!flow||flow.center!==s.center||flow.parent!==s.parent)return false;
  if(checkInside){const current=chain(s.outer,v,s.target),all=scan(v,[360,s.target]);if(!current||current.some((e,i)=>e!==s.nodes[i])||all.size!==1||!all.has(s.outer))return false}
  return true
 }
 function nextPaint(){return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}
 async function apply(s){
  if(document.getElementById(styleId)||document.querySelector('['+mark+']'))return;
  active=s;
  const style=document.createElement('style');style.id=styleId;
  // Only app-owned marker selectors. Do not mutate any website inline style,
  // classes or content. Removing our marker/style restores the site's CSS.
  style.textContent='['+mark+'="outer"]{width:'+s.target+'px!important;flex-basis:'+s.target+'px!important}['+mark+'="fill"]{width:100%!important}';
  s.style=style;document.head.appendChild(style);
  if(!own(s,s.outer,'outer')){restore(true);return}
  await nextPaint();
  if(active!==s)return;
  if(!matchesApplied(s,false)){restore(true);return}
  // Most nested panels use 100% naturally. Only mark descendants still wider
  // or narrower than the new parent's measured presentation width.
  for(let i=1;i<s.nodes.length;i++){
   if(active!==s)return;
   const parent=rect(s.nodes[i-1]),child=rect(s.nodes[i]);
   if(!fit(child,parent)){
    // Only the measured original width may be replaced. Any unrelated
    // geometry change is rejected instead of guessing how the site lays out.
    if(!near(child.width,s.initialWidth,12)||(!near(child.left,parent.left,4)&&!near(child.right,parent.right,4))||!near(child.top,parent.top,4)||!near(child.height,parent.height,4)||!own(s,s.nodes[i],'fill')){restore(true);return}
    await nextPaint()
   }
  }
  if(active!==s)return;
  if(!matchesApplied(s)){restore(true);return}
  s.applying=false;
  observer=new MutationObserver(()=>{
   // Let the provider's class/inline/hidden changes take precedence.
   if(active!==s)return;
   const r=rect(s.outer),v=dimensions(),closed=!visible(r)||r.width<100||r.left>=v.w-8;
   restore(!closed);if(closed)failed=null;schedule()
  });
  for(const e of [...s.nodes,s.parent,s.center])observer.observe(e,{attributes:true,attributeFilter:['class','style','hidden','aria-hidden']})
 }
 async function refresh(){
  pending=0;lastScan=performance.now();
  if(active){
   if(active.applying)return;
   if(matchesApplied(active))return;
   restore(true)
  }
  const v=dimensions(),s=find(v);
  if(!s){if(failed&&(!failed.outer.isConnected||!right(rect(failed.outer),v,360)))failed=null;return}
  if(failed&&failed.outer===s.outer&&failed.w===v.w&&failed.h===v.h)return;
  try{await apply(s)}catch{restore(true)}
 }
 function schedule(delay=120){
  if(pending)return;
  pending=setTimeout(()=>{refresh().catch(()=>restore(true))},Math.max(delay,500-(performance.now()-lastScan)))
 }
 // Structural changes, ordinary clicks and resize are the only refresh
 // triggers; no polling, network, message bridge or page action.
 const tree=new MutationObserver(records=>{
  if(active&&active.applying)return;
  // Ignore our own stylesheet insertion/removal.
  if(!records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType!==1||n.id!==styleId)))return;
  schedule(200)
 });
 if(document.body)tree.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('resize',()=>{restore();failed=null;schedule(120)},{passive:true});
 window.addEventListener('pointerup',()=>schedule(150),{capture:true,passive:true});
 window.addEventListener('pagehide',()=>{restore();tree.disconnect();clearTimeout(pending)});
 schedule(100);setTimeout(()=>schedule(100),1500)
})()