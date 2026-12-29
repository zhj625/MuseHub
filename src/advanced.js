function specialOptions(c,ids){
 $('#specialOpts').innerHTML=`<label>群管理员 · 主持人</label><select id="host">${opt('','默认第一位',c.host)}${ids.map(id=>opt(id,find(id).name,c.host)).join('')}</select>
 <label>本群共享资料</label><textarea id="shared" rows="3" maxlength="5000" placeholder="仅对这个群的本段讨论生效，所有回答者均可见。">${esc(c.shared)}</textarea>
 <label class="member"><input id="autoSummary" type="checkbox" ${c.autoSummary?'checked':''}>轮流或辩论结束后由主持人总结</label>`;
 $('#host').onchange=e=>c.host=e.target.value;$('#shared').oninput=e=>c.shared=e.target.value;
 $('#autoSummary').onchange=e=>c.autoSummary=e.target.checked
}
function hostPlan(c){
 const leader=c.host||c.ids[0],others=c.ids.filter(id=>id!==leader);
 let plan=[leader];
 for(let i=0;i<c.rounds;i++)for(const id of others)plan.push(id,leader);
 return plan
}
function isSummary(c,j){return j.summary||((j.kind==='lead'||c.autoSummary&&['round','debate'].includes(j.kind))&&j.pos===j.plan.length-1)}
function extraInstruction(c,j,m){
 if(isSummary(c,j))return '请总结本群当前讨论中的共识、分歧、具体行动和责任人。只记录实际观点，不臆造一致意见。如有省略的上文请说明。';
 switch(j.kind){
 case 'lead':return m.id===(c.host||c.ids[0])?'你是群管理员。结合前文分配一个具体问题，邀请一位群成员回答。正文最后单独写 NEXT:序号 指定人选。确认讨论已足够时直接给出总结，并在正文最后单独写 DONE。':'请向主持人汇报所分配问题的结论、理由和风险。';
 case 'vote':return '请独立投票，说明理由。在正文最后单独写 VOTE:YES、VOTE:NO 或 VOTE:ABSTAIN 之一。';
 case 'debate':return c.ids.indexOf(m.id)%2?'你是反方，请针对主张中的前提和证据提出反例。':'你是正方，请用依据支持议题中的主张，回应反方。';
 default:return ''
 }
}
function extraAdvance(c,j,p){
 if(isSummary(c,j))p.summary=true;
 if(j.kind==='lead'&&p.author===(c.host||c.ids[0])&&/\nDONE$/i.test(p.text.trim())){
   p.summary=true;p.text=p.text.trim().replace(/\nDONE$/i,'');j.plan.length=j.pos+1
 }
 if(j.kind==='vote'){
  const votes=[...p.text.matchAll(/^VOTE[:：]\s*(YES|NO|ABSTAIN)\s*$/gmi)];
  p.vote=votes.length===1?votes[0][1].toUpperCase():'OTHER';
  if(j.pos===j.plan.length-1){
   const ps=c.msgs.filter(v=>v.vote&&v.batch===j.origin.id);
   const n=k=>ps.filter(v=>v.vote===k).length;
   message(c,'sys',`投票结果　赞成 ${n('YES')}　反对 ${n('NO')}　弃权 ${n('ABSTAIN')}　未识别 ${n('OTHER')}`)
  }
 }
}
async function summarize(c){
 if(lockedGroup(c))return notice('请先添加群成员。');
 if(!c.msgs.some(p=>p.epoch===c.epoch&&p.author!=='sys'&&!p.failed))return notice('当前讨论还没有可总结的内容。');
 const leader=c.host||c.ids[0];
 await sendText(c,'请总结当前群聊，整理共识、分歧和接下来的行动。',{summary:true,kind:'summary',plan:[leader]})
}
function graph(c){
 const posts=c.msgs.filter(p=>!['me','sys'].includes(p.author)&&p.epoch===c.epoch);
 const pairs=new Map();
 for(let i=1;i<posts.length;i++){
  const a=posts[i-1],b=posts[i];
  if(a.batch!==b.batch||a.author===b.author||a.vote||b.vote)continue;
  const label=(a.name||find(a.author).name)+' → '+(b.name||find(b.author).name);
  pairs.set(label,(pairs.get(label)||0)+1)
 }
 const max=Math.max(1,...pairs.values());
 modal('通信与进度',`<div class="box">${c.ids.map(id=>esc(find(id).name)+'　'+posts.filter(x=>x.author===id).length+' 条发言').join('\n')}</div>
 <h3 style="margin-top:16px">连续发言方向</h3><small>基于本段的实际发言顺序，含手动录入。</small>
 ${[...pairs].map(([t,n])=>`<div class="row" style="margin-top:12px"><b class="fill">${esc(t)}</b>${n} 次</div><div style="height:7px;background:#e9e9f4;border-radius:7px"><div style="background:#7867da;border-radius:7px;height:100%;width:${n*100/max}%"></div></div>`).join('')||'<p class="hint">暂无连续发言。</p>'}`)
}
function planMessage(c){
 if(lockedGroup(c))return error('请先添加群成员。');
 if(jobs.has(c.id))return error('本会话已有进行中的任务。');
 if(c.manual||c.attachment)return error('预约只适用于自动模式的纯文字消息。');
 const dt=new Date(Date.now()+600000),local=new Date(dt-dt.getTimezoneOffset()*60000).toISOString().slice(0,16);
 modal('预约一条消息',`<label>发送到 ${esc(nameOf(c))}</label><textarea id="scheduledText" rows="4" maxlength="5000">${esc(c.draft)}</textarea>
 <label>电脑本地时间</label><input id="scheduleAt" type="datetime-local" value="${local}">
 <p class="hint">参与者：${esc(c.ids.map(x=>find(x).name).join('、'))}。按当前模式选择发言人，不附带草稿中的引用和文件。程序须保持运行，当前网页须接入。超时一分钟或重启不补发。</p>`,btn('setTimer','确认预约',null,'primary'));
 act('setTimer',async()=>{
   const when=new Date($('#scheduleAt').value).getTime(),s=$('#scheduledText').value.trim();
   if(!s||!(when>Date.now()&&when<=Date.now()+86400000))return error('请填写消息并选择未来 24 小时内的时间。');
   const opts={when,ignoreChips:true};const plan=c.group?route(c,s,opts):c.ids;
   if(!plan.length)return error('请在预约文字中 @ 指定有效成员。');
   if(plan.some(id=>!linked.has(slot(c,id))))return error('请先接入参与者的聊天页。');
   closePop();await sendText(c,s,{...opts,plan})
 })
}
function scheduleTurn(c,j){
 j.origin.status='已预约';setPhase(c,j,'预约 '+new Date(j.when).toLocaleString());
 const tick=()=>{
  if(!isLive(c,j))return clearInterval(j.timer);
  const left=j.when-Date.now();if(left>0)return;
  clearInterval(j.timer);
  if(left< -60000)return endRun(c,'已过期，未发送');
  j.when=0;j.start=Date.now();pump(c,j)
 };
 j.timer=setInterval(tick,mode?50:1000);tick()
}
