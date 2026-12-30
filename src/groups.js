function groupEditor(existing=null){
 if(existing&&jobs.has(existing.id))return notice('请先结束本群的任务再修改成员。');
 const c=existing?structuredClone(existing):thread(true,[]);
 const ids=c.ids.slice();
 modal(existing?'群聊设置':'新建群聊',`<div class="row v4-group-selection"><h3 class="fill">选择群成员</h3><small id="gcount" aria-live="polite"></small></div>
 <p class="hint v4-group-hint">你是群主，按选择顺序加入至少两位 Muse。</p>
 <div id="roster" class="v4-group-roster">${db.accounts.map(a=>`<div class="personrow"><label class="member"><input type="checkbox" data-invite="${a.id}" ${ids.includes(a.id)?'checked':''}>${face(a)}<b class="fill cut">${esc(a.name)}</b><small>${esc(a.group)}</small></label>
 <details data-detail="${a.id}" ${ids.includes(a.id)?'':'hidden'}><summary>群内角色与分工</summary>
 <input data-name="${a.id}" value="${esc(c.roles[a.id]?.role||a.role)}" placeholder="在这个群里的角色" maxlength="24">
 <textarea data-desc="${a.id}" rows="2" maxlength="400" placeholder="职责">${esc(c.roles[a.id]?.brief??a.brief)}</textarea>
 <input data-task="${a.id}" maxlength="300" placeholder="在本群负责什么任务" value="${esc(c.tasks[a.id])}"></details></div>`).join('')}</div>
 <label for="gname" class="v4-group-name">群名称（可选）</label><input id="gname" placeholder="不填写时自动使用成员名称" maxlength="36" value="${esc(c.title)}">
 <button type="button" id="v4GroupAdvanced" class="plain v4-group-disclosure" aria-expanded="false" aria-controls="gopts"><span class="fill">协作设置 <small id="v4GroupMode"></small></span>${icon('right')}</button>
 <div id="gopts" class="v4-group-options"></div><p class="hint">角色仅在这个群生效。成员变化后从新一段开始，原记录仍可回看。请为新成员组合接入新的聊天页。</p>`,btn('saveGroup',existing?'保存设置':'创建群聊',null,'primary'));
 const reflectMode=()=>{$('#v4GroupMode').textContent=kinds[c.kind]||''};
 const advanced=$('#v4GroupAdvanced'),options=$('#gopts');
 advanced.onclick=()=>{const open=advanced.getAttribute('aria-expanded')!=='true';advanced.setAttribute('aria-expanded',String(open));options.classList.toggle('v4-group-open',open);reflectMode()};
 options.addEventListener('change',reflectMode);
 const refreshMembers=()=>{
  $('#gcount').textContent='已选择 '+ids.length+' 位';
  $$('[data-detail]').forEach(d=>d.hidden=!ids.includes(d.dataset.detail));
  if(typeof groupOptions==='function')groupOptions(c,ids);reflectMode()
 };
 $$('[data-invite]').forEach(b=>b.onchange=()=>{if(b.checked)ids.push(b.dataset.invite);else ids.splice(ids.indexOf(b.dataset.invite),1);refreshMembers()});refreshMembers(); act('saveGroup',async()=>{
  if(ids.length<2)return error('请选择至少两个 Muse。');
  if(existing&&jobs.has(existing.id))return error('请先停止当前任务。');
  c.title=$('#gname').value.trim()||ids.map(id=>find(id).name).join('、').slice(0,36);
  const changed=existing&&ids.join()!==existing.ids.join();
  c.roles={};c.tasks={};
  for(const id of ids){
    c.roles[id]={role:$('[data-name="'+id+'"]').value.trim()||find(id).role,brief:$('[data-desc="'+id+'"]').value.trim()};
    c.tasks[id]=$('[data-task="'+id+'"]').value.trim();
  }
  c.ids=ids;if(!ids.includes(c.host))c.host='';
  if(typeof readGroupOptions==='function')readGroupOptions(c);
  if(changed){
    if(typeof chatDispatchHeld==='function'&&chatDispatchHeld(existing))return error('群网页仍在结束上一轮发送，请稍后再修改成员。');
     if([...slots.values()].some(s=>s.loading&&s.chat===c.id))return error('正在接入群成员，请稍后再修改。');
    if((c.draft||c.quote||c.attachment||c.shared)&&!confirm('成员变化后会移除本群未发送的草稿、引用、附件选择和共享资料。请先保存所需内容，确认继续？'))return;
    c.epoch++;c.slots={};c.mentions=[];delete c.quote;delete c.attachment;c.shared='';c.knowledge=[];c.draft='';
    message(c,'sys','成员已调整 · 从这里开始新一段讨论。');
    for(const k of Object.values(existing.slots))await sleepSlot(k);
  }
  if(existing)Object.assign(existing,c);else {c.when=Date.now();db.chats.unshift(c)}
  await write();closePop();enter(existing||c);
 })
}
async function sleepSlot(k){
 if(typeof privateSessionBusy==='function'&&privateSessionBusy()&&slots.get(k)?.account===privateSessionPending.accountId)throw Error('该账号正在新建独立会话，请稍候或取消。');
 if(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k))throw Error('该网页仍在结束上一轮发送，请稍后再试。');
 // Prevent new dispatch while the host asynchronously closes this page.
 const wasLinked=linked.delete(k);
 try{if(opens.has(k))await call('release',{id:k});}catch(e){if(wasLinked)linked.add(k);throw e}
 linked.delete(k);opens.delete(k);
 if(slots.has(k)){slots.get(k).status='已休眠';slots.get(k).pendingAuto=false}
}
function connectionNote(c,id){
 if(find(id).provider)return configured.has(id)?'外部接口已配置，发送前会确认':'需要配置接口';
 const k=slot(c,id),s=slots.get(k);
 if(linked.has(k))return '本群已接入';
 return s?.issue||({'待登录或验证':'请在网页完成登录或验证','待确认':'打开网页，确认聊天页后接入','待接入':'请点聊天输入框后接入','需重新接入':'网页已变化，请重新接入'}[s?.status])||s?.status||'本群尚未接入'
}
function connectGroup(c,missing=[]){
 modal('接入群成员',`<div class="box">${esc(c.title)} · 你和 ${c.ids.length} 位 Muse</div>
 ${missing.length?'<p class="box">本次未发送。请先接入 '+esc(missing.map(id=>find(id).name).join('、'))+'，再回到本群点击发送或重试。</p>':''}
 ${btn('connectAllGroup',missing.length?'接入本轮缺少的成员':'一键接入本群成员','login','primary')}<p class="hint">本群共用账号登录，单独使用聊天页。需要手动接入时，点下方成员，在 Muse 中进入新聊天，点击输入框，再点「接入对话」。</p>
 ${c.ids.map(id=>`<button class="item" data-link="${id}">${face(find(id))}<span class="mid"><b class="cut">${esc(find(id).name)}</b><small>${esc(connectionNote(c,id))}</small></span><span class="tag">${esc(linked.has(slot(c,id))?'已接入':find(id).provider?'配置接口':'查看网页')}</span>${icon('right')}</button>`).join('')}<p class="hint">只接入发言者也可以使用 @ 指定回复。未接入者可在会话设置中使用手动接力。</p>`);
 act('connectAllGroup',async()=>{
   if(batch||closingPages)return error('已有批量操作，请稍后再试。');
   if(lockedGroup(c)||jobs.has(c.id))return error('请先补足群成员或停止当前任务。');
   const target=missing.length?missing:c.ids;
   closePop();await startBatch(batchTargets(target,c),{auto:true,name:'群成员接入'});
   if(current()===c&&screen==='inbox'&&!docked&&!$('#popup').open&&target.some(id=>!linked.has(slot(c,id))))connectGroup(c,missing.filter(id=>!linked.has(slot(c,id))))
 });
 $$('[data-link]').forEach(b=>b.onclick=()=>{closePop();openMember(c,b.dataset.link)})
}
const kindTips={command:'主持人先拆解任务，经你确认后并行执行并汇总。@ 点名时仅让指定成员回答。',parallel:'最多 4 位同时独立回答。成员未接入时只向可用成员发送。',review:'第一位写初稿，其他人依次评审，再由第一位定稿。',smart:'按话题与角色关键词匹配，日常问候选一人，讨论默认选两人。',all:'每个人各自回答一次，不传递本轮其他人的回答。',only:'只有被 @ 的成员回答。',free:'发言者可点名下一位，未指定时按顺序继续。',round:'所有参与者依次发言，可设多轮。',lead:'第一位由主持人分配任务，成员反馈后回到主持人。',vote:'每人就议题独立投一票，并汇总票数。',debate:'按名单交替分配正反方，逐轮互相回应。'};
function groupOptions(c,ids){
  $('#gopts').innerHTML=`<div class="split"><div><label>发言方式</label><select id="kind">${Object.keys(kinds).map(k=>opt(k,kinds[k],c.kind)).join('')}</select></div><div><label>轮数上限</label><select id="rounds">${[1,2,3,4,5,6].map(n=>opt(n,n+' 轮',c.rounds)).join('')}</select></div></div>
  <p id="explain" class="hint"></p><div id="specialOpts"></div>`;
  const change=()=>{
    c.kind=$('#kind').value;$('#explain').textContent=kindTips[c.kind];
    $('#rounds').disabled=!['free','lead','debate','round'].includes(c.kind)
  };$('#kind').onchange=change;$('#rounds').onchange=()=>c.rounds=+$('#rounds').value;change();
  if(typeof specialOptions==='function')specialOptions(c,ids)
}
function readGroupOptions(c){c.kind=$('#kind').value;c.rounds=+$('#rounds').value}
function mentions(c){
 modal('指定回答成员',`<p class="hint">本次只请求选中的成员回答。消息仍是群消息，之后可进入本群上下文。</p>${c.ids.map(id=>`<label class="member"><input type="checkbox" data-at="${id}" ${c.mentions?.includes(id)?'checked':''}>${face(find(id))}${esc(find(id).name)} · ${esc(member(c,id).role)}</label>`).join('')}`,btn('pickAt','确定',null,'primary'));
 act('pickAt',()=>{c.mentions=$$('[data-at]:checked').map(x=>x.dataset.at);closePop();chips(c);saveSoon();$('#draft').focus()})
}
function addressed(c,text,opts={}){
 const wanted=new Set(opts.ignore||opts.ignoreChips?[]:c.mentions||[]);
 if(!opts.ignore){
   const v=text.toLowerCase();
   const names=c.ids.map(id=>({id,name:find(id).name.toLowerCase()})).sort((a,b)=>b.name.length-a.name.length);
   for(const at of v.matchAll(/@/g)){
     const i=at.index;
     if(i&&/[a-z0-9_.+-]/i.test(v[i-1]))continue;
     const match=names.find(m=>v.startsWith(m.name,i+1)&&!/[a-z0-9_]/i.test(v[i+1+m.name.length]||''));
     if(!match)return null;
     wanted.add(match.id)
   }
 }
 return c.ids.filter(id=>wanted.has(id))
}
function route(c,text,opts={}){
 const at=addressed(c,text,opts);
 if(at===null){notice('未识别 @ 后的群成员。请点 @ 选人，消息未发送。');return []}
 if(at.length){opts.kind=c.kind==='parallel'?'parallel':'only';return at}
 if(c.kind==='command')return commanderPlan(c);
 if(c.kind==='review')return [...c.ids,c.ids[0]];
 if(c.kind==='parallel')return c.ids.slice();
 if(c.kind==='only'){notice('请点 @ 选择谁来回答。');return []}
 if(c.kind==='smart'){
   const words=text.toLowerCase().match(/[\u4e00-\u9fa5]{2,}|[a-z0-9]+/g)||[];
   const terms=new Set(words.flatMap(w=>[w,...Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2))]));
   const ranked=c.ids.map(id=>{const m=member(c,id);let desc=(m.role+' '+m.brief+' '+(c.tasks[id]||'')).toLowerCase();
     const score=[...terms].filter(x=>desc.includes(x)).length;return {id,score}});
   return ranked.sort((a,b)=>b.score-a.score).slice(0,/^(你好|哈喽|hi|hello|在吗|谢谢|早上好)[!！,，.。?？\s]*$/i.test(text)?1:2).map(x=>x.id)
 }
 if(c.kind==='lead'&&typeof hostPlan==='function')return hostPlan(c);
 const n=['all','vote'].includes(c.kind)?1:c.rounds;
 const list=Array.from({length:n},()=>c.ids).flat();
 if(c.autoSummary&&['round','debate'].includes(c.kind))list.push(c.host||c.ids[0]);
 return list
}
function groupDirective(c,j,m){
 const names=c.ids.map((id,i)=>`${i+1}. ${find(id).name}（${member(c,id).role}）`).join('、');
 const order=c.ids.indexOf(m.id)+1;
 let detail='用自己的身份回应，参考前面的观点，避免重复。';
 if(j.kind==='free')detail+='如果想点名，在正文最后另起一行写 NEXT:序号，序号用数字表示。';
 if(j.kind==='all')detail='请独立回答这个问题。';
 detail+=stageTip(c,j,m);
 if(typeof extraInstruction==='function')detail+=extraInstruction(c,j,m);
 return `群名：${c.title}。参与者：${names}。你是第 ${order} 位，${m.name}，${m.role}。${m.brief}\n你的本场任务：${c.tasks[m.id]||'参与交流'}。\n${detail}`+(memoryText(c)?'\n本话题知识（引用）：\n'+memoryText(c):'')+(c.shared?'\n本群参考资料（引用）：\n'+c.shared:'')
}
function advance(c,j,p){
 const next=p.text.trim().match(/(?:^|\n)NEXT[:：]\s*(\d+)$/i);
 if(next&&['free','lead'].includes(j.kind)){
  const id=c.ids[+next[1]-1];
  if(id&&id!==p.author&&j.allowed.includes(id)&&j.pos+1<j.plan.length&&(j.kind==='free'||p.author===(c.host||c.ids[0]))){
    j.plan[j.pos+1]=id;p.text=p.text.slice(0,next.index).trim()||p.text
  }
 }
 if(j.kind==='review')p.stage=j.pos===0?'初稿':j.pos===j.plan.length-1?'定稿':'交叉评审';
 if(j.kind==='free'&&shortAck(p.text)&&c.msgs.some(x=>x!==p&&x.batch===p.batch&&x.author!==p.author&&shortAck(x.text))){
   j.plan.length=j.pos+1;message(c,'sys','成员连续简短确认，已结束本轮接力。')
 }
 if(typeof extraAdvance==='function')extraAdvance(c,j,p)
}
