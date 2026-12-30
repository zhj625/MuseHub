function privateRemovalBusy(){return typeof privateSessionBusy==='function'&&privateSessionBusy()}
function lockedGroup(c){return c?.group&&c.ids.length<2}
function firstVisible(){
 return db.chats.find(c=>c.id===db.last&&!c.hidden)?.id||db.chats.find(c=>!c.hidden)?.id||''
}
function confirmRemoval(title,body,action,fn,buttonId='confirmRemove'){
 modal(title,body,btn(buttonId,action,'trash','warn border'));
 const popup=$('#popup');
 act(buttonId,async()=>{
   const button=$('#'+buttonId),cancel=$('#dismiss');if(button.disabled)return;
   const prevent=e=>e.preventDefault();popup.addEventListener('cancel',prevent);
   button.disabled=cancel.disabled=true;
   try{await fn()}finally{popup.removeEventListener('cancel',prevent);button.disabled=cancel.disabled=false}
 });
 $('#dismiss').focus()
}
// Only swap the affected collections. Unrelated conversations can keep receiving answers.
async function commitChange(delta,after){
 const prev={...db},selected=activeId;
 Object.assign(db,delta);
 if(!current()||current().hidden)activeId=db.last=firstVisible();
 try{await write()}catch(e){Object.assign(db,prev);activeId=selected;throw e}
 closePop();after()
}
function chatDispatchHeld(c){
  if(!c||typeof dispatch31Holding!=='function')return false;
  const keys=c.group?Object.values(c.slots||{}):[c.privateSession===true?c.id:c.ids[0]];
  return keys.some(k=>dispatch31Holding(null,k))||[...slots].some(([k,s])=>s.chat===c.id&&dispatch31Holding(null,k))
}
async function releaseChats(chats){
 if(privateRemovalBusy())throw Error('正在新建独立私聊，请等接入事务结束。');
 const ids=new Set(chats.filter(Boolean).map(c=>c.id));
 if(closingPages||[...slots.values()].some(s=>s.loading&&ids.has(s.chat)))throw Error('网页正在加载或关闭，请稍后再试。');
 if(chats.some(c=>c&&jobs.has(c.id)))throw Error('请先停止关联会话的发送、接力或预约。');
 if(chats.some(chatDispatchHeld))throw Error('关联网页仍在结束上一轮发送，请稍后再试。');
 for(const [k,s] of [...slots]){
   if(!ids.has(s.chat))continue;
   if(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k))throw Error('关联网页仍在结束上一轮发送，请稍后再试。');
    await sleepSlot(k);slots.delete(k)
 }
}
function deleteAccount(m){
 if(privateRemovalBusy())return error('正在新建独立私聊，请稍后再删除账号。');
 if(!m||!find(m.id))return;
 const id=m.id,dm=typeof privateMain==='function'?privateMain(db,id):direct(id);
 const children=db.chats.filter(c=>c.privateSession===true&&c.ids[0]===id);
 const groups=db.chats.filter(c=>c.group&&c.ids.includes(id));
 const affected=[dm,...children,...groups].filter(Boolean);
 if(affected.some(c=>jobs.has(c.id)))return error('该账号所在的会话有未完成的任务或预约，请先停止。');
 if((typeof dispatch31Holding==='function'&&dispatch31Holding(id,null))||affected.some(chatDispatchHeld))return error('该账号关联网页仍在结束上一轮发送，请稍后再试。');
 confirmRemoval('删除账号「'+m.name+'」？',`<p>账号、主私聊和所有独立私聊将移到「账号 → 已删除账号」，可恢复原来的登录配置、独立会话和记录。</p>
 <p>将关闭该账号的官网窗口，但保留网页登录数据，不注销 Muse 官方账号，也不会删除官网对话。请先保存相关网页中未提交的内容。</p>
 ${groups.length?`<div class="box">将退出 ${groups.length} 个群聊<br>${groups.map(c=>esc(c.title)).join('、')}</div>
 <p class="hint">群记录保留，相关群会关闭已接入的网页，重置草稿和共享资料。成员不足的群需补足两位 Muse 才能继续发言。恢复账号后需手动重新入群。</p>`:''}`,
 '确认删除',async()=>{
    if(!find(id))throw Error('账号不存在。');
    if(privateRemovalBusy())throw Error('正在新建独立私聊，请稍后再删除账号。');
    if(typeof dispatch31Holding==='function'&&dispatch31Holding(id,null))throw Error('该账号仍在结束上一轮发送，请稍后再试。');
    const owner=find(id),main=typeof privateMain==='function'?privateMain(db,id):direct(id);
    const side=db.chats.filter(c=>c.privateSession===true&&c.ids[0]===id);
    const liveGroups=db.chats.filter(c=>c.group&&c.ids.includes(id));
    const liveAffected=[main,...side,...liveGroups].filter(Boolean);
    if(!main||liveAffected.length!==affected.length||liveAffected.some(c=>!affected.includes(c)))
      throw Error('账号关联会话已变化，请重新确认删除。');
    await releaseChats(liveAffected);
    // The official private view is account-scoped, not a relay or legacy child slot.
    // Dispose it only for an explicitly confirmed account removal; never delete its profile.
    if(!owner.provider&&await call('directRelease',{id})!==true)throw Error('官网窗口无法安全关闭，已保留账号和记录。');
    if(privateRemovalBusy()||find(id)!==owner||db.chats.filter(c=>c.ids?.includes(id)).some(c=>!liveAffected.includes(c))||
       liveAffected.some(c=>byId(c.id)!==c||jobs.has(c.id)||chatDispatchHeld(c)))
      throw Error('账号关联会话或任务已变化，已保留原记录。');
    const archived=new Set([main,...side]);
    const chats=db.chats.filter(c=>!archived.has(c)).map(c=>{
      if(!liveGroups.includes(c))return c;
      const t=structuredClone(c);t.ids=t.ids.filter(k=>k!==id);delete t.roles[id];delete t.tasks[id];
      if(t.host===id)t.host='';t.knowledge=[];
      t.epoch++;t.slots={};t.mentions=[];delete t.quote;delete t.attachment;t.draft=t.shared='';
      message(t,'sys',m.name+' 已退出群聊。'+(lockedGroup(t)?'请添加成员后继续。':'请为本群重新接入聊天。'));return t
    });
    const removed=[{account:owner,dm:main,...(side.length?{privateSessions:side}:{}),at:Date.now()},...db.removed];
    await commitChange({chats,accounts:db.accounts.filter(x=>x.id!==id),removed},()=>{
      navigate('accounts');notice('账号已移至「已删除账号」，网页登录数据已保留。')
    })
 })
}
function removedAccounts(){
 if(privateRemovalBusy())return error('正在新建独立私聊，请稍后再恢复账号。');
 modal('已删除账号',`<p class="hint">恢复后沿用原登录配置，保留主私聊与各独立私聊原记录。不会自动加回之前的群。</p>`+(
   db.removed.map(({account:m,at})=>`<div class="row record">${face(m)}<div class="fill"><b>${esc(m.name)}</b><br><small>${day(at)} · ${esc(m.group)}</small></div>${btn('restore'+m.id,'恢复',null,'pale')}</div>`).join('')||'<p class="blank">暂无已删除账号</p>'));
 for(const entry of db.removed)act('restore'+entry.account.id,async()=>{
   if(privateRemovalBusy())throw Error('正在新建独立私聊，请稍后再恢复账号。');
   const a={...entry.account},dm={...entry.dm,hidden:false},side=structuredClone(entry.privateSessions||[]);
   if(!db.removed.includes(entry)||find(a.id)||byId(dm.id)||side.some(c=>c.privateSession!==true||c.group||c.ids?.length!==1||c.ids[0]!==a.id||byId(c.id))||
      new Set([dm,...side].map(c=>c.id)).size!==side.length+1)throw Error('该账号或私聊编号已存在或归属异常，已保留备份。');
   let n=1;while(db.accounts.some(x=>x.name.toLowerCase()===a.name.toLowerCase()))a.name=entry.account.name.slice(0,16)+' (恢复'+(n++)+')';
   if(a.provider){
     const meta=await call('providerInfo',{id:a.id});if(meta)configured.set(a.id,meta);apiSlot(a.id,a.id)
   }
   if(privateRemovalBusy()||!db.removed.includes(entry)||find(a.id)||[dm,...side].some(c=>byId(c.id)))throw Error('账号或独立私聊已变化，请重新恢复。');
   await commitChange({v:Math.max(db.v||2,side.length?4:2),accounts:db.accounts.concat(a),chats:[dm,...side,...db.chats],removed:db.removed.filter(x=>x!==entry)},()=>{
      navigate('accounts');notice('已恢复 '+a.name+'，可直接打开官网私聊；本地旧记录的接入仍需手动核对。')
   })
 })
}
function deleteConversation(c,clear=false){
 if(privateRemovalBusy())return error('正在新建独立私聊，请稍后再删除。');
 if(!c||jobs.has(c.id))return error('请先停止本会话的任务或预约，再删除。');
 if(chatDispatchHeld(c))return error('本会话网页仍在结束上一轮发送，请稍后再删除。');
 const label=clear?'清空聊天记录':c.group?'删除群聊':c.privateSession===true?'删除独立私聊':'删除私聊';
 const scope=clear?'保留'+(c.group?'群聊、成员及群设置':c.privateSession===true?'独立私聊入口':'联系人和私聊入口')+'。':c.group?'这个本地群将被删除。保留每个成员的账号和单独私聊。':c.privateSession===true?'只移除此独立私聊；同一账号的主私聊和其他独立私聊不受影响。':'从消息列表移除此会话，联系人仍在，可以重新发起私聊。';
 confirmRemoval(label+'？',`<div class="box">${esc(nameOf(c))} · ${c.msgs.length} 条本地记录</div>
 <p>${scope}本会话的全部话题、知识条目、记录、草稿和引用将删除，网页会关闭，操作无法直接撤销。</p>
 <small>不会删除网页登录数据、官网聊天、已有备份或其他会话的副本。</small>`,label,async()=>{
   if(c!==byId(c.id))throw Error('会话已变更，请重新选择。');
   await releaseChats([c]);
   if(privateRemovalBusy()||c!==byId(c.id)||jobs.has(c.id)||chatDispatchHeld(c))throw Error('会话或任务已变化，已保留原记录。');
   const replacement={...c,topics:[],knowledge:[],topicName:'',msgs:[],draft:'',mentions:[],slots:{},epoch:c.epoch+1,when:0,unread:0,hidden:!clear};
   delete replacement.quote;delete replacement.attachment;
   if(!clear)replacement.pinned=false;
   const chats=c.group&&!clear?db.chats.filter(t=>t!==c):db.chats.map(t=>t===c?replacement:t);
   await commitChange({chats},()=>{navigate(screen);notice('已'+label+'，登录配置已保留。')})
 })
}
function threadMenu(c){
 if(screen==='accounts'||screen==='people')return deleteAccount(find(c.ids[0]));
 modal(nameOf(c),`<div class="menu">${btn('quickClear','清空聊天记录','trash','border')}${btn('quickDelete',c.group?'删除群聊':c.privateSession===true?'删除独立私聊':'删除私聊','trash','warn border')}</div>
 <small>只影响本机会话，账号和网页登录保留。</small>`);
 act('quickClear',()=>deleteConversation(c,true));act('quickDelete',()=>deleteConversation(c))
}
function deletePost(c,p){
 if(jobs.has(c.id)||chatDispatchHeld(c))return error('请先停止本会话的任务或预约，并等上一轮发送结束。');
 confirmRemoval('删除这条本地消息？',`<div class="box">${esc(p.text.slice(0,160))}</div><p>只删除本机这条记录，不撤回官网消息，引用、转发和备份中的副本不变。</p>`,'删除',async()=>{
   if(jobs.has(c.id)||chatDispatchHeld(c)||!c.msgs.includes(p))throw Error('会话已变更或发送尚未结束。');
   const msgs=c.msgs,when=c.when;
   c.msgs=msgs.filter(x=>x!==p);c.when=c.msgs.at(-1)?.at||0;
   try{await write()}catch(e){c.msgs=msgs;c.when=when;throw e}
   closePop();refresh(c)
 },'yesDrop')
}
function deleteArchive(r){
 confirmRemoval('删除旧版讨论？',`<div class="box">${esc(r.topic.slice(0,120))} · ${r.posts.length} 条发言</div>
 <p>从会话版的旧讨论列表中删除。不会改动升级前的资料文件，已接续的群聊也会保留。</p>`,'删除讨论',async()=>{
   await commitChange({history:db.history.filter(x=>x!==r)},()=>{archive()})
 })
}
function deleteMaterial(i,isText){
 const field=isText?'library':'files',item=db[field][i];
 if(!item)return;
 confirmRemoval(isText?'删除文字资料？':'从文件列表移除附件？',`<div class="box">${esc(item.name)}</div>
 <p>${isText?'已引用的文字和草稿不会变化。':'只移除文件列表中的条目，保留原文件与本机加密副本，已发出的附件和草稿仍能使用。'}</p>`,isText?'删除资料':'移除附件',async()=>{
   if(db[field][i]!==item)throw Error('列表已变更，请重新选择。');
   await commitChange({[field]:db[field].filter(x=>x!==item)},()=>{navigate('files');notice(isText?'文字资料已删除':'已从文件列表移除')})
 })
}
