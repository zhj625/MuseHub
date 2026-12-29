function workspace(to){
 const listing={people:['联系人','点击联系人直接私聊。编辑资料时可更改名称、头像边框颜色、分组和默认角色。','添加联系人',()=>editAccount()],
 groups:['群聊','选两位或更多 Muse 创建群聊。你是群主，同一联系人可以加入多个群。','新建群聊',()=>groupEditor()],
 files:['文件与知识库','选择左侧资料查看内容，或在聊天输入框旁点击附件和资料库按钮。','添加文字资料',()=>editMaterial()],
 accounts:['账号管理','登录只在 Muse 官网页面完成。每个位置沿用自己的网页配置。','添加账号',()=>editAccount()],
 inbox:['消息','先添加一位联系人。','添加账号',()=>editAccount()]};
 if(to==='settings')return settings();
 if(to==='inbox'&&db.accounts.length)listing.inbox=['消息','从联系人选择一位 Muse，开启新的私聊。','打开联系人',()=>navigate('people')];
 const [title,info,label,fn]=listing[to];let cards='';
 if(to==='accounts'||to==='people'||to==='groups'){
  let rows=to==='groups'?db.chats.filter(c=>c.group):db.accounts.map(m=>direct(m.id));
  cards=rows.map(c=>`<div class="record flex">${to==='accounts'?`<input type="checkbox" ${find(c.ids[0]).provider?'disabled hidden':''} aria-label="选择 ${esc(nameOf(c))}" data-batch="${c.ids[0]}">`:''}${av(c)}<div class="fill"><h3>${esc(nameOf(c))}</h3><small>${to==='accounts'?`<span data-state="${c.ids[0]}"></span>`:''}${esc(to==='accounts'?' · 已收 '+(db.stats[c.ids[0]]||0)+' 条':c.group?stateOf(c):find(c.ids[0]).group+' · '+find(c.ids[0]).role)}</small></div>
    ${to==='accounts'&&!find(c.ids[0]).provider?`<button data-login="${c.ids[0]}" class="pale">打开网页</button>`:''}
    <button class="border" data-go="${c.id}">${to==='accounts'?'管理':c.group?'打开群聊':'私聊'}</button>${c.group?'<button class="warn border" data-delgroup="'+c.id+'">'+icon('trash')+'删除群聊</button>':''}${to==='accounts'?'<button class="warn border" data-delaccount="'+c.ids[0]+'">'+icon('trash')+'删除账号</button>':''}</div>`).join('');
 }
 panel(title,`${to==='accounts'?batchControls()+btn('addProvider','添加外部 AI 成员','plus','border'):`<p class="hint">${info}</p>`}${cards}<div class="flex">${btn('newItem',label,'plus','primary')}${to==='files'?btn('docOpen','解析文档','book','border')+btn('openPacket','打开加密交接',null,'border')+btn('upload','添加本地附件','clip','border'):''}</div>`);
 if(to==='accounts'){bindBatchControls();act('addProvider',()=>providerDialog())}
 $$('[data-delgroup]').forEach(b=>b.onclick=()=>deleteConversation(byId(b.dataset.delgroup)));
 $$('[data-delaccount]').forEach(b=>b.onclick=()=>deleteAccount(find(b.dataset.delaccount)));
 act('openPacket',importHandoff);act('docOpen',readDocument);act('newItem',fn);act('upload',async()=>{if(await pickLocal())navigate('files')});
 $$('[data-go]').forEach(b=>b.onclick=()=>{const c=byId(b.dataset.go);if(to==='accounts')manageAccount(find(c.ids[0]));else enter(c)});
 $$('[data-login]').forEach(b=>b.onclick=()=>openMember(direct(b.dataset.login),b.dataset.login));
}
function editAccount(prev){
 let i=db.accounts.length;while(db.accounts.some(a=>a.name===('Muse '+String(i+1).padStart(2,'0'))))i++;
 const a=prev?{...prev}:makeAccount(i);
 modal(prev?'编辑联系人':'添加联系人',`<div class="pills">${roles.map((_,n)=>`<button title="头像边框 · ${['紫色','绿色','橙色','蓝色','粉色','黄色'][n]||n+1}" data-color="${n}" class="${n===a.color?'pale':''}">${face({color:n})}</button>`).join('')}</div>
 <div class="split"><div><label>昵称</label><input id="nickname" value="${esc(a.name)}" maxlength="24"></div><div><label>分组</label><input id="category" value="${esc(a.group)}" maxlength="24"></div></div>
 <label>备注（不会发送给 Muse）</label><input id="noteText" maxlength="160" value="${esc(a.note)}">
 <label>默认角色预设</label><select id="preset">${opt('','自定义','')}${roles.map(([title],i)=>opt(i,title,-1)).join('')}</select>
 <label>角色</label><input id="role" maxlength="24" value="${esc(a.role)}">
 <label>职责</label><textarea id="brief" rows="3" maxlength="400">${esc(a.brief)}</textarea>
 <p class="hint">此处仅设置显示资料，原网页登录不变。不同群可以单独设置身份。</p>`,(prev?btn('removeContact','删除账号','trash','warn border'):'')+btn('keep','保存',null,'primary'));
 $$('[data-color]').forEach(b=>b.onclick=()=>{a.color=+b.dataset.color;$$('[data-color]').forEach(x=>x.classList.toggle('pale',x===b))});
 act('removeContact',()=>deleteAccount(prev));
 $('#preset').onchange=e=>{if(e.target.value!=='')[$('#role').value,$('#brief').value]=roles[+e.target.value]};
 act('keep',async()=>{
   a.name=$('#nickname').value.trim();a.group=$('#category').value.trim()||'默认分组';a.note=$('#noteText').value.trim();a.role=$('#role').value.trim()||'助手';a.brief=$('#brief').value.trim();
   if(!a.name||a.name.includes('@')||db.accounts.some(m=>m.id!==a.id&&m.name.toLowerCase()===a.name.toLowerCase()))return error('昵称不能为空、重复或包含 @。');
   if(prev)Object.assign(prev,a);else{db.accounts.push(a);ensureDirect(db)}
   await write();closePop();enter(direct(a.id))
 })
}
function accountState(id){
 if([...jobs.values()].some(j=>j.plan[j.pos]===id&&!j.waiting&&!j.when))return '思考中';
 const all=[...slots.entries()].filter(([k,s])=>s.account===id);
 if(all.some(([k])=>linked.has(k)))return '已接入';
 return all.at(-1)?.[1].status||'尚未检查'
}
function manageAccount(a){
 if(a.provider)return providerPanel(a);
 document.body.classList.remove('drawer');
 let all=[...slots.entries()].filter(([k,s])=>s.account===a.id&&opens.has(k));
 panel(a.name,`<div class="record"><div class="row">${face(a)}<b>${esc(a.name)}</b><span data-state="${a.id}">${stateBadge(a.id)}</span></div>
  <p>${esc(a.group)} · ${esc(a.role)}</p><p>${esc(a.note||'暂无备注')}</p></div>
  <div class="record"><h3>本地统计</h3><p>自动接收 ${db.stats[a.id]||0} 条回复 · 打开 ${all.length} 个网页 · 加入 ${db.chats.filter(c=>c.group&&c.ids.includes(a.id)).length} 个群</p>
  <small>官方剩余额度未知。以上仅统计本机实际接收到的回复。</small></div>
  <div class="flex">${btn('access','登录 / 查看网页','login','primary')}${btn('change','编辑资料','edit','border')}${btn('sleep','休眠网页',null,'border')}${btn('goDm','私聊','chat','border')}${btn('removeAccount','删除账号','trash','warn border')}</div>
  <p class="hint">${esc(slots.get(a.id)?.issue||'')} 休眠保留账号登录目录。网页未提交的内容可能丢失，请先保存。</p>`);
 act('access',()=>openMember(direct(a.id),a.id));act('change',()=>editAccount(a));act('goDm',()=>enter(direct(a.id)));
 act('removeAccount',()=>deleteAccount(a));
 act('sleep',async()=>{
  if(batch||closingPages)return notice('请等待批量操作结束。');
  if(all.some(([k,t])=>jobs.has(t.chat)))return notice('有任务正在使用这个账号。');
  if(typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,null))return notice('该账号仍在结束上一轮发送，请稍后休眠。');
  if(!all.length)return notice('没有打开的网页。');
  if(!confirm('关闭此账号的网页并保留登录配置？请先保存网页草稿。'))return;
  for(const [k] of all){
    if(typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,k))throw Error('该账号仍在结束上一轮发送，请稍后休眠。');
    await sleepSlot(k)
  }manageAccount(a);update()
 })
}
function wake(c){
 const ids=c.ids.filter(id=>{const key=slot(c,id);const s=slots.get(key);if(s)s.used=Date.now();return s?.status==='已休眠'});
 if(ids.length)openMember(c,ids[0]).catch(e=>error(e.message))
}
async function reclaim(){
 const ms=db.prefs.idle*60000;if(!ms)return;
 for(const [key,s] of slots){
   if(!safeToSleep(key,s)||batch||closingPages||!opens.has(key)||docked===key||jobs.has(s.chat)||current()?.id===s.chat||!linked.has(key)||Date.now()-s.used<ms)continue;
   try{await page(key,'check')}catch{continue}
   if(safeToSleep(key,s)&&docked!==key&&!jobs.has(s.chat)&&current()?.id!==s.chat&&linked.has(key))await sleepSlot(key)
 }
 update()
}
function startWatch(){
 if(mode)return;
 observeNetwork();
 setInterval(async()=>{await reclaim();await trimPages()},60000);
 setInterval(async()=>{
   for(const key of [...linked]){
     const s=slots.get(key);if(!s||jobs.has(s.chat)||(typeof dispatch31Holding==='function'&&dispatch31Holding(null,key)))continue;
     try{await page(key,'check')}
     catch(e){if(/草稿/.test(e.message))continue;linked.delete(key);s.status=/登录|验证/.test(e.message)?'待登录或验证':'需重新接入';notice(find(s.account)?.name+' · '+s.status);renderBatch();update()}
   }
 },45000)
}
function otherList(to){if(to==='files')fileList();else settingsList()}
function guide(){
 modal('开始聊天',`<ol><li>每次启动后会分批打开账号。在账号页可暂停、继续、重试或关闭全部网页。若需验证请点「去登录」。</li><li>点击联系人，打开「登录 / 接入」。已有登录会沿用。点一下 Muse 聊天输入框，再点击「接入对话」。</li><li>回到消息页，输入内容发送。发送群消息时会先检查本轮发言成员的群聊页。开启自动接入后会尝试为他们接入独立的新聊天。遇到登录、草稿或页面冲突时，按提示处理后再发送。</li><li>点击消息列表的加号创建群聊，再勾选至少两个 Muse。用 @ 选人或在群设置里更换发言方式。未收到回复时先核对网页，再点原消息下方的「重试未回复成员」，勾选需要重试的人。</li><li>没有回复时先在消息下方点「找回已有回复」，或通过右上角「…」查看连接诊断。手动接力也在此处。</li><li>群聊输入框底部可选并行、交叉评审、指挥官。指挥官需要你核对分工再派发。消息列表底部可打开任务看板。</li><li>群顶部「话题」可以切换讨论或维护群知识库。文件页可解析文档并保存选中文字。</li><li>点「… → 加密交接」分享当前话题节选，保管好口令。只在浏览器中打开可信来源的文件，其他文件请从「文件 → 打开加密交接」只读导入。</li><li>外部成员由你在账号页主动配置。请核对外发服务域名、资料和费用。</li></ol>`)
}
