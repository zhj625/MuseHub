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
function ensureDirect(state){
  for(const a of state.accounts){
    if(!state.chats.some(c=>!c.group&&c.ids[0]===a.id))state.chats.push(thread(false,[a.id]));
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
  if(original.v!=null&&(!Number.isInteger(original.v)||original.v<0||original.v>3))throw Error('本地数据版本不兼容，请使用支持该版本的 MuseHub；已保留原文件。');
  if(!Array.isArray(original.accounts)||original.accounts.some(x=>!/^[A-F0-9]{12}$/.test(x.id))||new Set(original.accounts.map(a=>a.id)).size!==original.accounts.length)throw Error('账号配置异常，已保留原文件。');
  const o=structuredClone(original);
  o.v=original.v===3?3:2;o.chats??=[];o.library??=[];o.history??=[];o.stats??={};o.prefs??={idle:20,enter:true};o.files??=[];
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
  else if(o.v===3)throw Error('此状态含有新版项目隐私规则，请使用完整的 MuseHub 3.2 或更新版本；已保留原数据。');
  if(typeof roles32Migrate==='function')roles32Migrate(o);
  if(typeof workflows32Migrate==='function')workflows32Migrate(o);
  if(typeof artifact32Migrate==='function')artifact32Migrate(o);
  return o
}
function write(){clearTimeout(savingTimer);return call('save',{json:JSON.stringify(db)}).catch(e=>{notice('保存失败 · '+e.message);throw e})}
function saveSoon(){clearTimeout(savingTimer);savingTimer=setTimeout(write,220)}
function nameOf(c){return c.group?c.title:find(c.ids[0])?.name||'联系人'}
function member(c,id){const a=find(id);return {...a,...c.roles?.[id],id}}
function slot(c,id){if(!c.ids.includes(id))throw Error('联系人不在这场会话中。');const k=c.group?(c.slots[id]??=uid()):id;if(find(id)?.provider)apiSlot(id,k);return k}
function message(c,author,text,extra={}){
  const p={id:uid(),at:Date.now(),author,text,epoch:c.epoch,...extra};
  c.msgs.push(p);c.when=p.at;
  if(author!=='me'&&author!=='sys'&&(activeId!==c.id||screen!=='inbox'||document.hidden||!document.hasFocus()))c.unread++;
  if(author!=='me'&&author!=='sys'&&db.prefs.alerts)call('alert').catch(()=>{});
  return p
}
function notice(s){const x=$('#notice');x.textContent=s;x.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.className='',4200)}
function modal(title,html,buttons=''){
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
