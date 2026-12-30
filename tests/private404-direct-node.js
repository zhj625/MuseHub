'use strict';
// Exact isolated synthetic VM for new provider side route; no actual website/profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bridge=fs.readFileSync(path.join(__dirname,'../src/bridge.js'),'utf8');
const lease='c'.repeat(32),token='d'.repeat(32),code='ABCDEF120001',secret='SYNTHETIC_PRIVATE_NEVER_RETURN';
const prompt='Synthetic user '+secret+'; first line RT'+code+', last END'+code+'.';
const result='Synthetic isolated response';
const sid='hatch-chat-switcher-trigger',cid='hatch-chat-compose',boundKey='__roundtableSelectedInput';
function fixture(){
 let nodes=[],clicks=[],events=new Map(),serial=0,now=1000,enter=0,observers=new Set(),timers=new Map(),timerSeq=0;
 const forbidden=()=>{throw Error(secret+' forbidden operation')};
 const match=(n,s)=>{
   if(!n)return false;s=s.trim();
   if(s.includes(' > ')){const [p,c]=s.split(' > ');return match(n.parentElement,p)&&(c==='*'||match(n,c))}
   const tag=/^[A-Za-z][A-Za-z0-9-]*/.exec(s)?.[0];if(tag&&n.tagName!==tag.toUpperCase())return false;
   for(const m of s.matchAll(/\[([^\]=~*]+)(?:([~*]?=)(?:"([^"]*)"|([^\]\s]+))(\s+i)?)?\]/g)){
     const k=m[1],op=m[2],v=m[3]??m[4],a=n.attrs[k];if(op===undefined){if(a===undefined)return false;continue}
     let x=String(a??''),y=String(v);if(m[5]){x=x.toLowerCase();y=y.toLowerCase()}
     if(op==='='&&x!==y||op==='*='&&!x.includes(y)||op==='~='&&!x.split(/\s+/).includes(y))return false;
   }
   return s==='*'||!!tag||s.startsWith('[');
 };
 const mk=(tag,opt={})=>{
   const n={tagName:tag.toUpperCase(),attrs:{...opt.attrs},style:{visibility:'visible',display:'block',opacity:'1',...opt.style},parentElement:opt.parent||null,nodeType:1,isConnected:true,isContentEditable:false,disabled:false,readOnly:false,_value:opt.draft||'',x:10+(serial++%8)*110,y:30,w:90,h:26,
     getAttribute(k){if(k==='id'||k==='src'||k==='aria-valuenow')throw Error(secret+' unexpected attribute');return this.attrs[k]??null},
     hasAttribute(k){return Object.hasOwn(this.attrs,k)},
     matches(s){return s.split(',').some(z=>match(this,z))},
     closest(s){for(let p=this;p;p=p.parentElement)if(p.matches(s))return p;return null},
     contains(x){for(let p=x;p;p=p.parentElement)if(p===this)return true;return false},
     getBoundingClientRect(){return{width:this.w,height:this.h,top:this.y,bottom:this.y+this.h,left:this.x,right:this.x+this.w}},
     querySelectorAll(s){return nodes.filter(x=>x!==this&&x.isConnected&&this.contains(x)&&x.matches(s))},querySelector(s){return this.querySelectorAll(s)[0]||null},
     click(){clicks.push(this);if(!opt.allowClick)throw Error(secret+' unintended click');opt.onClick?.(this)},
     focus(){doc.activeElement=this},scrollIntoView(){},
     dispatchEvent(e){if(e.type==='keydown')enter++;return true},
   };
   Object.assign(n,opt);delete n.parent;n.attrs={...opt.attrs};n.style={visibility:'visible',display:'block',opacity:'1',...opt.style};
   Object.defineProperty(n,'value',{get(){return this._value},set(v){this._value=v}});
   Object.defineProperty(n,'innerText',{get(){if(opt.text!==undefined)return opt.text;if(n.tagName==='TEXTAREA')return n._value;throw Error(secret+' unscoped text')}});
   Object.defineProperty(n,'textContent',{get(){if(opt.text===undefined)throw Error(secret+' unscoped text');return opt.text}});
   Object.defineProperty(n,'childNodes',{get(){if(opt.forbidText)throw Error(secret+' history text');return opt.text!==undefined?[{nodeType:3,data:opt.text}]:[]}});
   nodes.push(n);return n;
 };
 const html=mk('html'),body=mk('body',{parent:html}),main=mk('main',{parent:body}),nav=mk('nav',{parent:body}),aside=mk('aside',{parent:body});
 const doc={body,documentElement:html,readyState:'complete',visibilityState:'visible',activeElement:null,
   querySelectorAll(s){return nodes.filter(n=>n.isConnected&&n.matches(s))},querySelector(s){return this.querySelectorAll(s)[0]||null},
   elementFromPoint(x,y){return [...nodes].reverse().find(n=>n.isConnected&&!n.occluded&&(['BUTTON','A'].includes(n.tagName)||n.attrs.role==='button'||n.attrs.role==='menuitem')&&x>=n.x&&x<=n.x+n.w&&y>=n.y&&y<=n.y+n.h)||null},
   addEventListener(k,fn,capture){assert(capture);events.set(k,fn)},removeEventListener(k,fn,capture){if(events.get(k)===fn)events.delete(k)},execCommand:forbidden
 };
 class Textarea {set value(v){this._value=v}}
 class Evt {constructor(type,opt){this.type=type;Object.assign(this,opt)}}
 class Obs {constructor(cb){this.cb=cb}observe(){observers.add(this)}disconnect(){observers.delete(this)}}
 const notify=()=>[...observers].forEach(o=>o.cb([]));
 const setTimeout=(fn,ms)=>{const id=++timerSeq;timers.set(id,{fn,when:now+ms});return id};const clearTimeout=id=>timers.delete(id);
 const advance=ms=>{now+=ms;for(const [id,t] of [...timers])if(t.when<=now){timers.delete(id);t.fn()}};
 const win={},location={origin:'https://muse.ai',pathname:'/',href:'https://muse.ai/',search:'',hash:''},ctx=vm.createContext({window:win,document:doc,location,URL,HTMLTextAreaElement:Textarea,InputEvent:Evt,KeyboardEvent:Evt,innerWidth:1200,innerHeight:900,getComputedStyle:n=>n.style,Date:{now:()=>now},MutationObserver:Obs,setTimeout,clearTimeout,fetch:forbidden,XMLHttpRequest:forbidden});
 vm.runInContext(bridge,ctx);
 const go=p=>{location.pathname=p;location.href=location.origin+p;location.search='';location.hash='';};
 const editor=(draft='')=>mk('textarea',{parent:main,attrs:{'aria-label':'Message Muse'},draft,x:400,y:600,w:400,h:80});
 const compose=(fn,opt={})=>mk('button',{parent:aside,text:'New side chat',x:200,y:80,allowClick:true,onClick:fn,...opt,attrs:{'data-testid':cid,'aria-label':'New side chat',...opt.attrs}});
 const switcher=(fn,opt={})=>mk('button',{parent:body,text:'',x:15,y:10,allowClick:true,onClick:fn,...opt,attrs:{'data-testid':sid,...opt.attrs}});
 const user=(text=prompt,id='USER_ROW_SYNTHETIC',opt={})=>mk('article',{parent:main,text,x:400,y:100,...opt,attrs:{'data-message-id':id,'data-message-author-role':'user',...opt.attrs}});
 const assistant=(text='RT'+code+'\n'+result+'\nEND'+code,id='ASSISTANT_ROW_SYNTHETIC')=>mk('article',{parent:main,text,x:400,y:200,attrs:{'data-message-id':id,'data-message-author-role':'assistant'}});
 const send=fn=>mk('button',{parent:main,text:'Send',attrs:{'aria-label':'Send'},x:780,y:620,allowClick:true,onClick:fn});
 const run=(action,args={})=>JSON.parse(JSON.stringify(ctx.musePage(action,args)));
 const side=(name,args={})=>run('private403Side'+name,{lease,...args});
 const bindNew=()=>{go('/thread/new');const e=editor();assert.equal(side('NewDocument').status,'ready');assert.equal(side('Bind',{token}).status,'bound');return e};
 const io=(action,args={})=>run(action,{token,code,prompt,...args});
 const proof=phase=>side('Proof',{token,phase,code,prompt});
 const allocate=phase=>side('Allocation',{token,code,phase});
 const direct=(name,args={})=>run('private404Direct'+name,{lease,...args});
 const ack=(args={})=>side('Ack',{token,code,...args});
 return {mk,body,main,nav,aside,doc,win,ctx,location,clicks,events,editor,compose,switcher,user,assistant,send,run,side,bindNew,io,proof,allocate,ack,direct,go,advance,notify,observerCount:()=>observers.size,enter:()=>enter};
}
let checks=0;function test(name,fn){fn();checks++;console.log('PASS '+name)}
const directKey='__musehubPrivate404DirectLease';
function blank(){const f=fixture();f.go('/thread/new');const e=f.editor();return {f,e}}
function stable(f){assert.equal(f.direct('Check').status,'waiting');f.advance(18000);assert.equal(f.direct('Check').status,'waiting');f.advance(250);const r=f.direct('Check');assert.equal(r.status,'ready');assert.equal(r.directLoad,true);assert.equal(r.hasServerIdentity,false);assert.equal(r.sideNew,true);return r}
function noActions(f){assert.equal(f.clicks.length,0);assert.equal(f.enter(),0)}
test('read-only exact direct preflight then actual same editor two positive samples after 18s, native bind only',()=>{
 const {f,e}=blank();assert.deepEqual(f.direct('Preflight'),{status:'ready',reason:'direct-ready'});assert.equal(f.win[directKey],undefined);assert.equal(f.win[boundKey],undefined);assert.equal(f.events.size,0);
 assert.equal(f.direct('Check').reason,'document-loading');assert.equal(f.win[boundKey],undefined);assert.equal(f.events.size,7);f.advance(17999);assert.equal(f.direct('Check').status,'waiting');
 f.advance(1);assert.equal(f.direct('Check').status,'waiting');assert.equal(f.direct('Bind',{token}).status,'changed');f.advance(249);assert.equal(f.direct('Check').status,'waiting');f.advance(1);
 const r=f.direct('Check');assert.deepEqual(r,{status:'ready',reason:'direct-ready',hasServerIdentity:false,sideNew:true,directLoad:true});assert.equal(f.win[boundKey],undefined);
 const b=f.direct('Bind',{token});assert.deepEqual(b,{status:'bound',hasServerIdentity:false,sideNew:true,directLoad:true});
 assert.equal(f.win[boundKey].target,e);assert.equal(f.win[boundKey].side403,true);assert.equal(f.win[boundKey].sideNew,true);assert.equal(f.win[boundKey].direct404,true);assert.equal(f.win[boundKey].sideAttempt,null);assert.equal(f.win[directKey],undefined);assert.equal(f.events.size,0);assert.deepEqual(f.side('Peer',{token}),{ok:true});assert.deepEqual(f.side('Proof',{token,phase:'check'}),{ok:true,sideNew:true});noActions(f);
});
test('root redirect, main, old side id, malformed route, query/hash and trailing slash never adopt',()=>{
 const routes=['/','/chat','/thread/11111111-2222-3333-4444-555555555555','/thread/settings','/thread/new/','/unknown'];
 for(const route of routes){const f=fixture();f.go(route);f.editor();assert.deepEqual(f.direct('Preflight'),{status:'blocked',reason:'view-changed'});assert.equal(f.direct('Check').status,'blocked');assert.equal(f.direct('Bind',{token}).status,'changed');assert.equal(f.win[boundKey],undefined);noActions(f);}
 for(const k of ['search','hash']){const {f}=blank();f.location[k]=k==='search'?'?x=1':'#something';assert.equal(f.direct('Check').status,'blocked');assert.equal(f.win[directKey],undefined);noActions(f)}
});
test('late history during hydration terminal fails even when removed, no bind',()=>{
 const {f}=blank();assert.equal(f.direct('Check').status,'waiting');f.advance(18000);assert.equal(f.direct('Check').status,'waiting');const row=f.user(secret,'OLD_ROW');assert.deepEqual(f.direct('Check'),{status:'blocked',reason:'history-present'});row.isConnected=false;f.advance(500);assert.equal(f.direct('Check').reason,'history-present');assert.equal(f.direct('Bind',{token}).status,'blocked');assert.equal(f.win[boundKey],undefined);noActions(f);
});
test('late route redirect cannot return to same lease even when blank again',()=>{
 const {f}=blank();assert.equal(f.direct('Check').status,'waiting');f.go('/');assert.equal(f.direct('Check').reason,'view-changed');f.go('/thread/new');f.advance(19000);assert.equal(f.direct('Check').status,'blocked');assert.equal(f.direct('Bind',{token}).status,'blocked');noActions(f);
});
test('draft, attachment, login, verification and modal hard stop without binding or send',()=>{
 const a=blank();a.e.value=secret;assert.equal(a.f.direct('Preflight').reason,'draft-or-attachment');assert.equal(a.f.direct('Check').reason,'draft-or-attachment');a.e.value='';assert.equal(a.f.direct('Check').status,'blocked');
 const b=blank();b.f.mk('input',{parent:b.f.main,attrs:{type:'file'},files:[{name:secret}]});assert.equal(b.f.direct('Check').reason,'draft-or-attachment');
 const c=blank();c.f.mk('input',{parent:c.f.main,attrs:{type:'password'}});assert.equal(c.f.direct('Check').reason,'login-visible');
 const d=blank();d.f.mk('input',{parent:d.f.main,attrs:{autocomplete:'one-time-code'}});assert.equal(d.f.direct('Check').reason,'verification-visible');
 const e=blank();e.f.mk('dialog',{parent:e.f.main,attrs:{role:'dialog'}});assert.equal(e.f.direct('Check').reason,'modal-visible');
 for(const x of [a,b,c,d,e]){assert.notEqual(x.f.direct('Bind',{token}).status,'bound');assert.equal(x.f.win[boundKey],undefined);noActions(x.f)}
});
test('transient active generation and tiny editor ancestor busy reset stable proof',()=>{
 const {f}=blank();const stop=f.mk('button',{parent:f.main,attrs:{'aria-label':'Stop generating'},text:'Stop generating',x:400,y:700,w:16,h:16});assert.equal(f.direct('Check').reason,'page-busy');f.advance(18000);assert.equal(f.direct('Check').reason,'page-busy');stop.isConnected=false;
 assert.equal(f.direct('Check').reason,'document-loading');f.main.attrs['aria-busy']='true';f.main.w=5;f.main.h=5;assert.equal(f.direct('Check').reason,'page-busy');delete f.main.attrs['aria-busy'];assert.equal(f.direct('Check').reason,'document-loading');f.advance(250);assert.equal(f.direct('Check').status,'ready');noActions(f);
});
test('ambiguous, read-only or disabled editor cannot prove until resolved and resampled',()=>{
 const {f,e}=blank();const other=f.editor();assert.equal(f.direct('Check').reason,'editor-missing');f.advance(18000);assert.equal(f.direct('Check').reason,'editor-missing');other.isConnected=false;e.disabled=true;assert.equal(f.direct('Check').reason,'editor-missing');e.disabled=false;e.readOnly=true;assert.equal(f.direct('Check').reason,'editor-missing');e.readOnly=false;
 assert.equal(f.direct('Check').status,'waiting');f.advance(250);assert.equal(f.direct('Check').status,'ready');noActions(f);
});
test('editor replacement resets consecutive samples, late replacement before bind fails',()=>{
 const {f,e}=blank();assert.equal(f.direct('Check').status,'waiting');f.advance(18000);assert.equal(f.direct('Check').status,'waiting');e.isConnected=false;const second=f.editor();f.advance(250);assert.equal(f.direct('Check').status,'waiting');f.advance(250);assert.equal(f.direct('Check').status,'ready');second.isConnected=false;f.editor();assert.equal(f.direct('Bind',{token}).status,'changed');assert.equal(f.win[boundKey],undefined);noActions(f);
});
test('late busy or history at native commit recheck never bind',()=>{
 const a=blank();stable(a.f);a.f.main.attrs['aria-busy']='true';a.f.main.w=5;a.f.main.h=5;assert.equal(a.f.direct('Bind',{token}).status,'changed');assert.equal(a.f.win[boundKey],undefined);
 const b=blank();stable(b.f);b.f.user(secret,'LATE_OLD');assert.equal(b.f.direct('Bind',{token}).status,'changed');assert.equal(b.f.win[boundKey],undefined);noActions(a.f);noActions(b.f);
});
test('trusted input, different nonce, existing binding/legacy lease and repeated bind fail',()=>{
 const a=blank();assert.equal(a.f.direct('Check').status,'waiting');assert.equal(a.f.direct('Check',{lease:'e'.repeat(32)}).status,'busy');a.f.events.get('pointerdown')({isTrusted:true});assert.equal(a.f.direct('Check').status,'cancelled');assert.notEqual(a.f.direct('Bind',{token}).status,'bound');
 const b=blank();b.f.win[boundKey]={token:'e'.repeat(32),href:'https://muse.ai/'};assert.equal(b.f.direct('Check').status,'busy');assert.equal(b.f.win[boundKey].href,'https://muse.ai/');
 const c=blank();c.f.win.__musehubPrivateSession3415={nonce:'e'.repeat(32)};assert.equal(c.f.direct('Check').status,'busy');
 const d=blank();stable(d.f);assert.equal(d.f.direct('Bind',{token}).status,'bound');assert.equal(d.f.direct('Bind',{token}).status,'busy');assert.equal(d.f.direct('Check').status,'busy');noActions(a.f);noActions(b.f);noActions(c.f);noActions(d.f);
});
test('lease timeout and exact release cleanup without modifying binding',()=>{
 const {f}=blank();assert.equal(f.direct('Check').status,'waiting');f.advance(45001);assert.equal(f.direct('Check').status,'blocked');assert.notEqual(f.direct('Bind',{token}).status,'bound');assert.equal(f.direct('Release',{lease:'e'.repeat(32)}).status,'released');assert(f.win[directKey]);assert.equal(f.direct('Release').status,'released');assert.equal(f.win[directKey],undefined);assert.equal(f.events.size,0);assert.equal(f.win[boundKey],undefined);noActions(f);
});
test('generic welcome markup not authoritative, but role log row is; invalid nonce no acquisition',()=>{
 const a=blank();a.f.mk('p',{parent:a.f.main,text:'Welcome'});assert.equal(a.f.direct('Preflight').status,'ready');assert.equal(a.f.direct('Check',{lease:'invalid'}).status,'invalid');assert.equal(a.f.win[directKey],undefined);
 const b=blank();const log=b.f.mk('div',{parent:b.f.main,attrs:{role:'log'}});b.f.mk('p',{parent:log,text:secret});assert.equal(b.f.direct('Check').reason,'history-present');noActions(a.f);noActions(b.f);
});
console.log('PASS '+checks+' direct-route lease fixtures; synthetic only, no click/send/actual route or user data.');
