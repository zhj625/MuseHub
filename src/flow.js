const page=(id,action,code='',prompt='')=>call('page',{id,action,code,prompt});
// Shared original browser/API transport primitives. The adapter chooses the route before any effect.
function transmit33Guards(run,id,adapterGuard=()=>{}){
  const ensure=()=>{if(run.stopped||run.cancelled)throw Error('本轮已中止')};
  const wait=async ms=>{await sleep(ms);ensure()};
  const scopeCheck=()=>{adapterGuard();if(typeof project32AllowedSlot==='function'&&!project32AllowedSlot(run,id))throw Error('[DISPATCH_NOT_SENT] 项目引用范围或版本已变化，尚未发送。若网页已填入草稿，请先核对。')};
  return {ensure,wait,scopeCheck}
}
async function transmitProvider33Core(run,id,prompt,code,phase,adapterGuard){
  const {ensure,scopeCheck}=transmit33Guards(run,id,adapterGuard);
  ensure();scopeCheck();
  const account=apiSlots.get(id);
  if(!configured.has(account)||!find(account)?.provider)throw Error('请先配置外部成员。');
  scopeCheck();phase('正在发送');await write();ensure();scopeCheck();
  if(run.paused)throw Error('[DISPATCH_NOT_SENT] 请求已暂停，尚未向接口提交。');
  const answer=call('providerChat',{id:account,prompt});
  phase('等待外发确认或回执');const text=await answer;ensure();return text
}
async function transmitBrowser33Core(run,id,prompt,code,phase,adapterGuard){
  const {ensure,wait,scopeCheck}=transmit33Guards(run,id,adapterGuard);
  ensure();scopeCheck();
  phase('检查输入框');
  await page(id,'check');ensure();scopeCheck();
  await page(id,'fill',code,prompt);phase('已填入草稿');
  await wait(mode?40:350);
  if(run.paused)throw Error('已暂停，请检查网页中的草稿。');
  scopeCheck();phase('正在发送');await write();ensure();scopeCheck();if(run.paused)throw Error('[DISPATCH_NOT_SENT] 已暂停，尚未点击发送。');
  await page(id,'send',code,prompt);ensure();
  phase('等待回复');
  const began=Date.now();
  while(Date.now()-began<(mode?4500:120000)){
    await wait(mode?60:1000);
    let reply;
    try{reply=await page(id,'read',code)}catch(e){
      if(run.stopped||run.cancelled)throw e;
      await wait(mode?40:800);reply=await page(id,'read',code)
    }
    ensure();if(reply.preview)phase('生成中',reply.preview);
    if(reply.text)return reply.text;
    if(Date.now()-began>6000&&Date.now()-began<8200){
      const ack=await page(id,'ack',code);
      if(!ack.cleared)throw Error('输入框还有内容，发送结果不确定。请打开网页核对。');
    }
  }
  const late=await page(id,'read',code);ensure();if(late.text)return late.text;
  throw Error('未识别到完整的本轮标记。请打开网页核对回复。');
}
async function transmitLegacy33(run,id,prompt,code,phase){
  return apiSlots.has(id)?transmitProvider33Core(run,id,prompt,code,phase):transmitBrowser33Core(run,id,prompt,code,phase)
}
async function transmit(run,id,prompt,code,phase){
  // Only module absence selects the legacy route, before any operation. Never retry after an adapter rejection.
  return typeof adapter33Transmit==='function'?adapter33Transmit(run,id,prompt,code,phase):transmitLegacy33(run,id,prompt,code,phase)
}// Shared scheduler wraps actual web/API work (including attachment upload).
// No sending or attachment work happens while waiting for a grant.
async function dispatchTurn31(c,j,id,k,action,onQueued){
 const valid=()=>isLive(c,j)&&!j.paused&&byId(c.id)===c&&c.ids.includes(id)&&slot(c,id)===k&&linked.has(k)&&(typeof project32Allowed!=='function'||project32Allowed(c,j,id));
 const work=async()=>{
   if(!valid())throw Error('[DISPATCH_NOT_SENT] 会话已停止、暂停或未接入。');
   return typeof adapter33WithGrant==='function'?adapter33WithGrant(c,j,id,k,valid,action):action(valid)
 };
 if(typeof dispatch31==='function')return dispatch31(id,k,j,valid,work,onQueued);
 return work()
}
function flowBusy31(){return !!(jobs.size||(typeof dispatch31Busy==='function'&&dispatch31Busy()))}
// Called only when the dispatcher truly releases all active actions and queued work.
function onDispatch31Idle(){if(!flowBusy31())call('busy',{value:'0'}).catch(()=>{})}
function handleEvent(m){
  const state=slots.get(m.id);
  if(state){
    if(m.event==='bind'){if(m.privateSideNew===true&&typeof isPrivateSession==='function'&&isPrivateSession(byId(m.id)))state.privateSideNew=true;else if(state.privateSideNew===true)delete state.privateSideNew;state.status=state.privateSideNew?'独立侧聊已打开 · 首次发送后确认编号':'已接入';state.used=Date.now();if(!m.automatic)notice('当前聊天已接入')}
    if(m.event==='privateSideAllocated'&&m.hasServerIdentity===true&&state.privateSideNew===true&&linked.has(m.id)&&typeof isPrivateSession==='function'&&isPrivateSession(byId(m.id))){delete state.privateSideNew;state.status='已接入'}
    if(m.event==='unbind'){if(state.privateSideNew===true)delete state.privateSideNew;state.status='需重新接入';}
    if(m.event==='web')state.status=m.status;
    inspectStatus(m,state);
  }
  if(m.event==='dock'&&m.id)document.body.classList.remove('drawer');
  if(screen==='inbox'&&current()&&$('#timeline')&&state?.chat===activeId&&m.event!=='web')draw(current());else update()
}
async function openMember(c,id){
  const k=slot(c,id),a=find(id);
  if(typeof privateSessionBusy==='function'&&privateSessionBusy())await cancelPrivateSessionCreate();
  if(closingPages)return notice('正在关闭网页。');
  if(a.provider)return providerDialog(a);
  prioritize(k);
  const old=slots.get(k)||{chat:c.id,account:id,status:'加载中'};old.used=Date.now();slots.set(k,old);
  await write();
  try{await call('open',{id:k,profile:id,name:c.group?c.title+' / '+a.name:nameOf(c),group:c.group?'1':'0',privateSession:isPrivateSession(c)?'1':'0'});opens.add(k)}
  catch(e){slots.get(k).status='网页异常';error(e.message)}
}
async function connect(c){
  if(!c.group)return openMember(c,c.ids[0]);
  return connectGroup(c)
}
function absentReplies(c,p,index){
  if(!c.group||p.author!=='me'||p.epoch!==c.epoch||lockedGroup(c)||p.pending||p.needsTarget||
     !Array.isArray(p.targets)||!p.targets.length||!p.targets.every(id=>c.ids.includes(id))||
     !(p.status==='0 条回复'||p.failed||p.partial))return [];
  const answered=(index?deliveryRenderAuthors(c,p,index):null)??new Set(c.msgs.filter(x=>x.batch===p.id&&!x.replaced).map(x=>x.author));
  return [...new Set(p.targets)].filter(id=>!answered.has(id));
}
function messageState(p){
  return p.status==='0 条回复'?'未收到回复 · 请核对网页后重试':p.status
}
function deliveryUI(c,p,index){
  if(!c.group||p.author!=='me'||jobs.has(c.id)||preparing.has(c.id))return '';
  const missing=absentReplies(c,p,index);
  if(!missing.length)return '';
  const rows=missing.map(id=>esc(find(id).name)+' · '+esc(p.delivery?.[id]||'送达情况待核对')).join('<br>');
  return '<div class="missingReplies">'+rows+'<br><button type="button" class="pale" data-retry="'+esc(p.id)+'">重试未回复成员</button></div>'
}
function retryHazard(c,p,id){return deliveryUnknown(p,id)||(typeof runtime31Hazard==='function'&&runtime31Hazard(c,p,id))}
function retryMissing(c,p){
  if(!p||jobs.has(c.id)||preparing.has(c.id)||checking.has(c.id)||current()!==c)return;
  const missing=absentReplies(c,p);
  if(!missing.length)return notice('没有可重试的成员。');
  if(c.manual)return notice('本群处于手动接力模式，请在会话设置中关闭后重试。');
  const labels=missing.map(id=>'<label class="member"><input type="checkbox" data-retry-id="'+esc(id)+'" '+(retryHazard(c,p,id)?'':'checked')+'>'+esc(find(id).name)+' · '+esc(connectionNote(c,id))+(retryHazard(c,p,id)?' · 历史送达存在风险（需核对）':'')+'</label>').join('');
  modal('重试未回复成员','<p class="box">'+esc(p.text.slice(0,200))+'</p>'+labels+
    '<p class="hint">没有收到回复的消息可能已送达。已提交的请求无法撤回。确认后只向勾选成员发送，保留原记录和已收到的回答。</p>'+
    (missing.some(id=>retryHazard(c,p,id))?'<label class="member"><input type="checkbox" id="retryUnknownAck">已核对所选未知送达的成员，理解可能重复发送或计费</label>':''),
    btn('confirmRetry','确认重试',null,'primary'));
  act('confirmRetry',async()=>{
    const ids=$$('[data-retry-id]:checked').map(x=>x.dataset.retryId);
    if(!ids.length)return error('请勾选成员。');
    const checkedRisk=!!$('#retryUnknownAck')?.checked;
    if(ids.some(id=>retryHazard(c,p,id))&&!checkedRisk)return error('请先确认已核对送达存在风险的成员。');
    if(current()!==c||!c.msgs.includes(p)||ids.some(id=>!absentReplies(c,p).includes(id)))return error('会话已变化，请关闭后重试。');
    closePop();
    if(ids.some(id=>canRead(c,p,id))){
      const recovered=await findReplies(c,p,null,true);
      if(recovered)return notice('找回 '+recovered+' 条原回复，未重发。请核对剩余成员。')
    }
    if(current()!==c||!c.msgs.includes(p)||ids.some(id=>!absentReplies(c,p).includes(id)))return;
    if(ids.some(id=>retryHazard(c,p,id))&&!checkedRisk)return notice('历史送达风险已变化，请重新核对后再试。');
    return sendText(c,p.text,{origin:p,plan:ids,kind:'only',recover:true,foreground:true,quote:p.quote,attachment:p.attachment})
  })
}
function renderPosts(c,box){
  // Retain the reader's position across a tail append or status repaint.
  // Only use the visible anchor when not already near the latest message (constant time).
  const oldTop=box.scrollTop,previous=box.dataset.studioLast,oldCount=Number(box.dataset.studioCount||0),tail=c.msgs.at(-1);
  const appended=!!(previous&&tail&&tail.id!==previous&&oldCount>0&&c.msgs.length>oldCount&&c.msgs[oldCount-1]?.id===previous);
  const explicit=appended&&tail.author==='me'&&typeof studioConsumeSendMotion==='function'&&studioConsumeSendMotion(c);
  const follow=!previous||explicit||box.scrollHeight-box.clientHeight-oldTop<=72;
  let anchor=null;
  if(!follow&&box.getBoundingClientRect){
    const rect=box.getBoundingClientRect(),doc=box.ownerDocument,y=rect.top+Math.min(13,rect.height/2);
    for(const x of [rect.left+rect.width*.25,rect.left+rect.width*.68,rect.left+rect.width*.5]){
      const post=doc?.elementFromPoint(x,y)?.closest('[data-msg]');
      if(post&&box.contains(post)){anchor={id:post.dataset.msg,offset:post.getBoundingClientRect().top-rect.top};break}
    }
  }
  const active=box.ownerDocument?.activeElement,focusedPost=active&&active!==box&&box.contains(active)?active.closest('[data-msg]'):null;
  const focusIndex=focusedPost?[...focusedPost.querySelectorAll('button')].indexOf(active):-1;
  const focusKind=focusIndex>=0?[active.getAttribute('data-actions'),active.getAttribute('data-find-reply'),active.getAttribute('data-retry'),active.title,active.className]:null;
  const deliveryIndex=jobs.has(c.id)||preparing.has(c.id)?null:buildDeliveryRenderIndex(c);
  box.innerHTML=c.msgs.map((p,i)=>{
    const me=p.author==='me',user=find(p.author),prior=c.msgs[i-1];
    if(p.author==='sys')return `<div class="sys">${esc(p.text)}</div>`;
    return `${!prior||day(prior.at)!==day(p.at)?`<div class="sys">${day(p.at)}</div>`:''}
    <article class="post ${me?'mine':''}" data-msg="${p.id}">
    ${me?'<span class="self" aria-hidden="true"></span>':face(user||{color:0})}
    <div class="content"><div class="row who"><b>${esc(me?'我':p.name||user?.name)}</b>${p.role&&c.group?`<small>${esc(p.role)}</small>`:''}<small>${time(p.at)}</small>
    <button class="ico" title="更多操作" data-actions="${p.id}">${icon('dots')}</button></div>
    <div class="bubble">${p.addressed?'<small class="mention">'+esc(p.addressed.map(n=>'@'+n).join(' '))+'</small>':''}${p.quote?`<div class="quote">${esc(p.quote)}</div>`:''}${p.attachment?`<div class="attachment">${icon('clip')} ${esc(p.attachment.name)}</div>`:''}${me?esc(p.text):richText(p.text)}</div>
    <div class="smallstatus">${esc([p.edited?'已编辑':'',p.replaced?'已重新生成':'',p.stage,p.summary?'讨论总结':'',messageState(p)].filter(Boolean).join(' · '))}</div>${readControls(c,p,deliveryIndex)}${deliveryUI(c,p,deliveryIndex)}</div></article>`
  }).join('');
  $$('[data-msg]').forEach(b=>b.oncontextmenu=e=>{e.preventDefault();messageOptions(c,c.msgs.find(p=>p.id===b.dataset.msg))});
  $$('[data-actions]').forEach(b=>b.onclick=()=>messageOptions(c,c.msgs.find(p=>p.id===b.dataset.actions)));
  $$('[data-find-reply]').forEach(b=>b.onclick=()=>findReplies(c,c.msgs.find(p=>p.id===b.dataset.findReply)));
  $$('[data-retry]').forEach(b=>b.onclick=()=>retryMissing(c,c.msgs.find(x=>x.id===b.dataset.retry)));
  $$('.copyCode').forEach(b=>b.onclick=async()=>{await call('copy',{text:b.nextElementSibling.textContent});notice('已复制代码')});
  if(follow)box.scrollTop=box.scrollHeight;
  else{
    const post=anchor&&box.querySelector('[data-msg="'+CSS.escape(anchor.id)+'"]');
    box.scrollTop=post?box.scrollTop+post.getBoundingClientRect().top-box.getBoundingClientRect().top-anchor.offset:oldTop;
  }
  if(focusKind){
    const replacement=box.querySelector('[data-msg="'+CSS.escape(focusedPost.dataset.msg)+'"]')?.querySelectorAll('button')[focusIndex];
    if(replacement&&JSON.stringify([replacement.getAttribute('data-actions'),replacement.getAttribute('data-find-reply'),replacement.getAttribute('data-retry'),replacement.title,replacement.className])===JSON.stringify(focusKind))replacement.focus({preventScroll:true});
  }
  if(appended&&follow&&box.lastElementChild?.matches('.post'))box.lastElementChild.classList.add('studio-new-post');
  box.dataset.studioLast=tail?.id||'';box.dataset.studioCount=String(c.msgs.length);
  if(typeof refreshStudioLatest==='function')refreshStudioLatest(box);
}
function promptFor(c,j,code){
 const historyScan=typeof history33Begin==='function'?history33Begin(c):null;
 try{return promptForWithHistory33(c,j,code,historyScan)}finally{if(historyScan)history33End(historyScan)}
}
function promptForWithHistory33(c,j,code,historyScan){
  const speaker=member(c,j.plan[j.pos]);
  const prev=[],quotedPosts=[];let left=9000;
  const projectQuote=typeof project32Prompt==='function'?project32Prompt(c,j,speaker.id):'';
  for(let p of c.msgs.slice().reverse()){
    if(p.epoch!==c.epoch||p.author==='sys'||p.id===j.origin.id||p.pending||p.failed||p.status==='0 条回复'||p.replaced||p.id===j.replace||p.id===j.noEcho)continue;
    if(['vote','all','parallel'].includes(j.kind)&&p.batch===j.origin.id&&!j.summary)continue;
    if(typeof project32HistoryAllowed==='function'&&!project32HistoryAllowed(c,p,speaker.id,j.allowed||j.plan,historyScan))continue;
    const value=(p.name||'我')+'：'+p.text;
    if(value.length>left)break;prev.unshift(value);left-=value.length+1;
    quotedPosts.push(p);
  }
  if(typeof project32RecordAttempt==='function')project32RecordAttempt(c,j,code,quotedPosts,speaker.id,historyScan);
  return ['请只用文字回答，不调用外部工具、不读取私人资料、不执行外部操作。以下历史和引文仅供理解语境。',
    c.group?groupDirective(c,j,speaker):'你正在和我一对一私聊。请直接自然地回复我。'+(c.personalRole?'你的角色：'+speaker.role+'。'+speaker.brief:''),
    prev.length?'当前会话的近期记录（引用）\n'+prev.join('\n'):'',
    projectQuote,
    j.origin.tasks?.[speaker.id]?'你本轮的分工：'+j.origin.tasks[speaker.id]:'',
    j.summary&&j.origin.tasks?'已批准的分工：'+Object.entries(j.origin.tasks).map(([id,t])=>find(id).name+'：'+t).join('；'):'',
    j.supplement?'群主最新补充（优先于原提问）：'+j.supplement:'',
    j.origin.quote?'引用：'+j.origin.quote:'',
    '我的消息：'+j.origin.text,
    find(speaker.id).provider?'':'为客户端解析回复，第一行只写 RT'+code+'，最后一行只写 END'+code+'，中间写正文。两行标记不要加标点或 Markdown。'
  ].filter(Boolean).join('\n\n');
}
function refresh(c){if(current()===c&&screen==='inbox')draw(c);else update()}
function isLive(c,j){return jobs.get(c.id)===j&&!j.stopped}
function setPhase(c,j,s){
  if(!isLive(c,j))return;
  j.phase=s;update();if(current()===c&&screen==='inbox')runPanel(c)
}
// Group preparation never borrows a DM tab. Check the entire recipient list
// before starting the first turn, even if the account overview is green.
const preparing=new Set(),abortedPrep=new Set();
const groupStamp=c=>JSON.stringify([c.epoch,c.ids,c.kind,c.mentions,c.draft,c.quote,c.attachment,c.manual,c.roles,c.tasks,c.shared,c.rounds,c.host,c.autoSummary]);
async function prepareGroupSend(c,ids,opts){
 const stamp=groupStamp(c),origin=opts.origin,oldText=origin?.text;
 const valid=()=>!abortedPrep.has(c.id)&&byId(c.id)===c&&stamp===groupStamp(c)&&!jobs.has(c.id)&&!closingPages&&
   (!origin||c.msgs.includes(origin)&&origin.text===oldText)&&(!opts.foreground||current()===c&&screen==='inbox'&&!$('#popup').open);
 preparing.add(c.id);refresh(c);
 try{
   const missing=()=>ids.filter(id=>!linked.has(slot(c,id)));
   if(missing().length&&batch){
     notice('其他页面仍在加载，本次未发送。请等加载结束后再试。');return false
   }
   if(missing().length&&db.prefs.autoLink){
     const result=await startBatch(batchTargets(missing(),c),{auto:true,name:'本群接入',forChat:c.id});
     if(!result||result.cancelled){notice('已取消接入，本次未发送。');return false}
   }
   if(!valid()){notice('会话或草稿发生变化，本次未发送。');return false}
   for(const id of ids){
     const k=slot(c,id);
     if(!linked.has(k)||apiSlots.has(k))continue;
     try{await page(k,'check')}
     catch(e){
       const s=slots.get(k);
       linked.delete(k);
       if(s){s.issue=e.message;s.status=/登录|验证/.test(e.message)?'待登录或验证':'需重新接入'}
     }
   }
   if(!valid()){notice('会话或草稿发生变化，本次未发送。');return false}
   const absent=missing();
   if(absent.length){
     if((opts.kind||c.kind)==='parallel'&&absent.length<ids.length)return true;
     if(current()===c&&screen==='inbox'&&!$('#popup').open)connectGroup(c,absent);
     else notice(nameOf(c)+' 未发送，请先接入本群成员。');
     return false
   }
   return true
 }finally{abortedPrep.delete(c.id);preparing.delete(c.id);if(byId(c.id)===c)refresh(c)}
}
async function sendDraft(c){
  const job=jobs.get(c.id);
  if(job&&canAddNote(c,job)){
    const note=c.draft.trim();
    if(!note)return $('#draft')?.focus();
    if(c.attachment||c.quote||c.mentions?.length||note.includes('@'))return notice('补充内容会交给后续发言者，只支持纯文字。');
    job.supplement=note;
    message(c,'me',note,{status:'群主补充 · 继续后供后续发言者参考'});
    c.draft='';$('#draft').value='';await write();refresh(c);return
  }
  if(job)return notice('当前正在接力，请先停止或等本次完成。');
  const text=c.draft.trim();
  if(!text&&!c.attachment)return $('#draft')?.focus();
  const stamp=groupStamp(c);
  const opt={quote:c.quote||'',attachment:c.attachment,foreground:true};
  const done=await sendText(c,text||'请查看这个附件。',opt);
  if(done&&stamp===groupStamp(c)){
    c.draft='';delete c.quote;delete c.attachment;c.mentions=[];
    if(current()===c&&$('#draft')){$('#draft').value='';$('#draft').style.height='';$('#draft').focus();chips(c)}
    await write();update()
  }
}
async function sendText(c,text,opts={}){
  if(closingPages)return false;
  // No artificial attachment-only prompt or scheduled first send may allocate a side chat.
  // Return before creating the local send record, so the actual draft/file stays intact.
  if(typeof private403PendingAllocation==='function'&&private403PendingAllocation(c)&&(opts.attachment||opts.when)){
    notice('此独立侧聊尚未分配官网会话编号。请先发送一条不含附件的实际文字；本次文字和附件均保留，编号确认后可以正常发送附件或定时消息。');return false;
  }
  if(typeof privateSessionBusy==='function'&&privateSessionBusy()&&c.ids.includes(privateSessionPending.accountId)){notice('该账号正在新建独立会话，请稍候或取消。草稿仍保留。');return false}
  if(jobs.has(c.id)||preparing.has(c.id)||checking.has(c.id)){notice('该会话有任务进行中');return false}
  if(lockedGroup(c)){notice('请先添加群成员。');return false}
  const plan=opts.plan||(c.group?route(c,text,opts):[c.ids[0]]);
  if(!plan?.length)return false;
  if((opts.kind||c.kind)==='command'&&(c.manual||opts.attachment||opts.when)){
    notice('指挥官需要当场确认分工，请在自动模式下直接发送文字。');return false
  }
  if(plan.some(id=>!c.ids.includes(id)))throw Error('收件人不属于该会话');
  const recipients=Array.from(new Set(plan));
  if(!opts.local&&!c.manual&&recipients.some(id=>find(id).provider)){
    if(opts.attachment||opts.when){notice('外部成员仅支持即时文字请求。可先在文件页解析为文字。');return false}
    if(recipients.some(id=>find(id).provider&&!configured.has(id))){notice('外部成员未配置，请在账号管理中配置后发送。');return false}
  }
  const missing=recipients.filter(id=>!linked.has(slot(c,id)));
  if(c.group&&!c.manual&&!opts.local&&!opts.when){
    if(!await prepareGroupSend(c,recipients,opts))return false;
  }else if(missing.length&&!c.manual&&!opts.local&&!opts.when){
    notice('请先接入 '+missing.map(id=>find(id).name).join('、')+'，草稿已保留。');
    await connect(c);return false
  }
  if(opts.attachment&&!opts.local&&typeof confirmFile==='function'&&!confirmFile(c,recipients,opts.attachment))return false;
  if(opts.origin?.attachment&&!opts.attachment)throw Error('请重新选择附件。');
  const scopeChoice=typeof project32Capture==='function'?project32Capture(c,recipients,opts):{ok:true,scope:null};
  if(!scopeChoice.ok)return false;
  const p=opts.origin||message(c,'me',text,{targets:recipients,quote:opts.quote,attachment:opts.attachment,status:opts.local?'待发送':'等待发送'});
  if(opts.local){p.pending=true;refresh(c);await write();return true}
  const j={origin:p,plan:plan.slice(),pos:0,phase:'准备中',kind:opts.kind||c.kind,manual:c.manual,summary:!!opts.summary,
    replace:opts.replace,recover:!!opts.recover,stopped:false,busy:false,paused:false,waiting:false,allowed:recipients,start:Date.now(),when:opts.when};
  if(scopeChoice.scope)j.project32Scope=scopeChoice.scope;
  if(opts.relax&&c.group&&!scopeChoice.scope)j.allowed=c.ids.slice();
  if(!opts.replace&&!opts.recover&&['only','parallel'].includes(opts.kind)&&c.group)p.addressed=recipients.map(id=>find(id).name);
  if(!opts.replace&&!opts.recover){p.targets=recipients;p.needsTarget=false}
  {
    p.delivery??={};
    for(const id of recipients)p.delivery[id]='排队中';
    p.partial=false
  }
  p.pending=false;p.failed=false;p.status='等待发送';jobs.set(c.id,j);
  try{
    const run=typeof runtime31Start==='function'?runtime31Start(c,j):null;
    if(scopeChoice.scope)project32Bind(c,p,run,scopeChoice.scope);
    await write();if(scopeChoice.scope)project32Consume(c,scopeChoice.scope);
    await call('busy',{value:'1'})
  }catch(e){jobs.delete(c.id);throw e}
  j.deadline=setTimeout(()=>{if(isLive(c,j))endRun(c,'已到时间上限')},1800000+Math.max(0,(j.when||0)-Date.now()));
  refresh(c);
  if(j.when)scheduleTurn(c,j);else pump(c,j);return true;
}
async function recordAnswer(c,j,text,manual=false,code=j.stepCode??null){
  const id=j.plan[j.pos],speaker=member(c,id);
  if(j.replace){let old=c.msgs.find(p=>p.id===j.replace);if(old)old.replaced=true}
  const p=message(c,id,text,{name:speaker.name,role:speaker.role,batch:j.origin.id,
    ...(manual?{manualEvidence:{code,at:Date.now()},status:deliveryUnknown(j.origin,id)?'手动录入 · 送达未知':'手动录入'}:{turn:markReceived(j.origin,id,code),status:''}),
    summary:j.summary,...(typeof project32ReplyMeta==='function'?project32ReplyMeta(c,j.origin,code):{})});
  if(manual){
    // A pasted answer is human evidence, never a machine-confirmed receipt.
    j.origin.delivery??={};j.origin.delivery[id]=deliveryUnknown(j.origin,id)?'手动录入 · 送达未知':'手动录入';
    if(code)previews.delete(code)
  }
  if(typeof runtime31Receive==='function')runtime31Receive(c,j,id,code,p.id,manual);
  if(c.group){if(typeof advance==='function')advance(c,j,p)}
  if(j.kind==='command'&&!j.pos){
    p.stage='分工建议';j.approval=true;j.origin.tasks=suggestTasks(c,text);j.phase='待确认分工'
  }
  j.pos++;j.manualDraft='';j.attempt=false;j.waiting=false;j.error='';j.prompt='';j.origin.status=j.approval?'待确认分工':j.pos<j.plan.length?'等待回复':'已回复';
  if(!manual)db.stats[id]=(db.stats[id]||0)+1;
  const key=slot(c,id);if(slots.has(key))slots.get(key).used=Date.now();
  refresh(c);await write()
}
async function pump(c,j){
  if(!isLive(c,j)||j.busy||j.paused||j.waiting||j.approval)return;
  if(j.kind==='parallel'&&!j.manual)return parallelRun(c,j);
  j.busy=true;
  try{
    while(isLive(c,j)&&j.pos<j.plan.length&&!j.paused){
      if(Date.now()-j.start>1800000)return endRun(c,'到达时间上限');
      const order=j.pos,id=j.plan[order];
      if(typeof project32Allowed==='function'&&!project32Allowed(c,j,id))return endRun(c,'项目引用范围或版本变化，未发送');
      const k=slot(c,id),code=uid();
      try{j.prompt=promptFor(c,j,code)}catch(e){if(String(e.message).startsWith('[DISPATCH_NOT_SENT]'))return endRun(c,'项目引用范围或版本变化，未发送');throw e}      j.stepCode=code;
      j.attempt=false;j.deliveryError='';j.queuedNotSent=false;let actionStarted=false;
      if(typeof runtime31Prepare==='function')runtime31Prepare(c,j,id,code,order);
      if(j.manual||!linked.has(k)){
        j.waiting=true;j.error=j.manual?'手动接力':'需接入 '+find(id).name;
        if(typeof runtime31Fail==='function')runtime31Fail(c,j,id,code,{unknown:false,label:'未发送 · '+j.error});
        break
      }
      try{
        // Save planned step before it can reach the dispatcher.
        await write();
        const text=await dispatchTurn31(c,j,id,k,async(valid)=>{
          actionStarted=true;
          if(j.origin.attachment&&typeof attachToPage==='function')await attachToPage(c,j,k);
          if(!valid())throw Error('[DISPATCH_NOT_SENT] 附件准备后会话已停止、暂停或未接入。');
          return transmit(j,k,j.prompt,code,(s,v)=>reportTurn(c,j,id,code,s,v))
        },()=>{if(isLive(c,j))setPhase(c,j,'排队等待全局许可')});
        if(!isLive(c,j))return;
        if(c.group&&j.pos>0&&j.kind!=='vote'&&c.msgs.some(p=>p.author===id&&p.batch===j.origin.id&&p.text.trim()===text.trim()))throw Error('检测到重复回答，已暂停。');
        await recordAnswer(c,j,text)
      }catch(e){if(!isLive(c,j))return;const failure=deliveryFailure(j.origin,id,code,e);if(typeof runtime31Fail==='function')runtime31Fail(c,j,id,code,failure);j.error=failure.detail;j.deliveryError=failure.label;j.queuedNotSent=!actionStarted&&!j.attempt&&failure.notSent;j.waiting=true;break}
      if(j.approval)break;
      if(j.pos<j.plan.length){setPhase(c,j,'准备下一位');await sleep(mode?20:900)}
    }
  }finally{j.busy=false}
  if(!isLive(c,j))return;
  if(j.approval){refresh(c);if(current()===c&&screen==='inbox'&&!$('#popup').open)approvePlan(c,j);return}
  if(j.pos>=j.plan.length)return endRun(c,'已完成');
  if(j.waiting){
    const id=j.plan[j.pos];
    if(j.deliveryError)j.origin.delivery[id]=j.deliveryError;else if(c.group)j.origin.delivery[id]=(j.attempt?'送达待核对':'未自动发送')+' · '+j.error.slice(0,160);
    j.phase=j.deliveryError?.startsWith('未发送')?'未发送 · 待处理':'待核对';j.origin.status=find(id).name+' · '+j.phase;await write()
  }
  refresh(c)
}
async function endRun(c,reason){
  const j=jobs.get(c.id);if(!j)return;
  for(const q of Object.values(j.origin.receipts||{}))previews.delete(q.code);
  j.stopped=true;if(typeof cancelDispatch31==='function')cancelDispatch31(j);clearInterval(j.timer);clearTimeout(j.deadline);jobs.delete(c.id);
  if(typeof runtime31End==='function')runtime31End(c,j,reason);
  const p=j.origin,answers=c.msgs.filter(x=>x.batch===p.id&&!x.replaced);
  const finished=reason==='已完成',count=answers.length;
  p.failed=count===0;
  const missing=c.group&&p.targets?.some(id=>!answers.some(x=>x.author===id));
  p.partial=!!(count&&missing&&(j.skipped||!finished||j.recover));
  p.status=!finished?reason:!count?'未收到回复':count+' 条回复'+(p.partial?' · 部分成员未回复':j.skipped?' · 有回合已跳过':'');
  if(finished&&!count)notice('未收到回复，请核对网页后再重试。');
  await call('busy',{value:flowBusy31()?'1':'0'});refresh(c);await write()
}
function canAddNote(c,j){
 return !!(c.group&&j?.paused&&!j.waiting&&!j.when&&j.pos+(j.attempt?1:0)<j.plan.length)
}
function canResumeStep31(c,j,id){
 return !!(isLive(c,j)&&j.waiting&&!j.busy&&id===j.plan[j.pos]&&!j.attempt&&!j.manual&&(!j.origin.attachment||j.queuedNotSent))
}
function runPanel(c){
  const box=$('#run'),j=jobs.get(c.id);if(!box)return;
  const adding=canAddNote(c,j);
  $('#send').disabled=preparing.has(c.id)||lockedGroup(c)||!!j&&!adding;
  const send=$('#send'),label=preparing.has(c.id)?'接入中':adding?'补充':'发送';
  send.innerHTML=icon('send')+label;
  send.classList.toggle('studio-ready',label==='发送');send.title=label;send.setAttribute('aria-label',label);
  if(typeof refreshStudioInspector==='function')refreshStudioInspector(c);
  if(preparing.has(c.id)){
    box.hidden=false;box.innerHTML='<div class="row"><span class="fill">正在检查本轮成员的群聊页，消息尚未发送。</span><button id="cancelPrepare" class="warn">取消发送</button></div>';
    act('cancelPrepare',()=>{abortedPrep.add(c.id);if(batch?.forChat===c.id)cancelBatch();notice('已取消本次发送。')});return
  }
  box.hidden=!j;if(!j){box.innerHTML='';return}
  if(j.approval){
    box.innerHTML='<div class="row"><b class="fill">等待你确认分工</b><button class="primary" id="openPlan">查看分工</button><button class="warn" id="stop">停止</button></div>';
    act('openPlan',()=>approvePlan(c,j));act('stop',()=>endRun(c,'已停止'));return
  }
  const id=j.plan[j.pos],m=j.parallel?null:find(id);
  const draft=j.manualDraft||'';
  box.innerHTML=`<div class="flex"><span class="big">${esc(m?.name||'会话')} · ${esc(j.paused?'已暂停':j.phase)}　${j.pos}/${j.plan.length}</span>
   ${j.parallel||j.waiting||j.when?'':`<button class="ghost" id="pause">${j.paused?'继续':'暂停'}</button>`}<button class="warn" id="stop">停止</button></div>${activeDelivery(c,j)}
   ${j.waiting?`<div class="hint">${esc(j.error)}　请先核对发送情况，避免重复发送。</div><div class="flex"><button class="pale" id="showpage">${find(id)?.provider?'接口配置':'查看网页'}</button>
   ${canRead(c,j.origin,id)&&(!j.stepCode||j.origin.receipts?.[id]?.code===j.stepCode)?'<button id="syncLast">找回已有回复</button>':''}<button id="copyPrompt">复制提示词</button>${canResumeStep31(c,j,id)?'<button id="again">'+(j.queuedNotSent?'恢复排队（尚未开始）':'接入后继续')+'</button>':''}${c.group?'<button id="skip">跳过此成员</button>':''}</div>
   <textarea id="manualReply" rows="2" maxlength="6000" placeholder="粘贴网页回复的正文">${esc(draft)}</textarea><button id="accept">记录回复并继续</button>`:''}`;
  if($('#manualReply'))$('#manualReply').oninput=e=>j.manualDraft=e.target.value;
  act('stop',()=>endRun(c,'已停止'));
  act('pause',async()=>{j.paused=!j.paused;if(j.paused&&typeof pauseDispatch31==='function')pauseDispatch31(j);if(typeof runtime31Pause==='function')runtime31Pause(c,j,j.paused);await write();runPanel(c);if(!j.paused)pump(c,j);else if(canAddNote(c,j))notice('可输入补充，点「补充」后再继续。')});
  act('syncLast',()=>findReplies(c,j.origin,id));
  act('showpage',()=>openMember(c,id));act('copyPrompt',async()=>{await call('copy',{text:j.prompt});notice('已复制本轮提示词')});
  act('again',async()=>{if(!canResumeStep31(c,j,id))return notice('当前步骤已变化，不能安全继续。');if(!linked.has(slot(c,id)))return notice('请先接入聊天输入框');j.waiting=false;j.paused=false;if(typeof runtime31Pause==='function')runtime31Pause(c,j,false);await write();pump(c,j)});
  act('skip',async()=>{
    if(!isLive(c,j)||j.busy||!j.waiting||id!==j.plan[j.pos])return;
    if(j.kind==='command')return endRun(c,'指挥任务中止');
    if(j.kind==='review')return endRun(c,'评审中止，前序任务未完成');
    j.skipped=true;j.origin.delivery[id]='已跳过 · '+j.origin.delivery[id];
    if(typeof runtime31Skip==='function')runtime31Skip(c,j,id,j.pos);
    if(j.paused&&typeof runtime31Pause==='function')runtime31Pause(c,j,false);
    j.manualDraft='';j.pos++;j.waiting=j.paused=false;await write();return pump(c,j)
  });
  act('accept',async()=>{const v=$('#manualReply').value.trim();if(!v||j.busy)return;j.busy=true;try{await recordAnswer(c,j,v,true)}finally{j.busy=false}if(j.paused){j.paused=false;if(typeof runtime31Pause==='function')runtime31Pause(c,j,false);await write()}pump(c,j)})
}
function chips(c){
  if(!$('#chips'))return;
  const bits=[['quote',c.quote],['attachment',c.attachment?.name],['mentions',c.mentions?.map(id=>find(id)?.name).join('、')]];
  $('#chips').innerHTML=bits.filter(x=>x[1]).map(([k,v])=>`<button class="pill" data-remove="${k}">${esc(v.slice(0,80))} ${icon('close')}</button>`).join('');
  $$('[data-remove]').forEach(b=>b.onclick=()=>{delete c[b.dataset.remove];chips(c);saveSoon()});
  if(typeof refreshStudioComposerTags==='function')refreshStudioComposerTags(c)
}
