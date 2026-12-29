// Only round identifiers and state are saved. The streaming preview stays in memory.
const previews=new Map(),checking=new Set();
function reportTurn(c,j,id,code,stage,preview){
 if(typeof runtime31Phase==='function')runtime31Phase(c,j,id,code,stage);
 const p=j.origin;
 p.delivery??={};p.delivery[id]=stage;
 if(stage==='正在发送'){
   p.receipts??={};
   // A deliberate retry must not erase the previous attempt's receipt.
   if(p.receipts[id]){
     p.receiptHistory??={};(p.receiptHistory[id]??=[]).push({...p.receipts[id]})
   }
   p.receipts[id]={code,slot:slot(c,id),at:Date.now(),outcome:'unknown'};
   p.status='发送中';j.attempt=true
 }
 if(stage==='等待回复')p.status='等待回复';
 if(preview)previews.set(code,preview);
 if(isLive(c,j))setPhase(c,j,stage)
}
// A legacy receipt without an explicit outcome is conservatively unknown.
function deliveryUnknown(p,id){
 const receipts=[p.receipts?.[id],...(p.receiptHistory?.[id]||[])].filter(Boolean);
 return receipts.some(q=>!q.done&&q.outcome!=='not_sent')||/送达.{0,4}(未知|待核对|不确定)/.test(p.delivery?.[id]||'')
}
function deliveryFailure(p,id,code,error){
 const q=p.receipts?.[id],detail=String(error?.message||error||'');
 const notSent=/^\[(?:PROVIDER|DISPATCH)_NOT_SENT\]/.test(detail);
 const clean=detail.replace(/^\[(?:PROVIDER_(?:NOT_SENT|DELIVERY_UNKNOWN)|DISPATCH_NOT_SENT)\]\s*/, '');
 const attempted=!!q&&q.code===code,confirmed=attempted&&q.done;
 if(attempted&&!confirmed)q.outcome=notSent?'not_sent':'unknown';
 return {label:(confirmed?'已收到 · 记录异常':notSent?'未发送':attempted?'送达未知 · 待核对':'未发送')+' · '+clean.slice(0,128),detail:clean,unknown:attempted&&!confirmed&&!notSent,notSent:notSent&&!confirmed}
}
function activeDelivery(c,j){
 return [...new Set(j.plan)].map(id=>{
   const p=j.origin,q=p.receipts?.[id],s=p.delivery?.[id]||'排队中';
   const v=q&&previews.get(q.code);
   return '<div class="turnLine"><b>'+esc(find(id)?.name)+'</b><span>'+esc(s)+'</span></div>'+
      (v?'<div class="liveText">'+esc(v)+'</div>':'')
 }).join('')
}
function canRead(c,p,id,index){
 const q=p.receipts?.[id];
 return !!(!find(id)?.provider&&q&&q.outcome!=='not_sent'&&p.epoch===c.epoch&&c.ids.includes(id)&&slot(c,id)===q.slot&&!q.done&&
   !((index?deliveryRenderTurnSeen(c,q.code,index):null)??c.msgs.some(m=>m.turn===q.code)))
}
function markReceived(p,id,code=undefined){
 const q=p.receipts?.[id];const matched=q&&(code===undefined||q.code===code);if(matched){q.done=true;q.outcome='received';previews.delete(q.code)}
 p.delivery??={};p.delivery[id]='已回复';
 return matched?q.code:undefined
}
function readControls(c,p,index){
 if(p.author!=='me'||jobs.has(c.id)||preparing.has(c.id))return '';
 const ids=c.ids.filter(id=>canRead(c,p,id,index));
 if(!ids.length)return '';
 return '<button class="pale findReply" data-find-reply="'+esc(p.id)+'">找回已有回复</button>'
}
// A human-entered answer is separate evidence until the exact machine round
// can be recovered. Matching text gets the official turn, not a duplicate post.
function recoveredAnswer31(c,p,id,q,text){
 const norm=s=>String(s??'').replace(/\r\n/g,'\n').trim();
 const manual=c.msgs.filter(m=>m.batch===p.id&&m.author===id&&!m.replaced&&m.epoch===p.epoch&&m.manualEvidence?.code===q.code);
 const same=manual.find(m=>norm(m.text)===norm(text));
 const turn=markReceived(p,id,q.code);
 if(same){
   same.turn=turn;same.manualEvidence.verified=true;same.status='手动录入 · 已找回核对';
    if(typeof project32StampReply==='function')project32StampReply(c,same,p,q.code);
   return same
 }
 for(const m of manual){m.manualEvidence.different=true;m.status='手动录入 · 与找回正文不同'}
 const who=member(c,id);
 return message(c,id,text,{name:who.name,role:who.role,batch:p.id,turn,status:manual.length?'已找回 · 与手工正文不同':'已找回',...(typeof project32ReplyMeta==='function'?project32ReplyMeta(c,p,q.code):{})})
}
async function findReplies(c,p,only=null,silent=false){
 if(typeof privateSessionBusy==='function'&&privateSessionBusy()&&c.ids.includes(privateSessionPending.accountId)){if(!silent)notice('该账号正在新建独立会话，请稍候再核对原回复。');return 0}
 if(!p||checking.has(c.id)||preparing.has(c.id)||!c.msgs.includes(p))return 0;
 const j=jobs.get(c.id);
 if(j&&!(j.waiting&&!j.busy&&j.origin===p&&j.plan[j.pos]===only))return 0;
 checking.add(c.id);let count=0;
 try{
  for(const id of only?[only]:c.ids){
   if(!canRead(c,p,id))continue;
   const q=p.receipts[id];
   if(j&&j.stepCode&&q.code!==j.stepCode)continue;
   let r;
   try{r=await (typeof adapter33ReadBack==='function'?adapter33ReadBack(c,p,id,q):call('checkReply',{id:q.slot,profile:id,code:q.code}))}catch{continue}
   if(!r?.text||byId(c.id)!==c||!c.msgs.includes(p)||!canRead(c,p,id)||p.receipts[id]!==q||jobs.get(c.id)!==j)continue;
   if(j){
    if(!j.waiting||j.plan[j.pos]!==id||j.busy)continue;
    j.busy=true;try{await recordAnswer(c,j,r.text,false,q.code)}finally{j.busy=false}
    count++;if(j.paused){j.paused=false;if(typeof runtime31Pause==='function')runtime31Pause(c,j,false);await write()}pump(c,j)
   }else{
    const reply=recoveredAnswer31(c,p,id,q,r.text);
    if(typeof runtime31Recovered==='function')runtime31Recovered(c,p,id,q.code,reply.id);
    db.stats[id]=(db.stats[id]||0)+1;count++
   }
  }
  if(count&&!j){
   const answers=c.msgs.filter(m=>m.batch===p.id&&!m.replaced);
   p.failed=false;p.partial=p.targets?.some(id=>!answers.some(m=>m.author===id));
   p.status=answers.length+' 条回复'+(p.partial?' · 部分成员未回复':'');
   await write();refresh(c)
  }
  if(!silent)notice(count?'已找回 '+count+' 条回复':'未匹配到本轮完整回复。请打开原聊天页核对，未重发。');
  return count
 }finally{checking.delete(c.id)}
}
function diagnoseData(c){
 return c.ids.map((id,i)=>{
   const k=slot(c,id),s=slots.get(k),last=c.msgs.findLast(m=>m.author==='me'&&m.targets?.includes(id)&&m.epoch===c.epoch);
   const seen=!!last&&c.msgs.some(x=>x.batch===last.id&&x.author===id&&!x.replaced);
   return {member:i+1,page:find(id).provider?'外部接口':opens.has(k)?'已打开':'未打开',login:find(id).provider?'不适用':s?.status==='待登录或验证'?'需验证':'未独立确认',
     direct:linked.has(id),here:linked.has(k),attempt:last?.receipts?.[id]?'已尝试':'无可核对记录',reply:seen?(last&&deliveryUnknown(last,id)?'有记录 · 送达待核对':'有记录'):last?'未收到':'暂无记录'}
 })
}
function diagnostics(c){
 const rows=diagnoseData(c);
 modal('连接诊断','<p class="hint">仅检查此会话。能识别输入框不保证官网已接收消息，检测不会代发消息。</p>'+
 rows.map((r,i)=>'<div class="record"><b>'+esc(find(c.ids[i]).name)+'</b><p>页面'+r.page+' · 登录'+r.login+' · 私聊'+(r.direct?'已接入':'未接入')+'</p><p>本会话'+(r.here?'已接入':'未接入')+' · 最近发送'+r.attempt+' · '+r.reply+'</p><small>'+esc(connectionNote(c,c.ids[i]))+'</small> <button class="pale" data-visit="'+i+'">'+(find(c.ids[i]).provider?'配置接口':'查看网页')+'</button></div>').join(''),
 btn('exportDiag','导出脱敏报告',null,'border')+btn('recheck','重新检测',null,'primary'));
 $$('[data-visit]').forEach(b=>b.onclick=()=>{closePop();openMember(c,c.ids[+b.dataset.visit])});
 act('exportDiag',()=>call('export',{text:'# MuseHub 连接诊断\n\n'+JSON.stringify(rows,null,2)}));
 act('recheck',async()=>{
   if(jobs.has(c.id)||preparing.has(c.id))return error('正在处理任务，请稍后再检测。');
   for(const id of c.ids){const k=slot(c,id),s=slots.get(k);if(s&&linked.has(k))try{await page(k,'check');s.issue=''}catch(e){s.issue=e.message;if(!/草稿/.test(e.message)){linked.delete(k);s.status='需重新接入'}}}
   if($('#recheck'))diagnostics(c);update()
 })
}
