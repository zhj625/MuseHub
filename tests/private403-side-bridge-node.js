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
 const ack=(args={})=>side('Ack',{token,code,...args});
 return {mk,body,main,nav,aside,doc,win,ctx,location,clicks,events,editor,compose,switcher,user,assistant,send,run,side,bindNew,io,proof,allocate,ack,go,advance,notify,observerCount:()=>observers.size,enter:()=>enter};
}
let checks=0;function test(name,fn){fn();checks++;console.log('PASS '+name)}
test('exact direct compose user action produces distinct blank /thread/new binding, never sends',()=>{
 const f=fixture(),old=f.editor();let next;f.compose(()=>{old.isConnected=false;f.go('/thread/new');next=f.editor()});
 assert.deepEqual(f.side('Preflight'),{status:'ready',reason:'direct-ready'});assert.equal(f.clicks.length,0);
 assert.equal(f.side('Begin').status,'clicked');assert.equal(f.side('Check').status,'ready');
 assert.deepEqual(f.side('Bind',{token}),{status:'bound',hasServerIdentity:false,sideNew:true});
 assert.equal(f.win[boundKey].target,next);assert.equal(f.win[boundKey].sideNew,true);assert.equal(f.clicks.length,1);assert.equal(f.enter(),0);
});
test('exact unknown-state top-left switcher then exact compose one click each',()=>{
 const f=fixture(),old=f.editor();f.switcher(()=>f.compose(()=>{old.isConnected=false;f.go('/thread/new');f.editor()}));
 assert.deepEqual(f.side('Preflight'),{status:'ready',reason:'menu-ready'});assert.equal(f.side('Begin').status,'menu');assert.equal(f.side('MenuPreflight').status,'ready');assert.equal(f.side('Choose').status,'clicked');assert.notEqual(f.side('Choose').status,'clicked');assert.equal(f.side('Check').status,'ready');
 assert.equal(f.clicks.length,2);assert.equal(f.enter(),0);
});
test('current main history is not touched while explicit new side route is selected',()=>{
 const f=fixture(),old=f.editor(),history=f.user(secret,'OLD_ROW');f.compose(()=>{old.isConnected=false;history.isConnected=false;f.go('/thread/new');f.editor()});assert.equal(f.side('Begin').status,'clicked');assert.equal(f.side('Check').status,'ready');assert.equal(f.clicks.length,1);
});
test('marker spoof, duplicate, private scope, wrong href and changed input cannot click',()=>{
 const a=fixture();a.editor();a.mk('button',{parent:a.nav,attrs:{'aria-label':'New chat','data-testid':'new-chat'},text:'New chat'});assert.notEqual(a.side('Begin').status,'clicked');assert.equal(a.clicks.length,0);
 const b=fixture();b.editor();b.compose(()=>{});b.compose(()=>{}, {x:300});assert.equal(b.side('Begin').status,'ambiguous');assert.equal(b.clicks.length,0);
 const c=fixture();c.editor();const p=c.mk('div',{parent:c.body,attrs:{'data-testid':'account-menu'}});c.switcher(()=>{}, {parent:p});assert.notEqual(c.side('Begin').status,'menu');assert.equal(c.clicks.length,0);
 const d=fixture();d.editor();d.mk('a',{parent:d.aside,text:'New side chat',attrs:{'data-testid':cid,'aria-label':'New side chat',href:'/thread/OTHER'},x:220,y:80,allowClick:true});assert.equal(d.side('Begin').status,'blocked');assert.equal(d.clicks.length,0);
 const e=fixture();e.editor(secret);e.compose(()=>{});assert.equal(e.side('Begin').reason,'draft-or-attachment');assert.equal(e.clicks.length,0);
});
test('active generation, blocked route, login, modal and file before create fail closed',()=>{
 const a=fixture();a.editor();a.compose(()=>{});a.mk('button',{parent:a.main,attrs:{'aria-label':'Stop generating'},text:'Stop generating',x:400,y:600,w:16,h:16});assert.equal(a.side('Begin').reason,'page-busy');
 const b=fixture();b.editor();b.compose(()=>{});b.go('/thread/OLD');assert.equal(b.side('Begin').reason,'view-changed');
 const c=fixture();c.editor();c.compose(()=>{});c.mk('input',{parent:c.main,attrs:{type:'password'}});assert.equal(c.side('Begin').reason,'login-visible');
 const d=fixture();d.editor();d.compose(()=>{});d.mk('dialog',{parent:d.main,attrs:{role:'dialog'}});assert.equal(d.side('Begin').reason,'modal-visible');
 const e=fixture();e.editor();e.compose(()=>{});e.mk('input',{parent:e.main,attrs:{type:'file'},files:[{name:secret}]});assert.equal(e.side('Begin').reason,'draft-or-attachment');
 for(const f of [a,b,c,d,e])assert.equal(f.clicks.length,0);
});
test('new-side blank proof rejects reused editor, wrong route, prior authoritative row or attachment',()=>{
 const a=fixture();a.editor();a.compose(()=>a.go('/thread/new'));assert.equal(a.side('Begin').status,'clicked');assert.equal(a.side('Check').status,'changed');
 const b=fixture();const old=b.editor();b.compose(()=>{old.isConnected=false;b.go('/thread/OLD');b.editor()});assert.equal(b.side('Begin').status,'clicked');assert.equal(b.side('Check').status,'changed');
 const c=fixture();c.go('/thread/new');c.editor();c.user();assert.equal(c.side('NewDocument').status,'blocked');
 const d=fixture();d.go('/thread/new');d.editor();d.mk('input',{parent:d.main,attrs:{type:'file'},files:[{name:secret}]});assert.equal(d.side('NewDocument').status,'blocked');
});
test('lease input/changed route/cancellation never second click',()=>{
 const f=fixture();f.editor();f.switcher(()=>f.compose(()=>{}));assert.equal(f.side('Begin').status,'menu');f.events.get('pointerdown')({isTrusted:true});assert.equal(f.side('Choose').status,'cancelled');assert.equal(f.clicks.length,1);assert.equal(f.side('Release').status,'released');
 const g=fixture();g.editor();g.switcher(()=>g.compose(()=>{}));assert.equal(g.side('Begin').status,'menu');g.go('/thread/OLD');assert.equal(g.side('Choose').status,'blocked');assert.equal(g.clicks.length,1);
});
function first(){
 const f=fixture(),e=f.bindNew();assert.deepEqual(f.side('Peer',{token}),{ok:true});assert.deepEqual(f.proof('check'),{ok:true,sideNew:true});assert.deepEqual(f.proof('fill'),{ok:true,sideNew:true});
 assert.equal(f.io('fill').filled,true);assert.equal(e.value,prompt);assert.deepEqual(f.proof('send'),{ok:true,sideNew:true});
 return {f,e};
}
const allocated='/thread/11111111-2222-3333-4444-555555555555';
const otherSide='/thread/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
test('first intentional send exactly once: witnessed pre-route row, ACK, adopt before reply, later exact response',()=>{
 const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify();f.go(allocated);f.notify()});
 assert.equal(f.io('send').attempted,true);assert.equal(f.clicks.length,1);assert.equal(f.io('send').error!==undefined,true);assert.equal(f.clicks.length,1);
 assert.deepEqual(f.ack(),{cleared:true});assert.deepEqual(f.io('ack'),{cleared:false});assert.deepEqual(f.io('read'),{waiting:true});
 const before=f.win[boundKey].href;assert.deepEqual(f.allocate('proof'),{status:'ready',hasServerIdentity:true});assert.equal(f.win[boundKey].href,before);assert.deepEqual(f.allocate('commit'),{status:'ready',hasServerIdentity:true});
 assert.equal(f.win[boundKey].href,'https://muse.ai'+allocated);assert.equal(f.win[boundKey].sideNew,false);assert.equal(f.win[boundKey].sideAttempt,null);assert.equal(f.observerCount(),0);assert.deepEqual(f.io('read'),{waiting:true});e.value='subsequent draft';assert.deepEqual(f.io('ack'),{cleared:true});assert.deepEqual(f.ack(),{cleared:true});assert.deepEqual(f.ack({code:'ABCDEF120002'}),{cleared:false});assert.equal(e.value,'subsequent draft');e.value='';
 f.advance(9000);f.assistant();assert.deepEqual(f.io('read'),{text:result});assert.deepEqual(f.allocate('commit'),{status:'blocked',hasServerIdentity:false});
 assert.deepEqual(f.side('Peer',{token}),{ok:false});assert.deepEqual(f.proof('check'),{ok:true,sideNew:false});
});
test('delayed assistant and late route: exact ACK on side-new at 8 seconds without premature allocation',()=>{
 const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify()});assert(f.io('send').attempted);
 f.advance(8200);assert.deepEqual(f.ack(),{cleared:true});assert.equal(f.allocate('proof').status,'waiting');assert.equal(f.observerCount(),1);
 assert.deepEqual(f.ack({token:'e'.repeat(32)}),{cleared:false});assert.deepEqual(f.ack({code:'ABCDEF120002'}),{cleared:false});
 f.go(allocated);f.notify();assert.deepEqual(f.ack(),{cleared:true});assert.equal(f.allocate('proof').status,'ready');assert.equal(f.allocate('commit').status,'ready');assert.equal(f.observerCount(),0);assert.deepEqual(f.io('read'),{waiting:true});f.advance(9000);f.assistant();assert.deepEqual(f.io('read'),{text:result});
});
test('post-only row identity, missed pre-route witness, canonical route and root redirect fail closed',()=>{
 const a=first();a.f.send(()=>{a.e.value='';a.f.go(allocated);a.f.user();a.f.assistant()});assert(a.f.io('send').attempted);assert.deepEqual(a.f.ack(),{cleared:false});assert.equal(a.f.allocate('proof').status,'blocked');assert.equal(a.f.observerCount(),0);assert.equal(a.f.clicks.length,1);
 const b=first();b.f.send(()=>{b.e.value='';b.f.user();b.f.notify();b.f.go('/thread/settings');b.f.notify()});assert(b.f.io('send').attempted);assert.equal(b.f.ack().cleared,false);assert.equal(b.f.allocate('proof').status,'blocked');
 const c=first();c.f.send(()=>{c.e.value='';c.f.user();c.f.notify();c.f.go('/');c.f.notify();c.f.assistant()});assert(c.f.io('send').attempted);assert.equal(c.f.ack().cleared,false);assert.equal(c.f.allocate('proof').status,'blocked');assert(c.f.io('read').error);
});
test('exact outgoing prompt + unique user message identity required before route',()=>{
 for(const bad of ['wrong','missing-id','duplicate-id','duplicate-row']){
  const {f,e}=first();f.send(()=>{e.value='';if(bad==='wrong')f.user('other');else if(bad==='missing-id')f.user(prompt,'');else if(bad==='duplicate-id'){f.user();f.assistant(undefined,'USER_ROW_SYNTHETIC')}else{f.user();f.user(prompt,'SECOND_ROW')}f.notify();f.go(allocated);f.notify()});
  assert(f.io('send').attempted);assert.equal(f.ack().cleared,false);assert.notEqual(f.allocate('proof').status,'ready');
 }
});
test('bounded temporary-to-final ID sequence only before route, post-route change fails',()=>{
 const a=first();let row;a.f.send(()=>{a.e.value='';row=a.f.user(prompt,'TEMP_ROW');a.f.notify();row.attrs['data-message-id']='FINAL_ROW';a.f.notify();a.f.go(allocated);a.f.notify()});assert(a.f.io('send').attempted);assert(a.f.ack().cleared);assert.equal(a.f.allocate('proof').status,'ready');assert.equal(a.f.allocate('commit').status,'ready');
 const b=first();let late;b.f.send(()=>{b.e.value='';late=b.f.user(prompt,'TEMP_ROW');b.f.notify();b.f.go(allocated);late.attrs['data-message-id']='FINAL_ROW';b.f.notify()});assert(b.f.io('send').attempted);assert.equal(b.f.ack().cleared,false);assert.equal(b.f.allocate('proof').status,'blocked');
 const c=first();c.f.send(()=>{c.e.value='';const q=c.f.user(prompt,'TEMP_ROW');c.f.notify();q.attrs['data-message-id']='SECOND_ROW';c.f.notify();q.attrs['data-message-id']='THIRD_ROW';c.f.notify();c.f.go(allocated);c.f.notify()});assert(c.f.io('send').attempted);assert.equal(c.f.allocate('proof').status,'blocked');
});
test('observer timeout/sample cap cleanup and no replay',()=>{
 const a=first();a.f.send(()=>{a.e.value='';a.f.user();a.f.notify()});assert(a.f.io('send').attempted);a.f.advance(15001);assert.equal(a.f.observerCount(),0);a.f.go(allocated);assert.equal(a.f.allocate('proof').status,'blocked');assert(a.f.io('send').error);assert.equal(a.f.clicks.length,1);
 const b=first();b.f.send(()=>{b.e.value='';b.f.user();for(let i=0;i<70;i++)b.f.notify()});assert(b.f.io('send').attempted);assert.equal(b.f.observerCount(),0);b.f.go(allocated);assert.equal(b.f.allocate('proof').status,'blocked');
});
test('duplicate/invalid assistant response cannot allocate, and proof cannot be skipped',()=>{
 const a=first();a.f.send(()=>{a.e.value='';a.f.user();a.f.notify();a.f.go(allocated);a.f.notify();a.f.assistant();a.f.assistant(undefined,'ASSISTANT_SECOND')});assert(a.f.io('send').attempted);assert.equal(a.f.allocate('proof').status,'blocked');
 const b=first();b.f.send(()=>{b.e.value='';b.f.user();b.f.notify();b.f.go(allocated);b.f.notify();b.f.assistant()});assert(b.f.io('send').attempted);assert.equal(b.f.allocate('commit').status,'blocked');assert.equal(b.f.win[boundKey].sideNew,true);
});
test('commit rechecks same authoritative user row/editor/route, no stale proof',()=>{
 const {f,e}=first();let row;f.send(()=>{e.value='';row=f.user();f.notify();f.go(allocated);f.notify();f.assistant()});assert(f.io('send').attempted);assert.equal(f.allocate('proof').status,'ready');row.isConnected=false;f.user(prompt,'REPLACEMENT');assert.equal(f.allocate('commit').status,'blocked');assert.equal(f.win[boundKey].sideNew,true);
});
test('unknown first attachment and changed draft do not dispatch; later behavior separate',()=>{
 const f=fixture();const e=f.bindNew();assert(f.io('file',{name:'synthetic.txt'}).error);assert.equal(f.clicks.length,0);
 assert.equal(f.io('fill').filled,true);e.value='wrong';const b=f.send(()=>{});assert(f.io('send').error);assert(!f.clicks.includes(b));assert.equal(f.win[boundKey].sideAttempt,null);
});
test('full document loses marker: no allocation, no automatic rebind, no replay',()=>{
 const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify();f.go(allocated);f.notify();f.assistant()});assert(f.io('send').attempted);delete f.win[boundKey];assert.deepEqual(f.allocate('proof'),{status:'blocked',hasServerIdentity:false});assert.equal(f.clicks.length,1);
});
test('actual switcher nonsemantic top-left unknown private title and arbitrary child text never read; exact new action only',()=>{
 const f=fixture(),old=f.editor();let created;
 const container=f.mk('div',{parent:f.body});
 const b=f.switcher(()=>{created=f.compose(()=>{old.isConnected=false;f.go('/thread/new');f.editor()})},{parent:container,attrs:{'aria-label':secret.repeat(4),title:'Arbitrary selected chat '+secret},forbidText:true});
 assert.equal(f.side('Preflight').reason,'menu-ready');assert.equal(f.clicks.length,0);
 assert.equal(f.side('Begin').status,'menu');assert.equal(f.side('MenuPreflight').reason,'direct-ready');assert.equal(f.side('Choose').status,'clicked');assert.equal(f.side('Check').status,'ready');assert.deepEqual(f.clicks,[b,created]);assert.equal(f.enter(),0);
});
test('explicit dangerous/close declaration, existing expanded state and missing post compose deny without extra click',()=>{
 for(const attrs of [{'aria-label':'Close sidebar'},{title:'Delete chat'},{'aria-expanded':'true'},{'data-state':'open'}]){
  const f=fixture();f.editor();f.switcher(()=>{},{attrs,forbidText:true});assert.notEqual(f.side('Begin').status,'menu');assert.equal(f.clicks.length,0);
 }
 const g=fixture();g.editor();g.switcher(()=>{}, {forbidText:true});assert.equal(g.side('Begin').status,'menu');assert.equal(g.side('MenuPreflight').reason,'new-control-missing');assert.equal(g.side('Choose').reason,'new-control-missing');assert.equal(g.clicks.length,1);
});
test('safe exact anchor with literal thread/new route is positive without title/text; never navigate guessed route',()=>{
 const f=fixture(),old=f.editor();const a=f.mk('a',{parent:f.aside,attrs:{'data-testid':cid,href:'/thread/new'},x:220,y:80,allowClick:true,forbidText:true,onClick:()=>{old.isConnected=false;f.go('/thread/new');f.editor()}});
 assert.equal(f.side('Preflight').reason,'direct-ready');assert.equal(f.side('Begin').status,'clicked');assert.equal(f.side('Check').status,'ready');assert.deepEqual(f.clicks,[a]);
});
test('exact switcher replaced after one menu action does not select compose',()=>{
 const f=fixture();f.editor();let b;b=f.switcher(()=>{b.isConnected=false;f.switcher(()=>{});f.compose(()=>{})});assert.equal(f.side('Begin').status,'menu');assert.equal(f.side('Choose').reason,'view-changed');assert.equal(f.clicks.length,1);
});
test('prior unrelated authoritative history on allocated route fails closed despite exact own two rows',()=>{const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify();f.go(allocated);f.notify();f.assistant();f.assistant('unrelated prior response','OLD_ASSISTANT')});assert(f.io('send').attempted);assert.equal(f.allocate('proof').status,'blocked');assert.equal(f.win[boundKey].sideNew,true);});
test('post exact compose after one switcher ignores unknown localized text, not direct unknown',()=>{
 const f=fixture(),old=f.editor();let c;f.switcher(()=>{c=f.compose(()=>{old.isConnected=false;f.go('/thread/new');f.editor()},{parent:f.main,x:500,y:250,attrs:{'aria-label':secret,title:'Unknown localized action'},forbidText:true})});
 assert.equal(f.side('Begin').status,'menu');assert.equal(f.side('MenuPreflight').status,'ready');assert.equal(f.side('Choose').status,'clicked');assert.equal(f.side('Check').status,'ready');assert.equal(f.clicks.length,2);assert.equal(f.clicks[1],c);
 const g=fixture();g.editor();g.compose(()=>{},{attrs:{'aria-label':secret,title:'Unknown localized action'},text:secret});assert.equal(g.side('Begin').reason,'new-control-missing');assert.equal(g.clicks.length,0);
 const h=fixture();h.editor();h.compose(()=>{},{parent:h.main,x:500,y:300});assert.equal(h.side('Begin').reason,'new-control-missing');assert.equal(h.clicks.length,0);
});
test('post exact compose conflicting danger/label/href/duplicate/history/hidden remains no second click',()=>{
 for(const attrs of [{title:'Delete chat'},{'aria-label':'Main chat'},{href:'/thread/NOT_NEW'}]){
   const f=fixture();f.editor();f.switcher(()=>f.compose(()=>{},{attrs,forbidText:true}));assert.equal(f.side('Begin').status,'menu');assert.equal(f.side('Choose').reason,'new-control-missing');assert.equal(f.clicks.length,1);
 }
 const a=fixture();a.editor();a.switcher(()=>{a.compose(()=>{});a.compose(()=>{},{x:320})});assert.equal(a.side('Begin').status,'menu');assert.equal(a.side('Choose').status,'ambiguous');assert.equal(a.clicks.length,1);
 const b=fixture();b.editor();const row=b.mk('li',{parent:b.main});b.switcher(()=>b.compose(()=>{},{parent:row,forbidText:true}));assert.equal(b.side('Begin').status,'menu');assert.equal(b.side('Choose').reason,'new-control-missing');assert.equal(b.clicks.length,1);
 const c=fixture();c.editor();c.switcher(()=>c.compose(()=>{},{w:0,forbidText:true}));assert.equal(c.side('Begin').status,'menu');assert.equal(c.side('Choose').reason,'new-control-missing');assert.equal(c.clicks.length,1);
});
test('tiny editor ancestor aria-busy prevents create, blank proof and first-send proof',()=>{
 const a=fixture();a.editor();a.main.attrs['aria-busy']='true';a.main.w=5;a.main.h=5;a.compose(()=>{});assert.equal(a.side('Begin').reason,'page-busy');assert.equal(a.clicks.length,0);
 const b=fixture();b.go('/thread/new');b.editor();b.main.attrs['aria-busy']='true';b.main.w=5;b.main.h=5;assert.equal(b.side('NewDocument').status,'blocked');
 const c=fixture();c.bindNew();c.main.attrs['aria-busy']='true';c.main.w=5;c.main.h=5;assert.equal(c.proof('check').ok,false);assert(c.io('check').error);assert.equal(c.clicks.length,0);
});
test('allocation waits for actual unique strict editor, ACK remains positive without stale fallback',()=>{
 for(const mode of ['disabled','readonly','hidden','missing','multiple','tiny-busy']){
  const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify();f.go(allocated);f.notify()});assert(f.io('send').attempted);assert.equal(f.ack().cleared,true);
  if(mode==='disabled')e.disabled=true;else if(mode==='readonly')e.readOnly=true;else if(mode==='hidden')e.style.visibility='hidden';else if(mode==='missing')e.isConnected=false;else if(mode==='multiple')f.editor();else{f.main.attrs['aria-busy']='true';f.main.w=5;f.main.h=5;}
  assert.equal(f.allocate('proof').status,'waiting',mode);assert.equal(f.win[boundKey].sideNew,true);assert.equal(f.clicks.length,1);
 }
 const {f,e}=first();f.send(()=>{e.value='';f.user();f.notify();f.go(allocated);f.notify()});assert(f.io('send').attempted);e.disabled=true;assert.equal(f.allocate('proof').status,'waiting');e.disabled=false;assert.equal(f.allocate('proof').status,'ready');f.editor();assert.equal(f.allocate('commit').status,'waiting');assert.equal(f.win[boundKey].sideNew,true);
});
test('direct and post compose conflicting explicit route hints denied; exact side-new hints allowed',()=>{
 for(const k of ['data-url','data-href','data-route','data-path']){
  for(const value of ['/thread/NOT_NEW','https://example.invalid/thread/new','/thread/new?bad=1','']){
   const a=fixture();a.editor();a.compose(()=>{},{attrs:{[k]:value}});assert.equal(a.side('Begin').reason,'new-control-missing');assert.equal(a.clicks.length,0);
   const b=fixture();b.editor();b.switcher(()=>b.compose(()=>{},{attrs:{[k]:value},forbidText:true}));assert.equal(b.side('Begin').status,'menu');assert.equal(b.side('Choose').reason,'new-control-missing');assert.equal(b.clicks.length,1);
  }
 }
 const a=fixture(),old=a.editor();a.compose(()=>{old.isConnected=false;a.go('/thread/new');a.editor()},{attrs:{'data-route':'/thread/new','data-href':'https://muse.ai/thread/new'}});assert.equal(a.side('Begin').status,'clicked');assert.equal(a.side('Check').status,'ready');
 const b=fixture(),old2=b.editor();b.switcher(()=>b.compose(()=>{old2.isConnected=false;b.go('/thread/new');b.editor()},{attrs:{'data-path':'/thread/new','aria-label':secret},forbidText:true}));assert.equal(b.side('Begin').status,'menu');assert.equal(b.side('Choose').status,'clicked');assert.equal(b.side('Check').status,'ready');
});
console.log('PASS '+checks+' dedicated side creation/allocation fixtures; synthetic only, no real account, no external send.');