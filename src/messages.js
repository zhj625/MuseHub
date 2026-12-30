const roles=[
 ['策划者','给出具体方案，说明目标用户、需求和最小的验证步骤。'],
 ['质疑者','指出前面观点中最脆弱的假设，给出反例和验证方法。'],
 ['执行者','评估成本和时间，给出今天能开始的行动清单。'],
 ['研究员','区分事实与假设，列出需要补充的信息，避免编造数据。'],
 ['主持人','比较观点，提出需要取舍的问题并推动达成共识。'],
 ['用户代表','从实际使用者的角度描述使用场景、痛点和付费意愿。']
];
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const icon=s=>`<svg><use href="#i-${s}"/></svg>`;
const face=m=>`<span class="face c${m.color}" aria-hidden="true"></span>`;
const opt=(v,t,val)=>`<option value="${esc(v)}" ${v==val?'selected':''}>${esc(t)}</option>`;
function makeAccount(i){return {id:uid(),name:'Muse '+String(i+1).padStart(2,'0'),group:'默认分组',role:roles[i%6][0],brief:roles[i%6][1],color:i%6}}
const kinds={command:'指挥官',parallel:'并行',review:'交叉评审',smart:'智能',all:'全员',free:'自由',only:'指定',round:'轮流',lead:'主持协作',debate:'正反辩论',vote:'独立投票'};
let db,screen='inbox',activeId='',filter='',toastTimer,savingTimer;
const jobs=new Map(), slots=new Map(), picks=new Map(), opens=new Set();
const find=id=>db.accounts.find(x=>x.id===id), byId=id=>db.chats.find(c=>c.id===id), current=()=>byId(activeId);
function thread(group,ids,title=''){
  return {id:uid(),group,ids:[...ids],title,roles:{},slots:{},msgs:[],draft:'',pinned:false,unread:0,when:0,epoch:0,manual:false,
    kind:group?'smart':'only',rounds:1,host:'',shared:'',tasks:{}};
}
function isPrivateSession(c){return !!(c&&!c.group&&c.privateSession===true)}
function privateMain(state,id){return state.chats.find(c=>!c.group&&!isPrivateSession(c)&&c.ids[0]===id)}
function privateSessions(state,id){return state.chats.filter(c=>isPrivateSession(c)&&c.ids[0]===id)}
function privateSlot(c,id){
  if(!c||c.group||!Array.isArray(c.ids)||c.ids.length!==1||c.ids[0]!==id)throw Error('联系人不在这场私聊中。');
  return isPrivateSession(c)?c.id:id
}
function privateSessionIdentity(state){
 const counts=new Map(),reserve=id=>{if(typeof id==='string')counts.set(id,(counts.get(id)||0)+1)};
 const groupSlots=c=>{for(const key of Object.values(c.slots||{}))reserve(key);for(const t of c.topics||[])for(const key of Object.values(t.slots||{}))reserve(key)};
 for(const a of state.accounts||[])reserve(a.id);
 const chats=Array.isArray(state.chats)?state.chats:[];
 for(const c of chats){reserve(c.id);groupSlots(c)}
 for(const r of state.removed||[]){
  reserve(r.account?.id);
  if(r.dm){reserve(r.dm.id);groupSlots(r.dm)}
  for(const c of r.privateSessions||[]){reserve(c?.id);if(c)groupSlots(c)}
 }
 return counts
}
function freshChatSlot(state){
 const reserved=privateSessionIdentity(state||{});
 for(let i=0;i<128;i++){const id=uid();if(/^[A-F0-9]{12}$/.test(id)&&!reserved.has(id)&&!slots.has(id)&&!opens.has(id))return id}
 throw Error('无法分配独立会话编号，请稍后再试。')
}
function newPrivateSession(accountId,title='',state=db){
 const a=state?.accounts?.find(a=>a.id===accountId);
 if(!a||a.provider)throw Error('仅支持已存在的Muse网页账号新建独立会话。');
 const used=new Set(privateSessions(state,accountId).map(c=>c.title));
 if(!title){let i=1;while(used.has('新对话 '+i))i++;title='新对话 '+i}
 if(typeof title!=='string'||!title.trim()||title.trim().length>48||used.has(title.trim()))throw Error('独立会话名称无效。');
 return {...thread(false,[accountId],title.trim()),id:freshChatSlot(state),privateSession:true}
}
function privateSessionValidate(state){
 const invalid=()=>{throw Error('独立会话数据格式异常，已保留原数据。')};
 const sides=[];
 const check=(c,owner)=>{
  if(!c||c.privateSession!==true||c.group!==false||!Array.isArray(c.ids)||c.ids.length!==1||c.ids[0]!==owner?.id||owner.provider||
    !/^[A-F0-9]{12}$/.test(c.id)||typeof c.title!=='string'||!c.title.trim()||c.title.length>48||
    !Array.isArray(c.msgs)||!c.slots||typeof c.slots!=='object'||Array.isArray(c.slots)||Object.keys(c.slots).length||c.topics?.length)invalid();
  sides.push(c)
 };
 for(const c of state.chats){
  if(c?.privateSession!==undefined){if(c.privateSession!==true)invalid();check(c,state.accounts.find(a=>a.id===c.ids?.[0]))}
 }
 for(const r of state.removed){
  if(r.dm?.privateSession!==undefined)invalid();
  if(r.privateSessions!==undefined&&!Array.isArray(r.privateSessions))invalid();
  for(const c of r.privateSessions||[])check(c,r.account)
 }
 if(sides.length){
   const counts=privateSessionIdentity(state);
   if(sides.some(c=>counts.get(c.id)!==1))invalid();
   state.v=4
 }
 return state
}
function ensureDirect(state){
  for(const a of state.accounts){
    if(!privateMain(state,a.id))state.chats.push(thread(false,[a.id]));
  }
}
// Only the host's exact missing-state sentinel may initialize a fresh profile.
function decodeStartupState(raw){
  if(raw==='')return null;
  if(typeof raw!=='string')throw Error('本地数据读取异常，未初始化新账号，已保留原文件。');
  let parsed;try{parsed=JSON.parse(raw)}catch{throw Error('本地数据格式异常，未初始化新账号，已保留原文件。');}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('本地账号配置异常，未初始化新账号，已保留原文件。');
  return parsed;
}
function migrate(data){
  const original=data||{accounts:[0,1,2].map(makeAccount),library:[],history:[]};
  if(original.v!=null&&(!Number.isInteger(original.v)||original.v<0||original.v>4))throw Error('本地数据版本不兼容，请使用支持该版本的 MuseHub；已保留原文件。');
  if(!Array.isArray(original.accounts)||original.accounts.some(x=>!/^[A-F0-9]{12}$/.test(x.id))||new Set(original.accounts.map(a=>a.id)).size!==original.accounts.length)throw Error('账号配置异常，已保留原文件。');
  const o=structuredClone(original);
  o.v=original.v>=3?original.v:2;o.chats??=[];o.library??=[];o.history??=[];o.stats??={};o.prefs??={idle:20,enter:true};o.files??=[];
  o.prefs.autoOpen??=true;o.prefs.autoLink??=true;
  if(!Number.isInteger(o.prefs.parallel)||o.prefs.parallel<1||o.prefs.parallel>6)o.prefs.parallel=3;
  o.removed??=[];
  const seen=new Set(o.accounts.map(m=>m.id));
  for(const r of o.removed){
    const id=r?.account?.id;
    if(!/^[A-F0-9]{12}$/.test(id)||r.dm?.group||r.dm?.ids?.[0]!==id||seen.has(id))throw Error('已删除账号列表异常，已保留原文件。');
    seen.add(id)
  }
  ensureDirect(o);
  privateSessionValidate(o);
  for(const c of o.chats){
    if(!Array.isArray(c.msgs)||!Array.isArray(c.ids)||!c.ids.every(id=>o.accounts.some(m=>m.id===id)))throw Error('备份中有未匹配的会话成员。');
    for(const p of c.msgs)if(p.author==='me'&&(['等待发送','发送中','等待回复','待接入','已预约','待确认分工','待核对'].includes(p.status)||p.status?.endsWith(' · 待核对'))){
      p.status='已中断，未重发';
      p.failed=!c.msgs.some(x=>x.batch===p.id&&!x.replaced);
      p.partial=!p.failed
    }
  }
  // Standalone legacy-model tests load this file without the optional product modules.
  if(typeof runtime31Migrate==='function')runtime31Migrate(o);
  if(typeof project32Migrate==='function')project32Migrate(o);
  else if(o.v>=3)throw Error('此状态含有新版项目隐私规则，请使用完整的 MuseHub 3.2 或更新版本；已保留原数据。');
  if(typeof roles32Migrate==='function')roles32Migrate(o);
  if(typeof workflows32Migrate==='function')workflows32Migrate(o);
  if(typeof artifact32Migrate==='function')artifact32Migrate(o);
  if(typeof v4SessionMigrate==='function')v4SessionMigrate(o);
  return o
}
function write(){clearTimeout(savingTimer);return call('save',{json:JSON.stringify(db)}).catch(e=>{notice('保存失败 · '+e.message);throw e})}
function saveSoon(){clearTimeout(savingTimer);savingTimer=setTimeout(write,220)}
function nameOf(c){return typeof v4SessionDisplayName==='function'?v4SessionDisplayName(c):c.group?c.title:(find(c.ids[0])?.name||'联系人')+(isPrivateSession(c)?' · '+c.title:'')}
function member(c,id){const a=find(id);return {...a,...c.roles?.[id],id}}
function slot(c,id){if(!c.ids.includes(id))throw Error('联系人不在这场会话中。');const k=c.group?(c.slots[id]??=freshChatSlot(db)):privateSlot(c,id);if(find(id)?.provider)apiSlot(id,k);return k}
function message(c,author,text,extra={}){
  const p={id:uid(),at:Date.now(),author,text,epoch:c.epoch,...extra};
  c.msgs.push(p);c.when=p.at;
  if(author!=='me'&&author!=='sys'&&(activeId!==c.id||screen!=='inbox'||document.hidden||!document.hasFocus()))c.unread++;
  if(author!=='me'&&author!=='sys'&&db.prefs.alerts)call('alert').catch(()=>{});
  return p
}
function notice(s){const x=$('#notice');x.textContent=s;x.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.className='',4200)}
function modal(title,html,buttons=''){
  if(typeof official410Suspend==='function')official410Suspend();
  // Clear any preceding local picker synchronously before replacing content.
  if(typeof studioResetPopup==='function')studioResetPopup();
  const p=$('#popup');p.innerHTML=`<h2>${esc(title)}</h2><div class="scroll">${html}</div><div class="err" id="err"></div><div class="end"><button id="dismiss" class="ghost">${buttons?'取消':'关闭'}</button>${buttons}</div>`;
  $('#dismiss').onclick=closePop;if(!p.open)p.showModal();
}
function closePop(){
  $('#popup').close();
  if(typeof studioResetPopup==='function')studioResetPopup();
}
function error(s){if($('#popup').open)$('#err').textContent=s;else notice(s)}