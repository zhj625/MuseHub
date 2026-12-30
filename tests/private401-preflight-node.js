'use strict';
// Independent pure VM acceptance of actual musePage bridge; synthetic DOM only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bridge=fs.readFileSync(path.join(__dirname,'../src/bridge.js'),'utf8');
const lease='a'.repeat(32),key='__musehubPrivateSession3415';
function fixture(){
 let nodes=[],seq=0,registered=new Set(),clicks=[];
 const body={style:{},parentElement:null},nav={style:{},parentElement:body},main={style:{},parentElement:body};
 const location={origin:'https://muse.ai',href:'https://muse.ai/chat/SYNTHETIC_ID_NEVER_RETURN',pathname:'/chat/SYNTHETIC_ID_NEVER_RETURN',search:'',hash:''};
 const doc={body,readyState:'complete',
   querySelectorAll(s){
    if(s==='button,[role=button]')return nodes.filter(n=>n.type==='button');
    if(s.startsWith('textarea,'))return nodes.filter(n=>n.type==='editor');
    if(s==='input[type=file]')return nodes.filter(n=>n.type==='file');
    if(s.includes('input[type=password]'))return nodes.filter(n=>n.type==='login');
    if(s.includes('input[autocomplete=one-time-code]'))return nodes.filter(n=>n.type==='verification');
    if(s.includes('[role=dialog]'))return nodes.filter(n=>n.type==='modal');
    if(s.includes('[aria-busy=true]'))return nodes.filter(n=>n.type==='progress');
    throw Error('unexpected selector '+s);
   },
   querySelector(s){if(s.startsWith('article,'))return nodes.find(n=>n.type==='history')||null;throw Error('unexpected query '+s)},
   elementFromPoint(x,y){return nodes.find(n=>n.visible&&!n.occluded&&x>=n.x&&x<=n.x+100&&y>=n.y&&y<=n.y+30)||null},
   addEventListener(name,fn,capture){assert.equal(capture,true);registered.add(name)},
   removeEventListener(name,fn,capture){assert.equal(capture,true);registered.delete(name)}
 };
 const win={},context=vm.createContext({window:win,document:doc,location,innerWidth:1100,innerHeight:800,getComputedStyle:n=>({visibility:n.visible===false?'hidden':'visible',display:n.visible===false?'none':'block',opacity:n.opacity===0?'0':'1'})});
 vm.runInContext(bridge,context);
 function add(type,options={}){
   const defaults=type==='editor'?{'aria-label':'Message Muse'}:type==='button'?{'aria-label':'New chat'}:{};
   const n={type,tagName:type==='editor'?'TEXTAREA':type==='button'?'BUTTON':'DIV',value:'',innerText:'',textContent:type==='button'?'New chat':'',attrs:{...defaults},visible:true,isConnected:true,x:20+(seq%7)*130,y:20+Math.floor(seq++/7)*45,
    parentElement:type==='button'?nav:main,
    getAttribute(k){return this.attrs[k]??null},
    closest(s){
      if(s.includes('[role=search]'))return this.editorExcluded?nav:null;
      if(s.startsWith('article,'))return this.historyExcluded?main:null;
      if(s.startsWith('nav,'))return this.navExcluded?null:nav;
      throw Error('unexpected closest '+s);
    },
    matches(s){assert(s.startsWith('a,[href]'));return this.unsafeRoute||false},
    getBoundingClientRect(){return {width:this.visible?100:0,height:this.visible?30:0,top:this.y,bottom:this.y+30,left:this.x,right:this.x+100}},
    contains(hit){return hit===this},
    click(){clicks.push(this);this.onClick?.()}};
   Object.assign(n,options);n.attrs={...defaults,...options.attrs};nodes.push(n);return n;
 }
 const call=(action,arg={lease})=>JSON.parse(JSON.stringify(context.musePage(action,arg)));
 const expect=(status,reason,action='private3415Preflight')=>{
   const before=clicks.length,listeners=registered.size,oldLease=win[key],href=location.href;
   const r=call(action);assert.deepEqual(r,{status,reason});
   assert.equal(clicks.length,before,'probe cannot click');assert.equal(registered.size,listeners,'probe cannot add listeners');assert.equal(win[key],oldLease,'probe cannot allocate/modify lease');assert.equal(location.href,href,'probe cannot navigate');
   assert(!/SYNTHETIC|Message Muse|New chat|aaaaaaaa/.test(JSON.stringify(r)),'no source labels or identifier leakage');return r;
 };
 return {add,call,expect,doc,win,clicks,registered,location};
}
function ready(){const f=fixture();f.add('editor');f.add('button');return f}
{
 const f=ready();for(let i=0;i<3;i++)f.expect('ready','direct-ready');assert.equal(f.clicks.length,0);assert.equal(f.registered.size,0);
 assert.deepEqual(f.call('private3415Begin'),{status:'clicked'});assert.equal(f.clicks.length,1);
 f.expect('busy','lease-busy');assert.deepEqual(f.call('private3415Begin'),{status:'busy',reason:'lease-busy'});assert.equal(f.clicks.length,1);
 assert.deepEqual(f.call('private3415Choose'),{status:'blocked',reason:'view-changed'});assert.equal(f.clicks.length,1);
 assert.deepEqual(f.call('private3415Release'),{status:'released'});assert.equal(f.registered.size,0)
}
for(const [kind,reason] of [['verification','verification-visible'],['login','login-visible'],['modal','modal-visible']]){
 const f=ready();f.add('progress');f.add(kind);f.doc.readyState='loading';f.expect('blocked',reason);
 assert.deepEqual(f.call('private3415Begin'),{status:'blocked',reason});assert.equal(f.clicks.length,0);assert.equal(f.registered.size,0)
}
{
 const f=fixture();f.add('editor',{value:'SYNTHETIC_SECRET_DRAFT'});f.add('button');f.add('progress');
 f.expect('blocked','draft-or-attachment');assert.deepEqual(f.call('private3415Begin'),{status:'blocked',reason:'draft-or-attachment'})
}
{
 const f=ready();f.add('file',{files:[{name:'SYNTHETIC_PRIVATE_FILE'}]});f.add('progress');f.expect('blocked','draft-or-attachment')
}
{
 const f=ready();f.add('editor');f.add('progress');f.expect('ambiguous','editor-ambiguous')
}
{
 const f=ready();f.add('button');f.add('progress');f.expect('ambiguous','new-control-ambiguous')
}
{
 const f=ready();f.doc.readyState='loading';f.expect('waiting','document-loading');f.doc.readyState='complete';f.add('progress');f.expect('waiting','page-busy')
}
{
 const f=fixture();f.add('button');f.expect('waiting','editor-missing');f.add('editor',{attrs:{'aria-label':'SYNTHETIC_UNKNOWN_FIELD'}});f.expect('waiting','editor-unrecognized')
}
for(const opt of [{visible:false},{disabled:true},{attrs:{'aria-disabled':'true'}},{historyExcluded:true},{navExcluded:true},{unsafeRoute:true},{opacity:0},{occluded:true},{attrs:{'aria-label':'SYNTHETIC_PRIVATE_LABEL'}},{attrs:{'aria-label':null},textContent:'New chat'},{textContent:'SYNTHETIC_OTHER_LABEL'}]){
 const f=fixture();f.add('editor');f.add('button',opt);f.expect('waiting','new-control-missing');
 assert.deepEqual(f.call('private3415Begin'),{status:'waiting',reason:'new-control-missing'});assert.equal(f.clicks.length,0)
}
function menuOpts(){return {attrs:{'aria-label':'Menu','aria-expanded':'false','aria-haspopup':'menu'},textContent:'Menu'}}
{
 const f=fixture();f.add('editor');f.add('button',menuOpts());f.add('button',menuOpts());f.expect('ambiguous','menu-ambiguous')
}
{
 const f=fixture();f.add('editor');f.add('button',menuOpts());f.expect('ready','menu-ready');
 assert.deepEqual(f.call('private3415Begin'),{status:'menu'});assert.equal(f.clicks.length,1);f.expect('busy','lease-busy');
 f.expect('waiting','new-control-missing','private3415MenuPreflight');
 f.add('button');f.expect('ready','direct-ready','private3415MenuPreflight');
 assert.deepEqual(f.call('private3415Choose'),{status:'clicked'});assert.equal(f.clicks.length,2);
 assert.deepEqual(f.call('private3415Choose'),{status:'blocked',reason:'view-changed'});assert.equal(f.clicks.length,2)
}
{
 const f=fixture();f.add('editor');f.add('button',menuOpts());assert.deepEqual(f.call('private3415Begin'),{status:'menu'});
 f.add('button');f.location.href+='-different';f.expect('blocked','view-changed','private3415MenuPreflight');
 assert.deepEqual(f.call('private3415Choose'),{status:'blocked',reason:'view-changed'});assert.equal(f.clicks.length,1)
}
{
 const f=ready();assert.deepEqual(f.call('private3415Preflight',{lease:'SYNTHETIC_INVALID_NONCE'}),{status:'invalid'});assert.equal(f.clicks.length,0)
}
console.log('PASS private401 pure actual bridge VM: categorical preflight, hard-stop precedence, strict eligible controls, zero side effects or raw label/URL/input disclosure, one Begin and one menu Choose, changed view and invalid lease denied');
