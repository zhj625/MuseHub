function transcript(c){
 return ['# '+nameOf(c), '会话成员　我、'+c.ids.map(id=>find(id).name).join('、'), ...c.msgs.map(p=>
  `## ${p.name|| (p.author==='sys'?'系统':'我')}　${new Date(p.at).toLocaleString('zh-CN')}\n\n${p.quote?'> '+p.quote.replaceAll('\n','\n> ')+'\n\n':''}${p.text}${p.attachment?'\n\n附件名　'+p.attachment.name:''}`)].join('\n\n')
}
async function exportChat(c){if(await call('export',{text:transcript(c)}))notice('已导出为 Markdown')}
function archive(){
 modal('旧版讨论记录',`${db.draft?.topic||db.draft?.shared||Object.values(db.draft?.tasks||{}).some(Boolean)?btn('oldDraft','查看旧版草稿','edit','pale'):''}<input id="archiveSearch" placeholder="搜索旧议题或发言"><div id="archives"></div>`);
 act('oldDraft',()=>{
   const d=db.draft;
   const text=[d.topic,d.shared,...Object.entries(d.tasks||{}).filter(([,v])=>v).map(([id,v])=>(find(id)?.name||'旧成员')+' · '+v)].filter(Boolean).join('\n\n');
   modal('旧版草稿','<p class="hint">保留旧版议题、资料和分工。复制后可自行选择要发到哪个会话。</p><div class="box">'+esc(text)+'</div>',btn('copyDraft','复制草稿',null,'primary'));
   act('copyDraft',async()=>{await call('copy',{text});closePop();notice('已复制，未发送')})
 });
 const render=()=>{
   const s=$('#archiveSearch').value.trim().toLowerCase();
   $('#archives').innerHTML=db.history.map((r,i)=>[r,i]).filter(([r])=>(typeof history33ArchiveEmpty==='function'&&history33ArchiveEmpty(r,s))||[r.topic,...r.posts.map(p=>p.text)].join(' ').toLowerCase().includes(s)).map(([r,i])=>`<button class="item" data-arch="${i}"><span class="mid"><b class="cut">${esc(r.topic)}</b><small class="cut">${esc(r.date)} · ${r.posts.length} 条</small></span>${icon('right')}</button>`).join('')||'<p class="blank">没有匹配的旧记录</p>';
   $$('[data-arch]').forEach(b=>b.onclick=()=>showOld(db.history[+b.dataset.arch]))
 };$('#archiveSearch').oninput=render;render()
}
function showOld(r){
 const ids=r.members.map(m=>m.id).filter(find);
 modal('旧版讨论',`<p class="box">${esc(r.topic)}</p>${r.posts.map(p=>`<h3>${esc(p.name)}</h3><p class="txt">${esc(p.skip?'（跳过）':p.text)}</p>`).join('')}<small>接续会复制这场记录到新群，不会自动发送。下次发言将携带本场上文。</small>`,btn('oldDelete','删除讨论','trash','warn border')+btn('oldExport','导出',null,'border')+(ids.length===r.members.length&&ids.length>=2?btn('resumeOld','在新群继续',null,'primary'):''));
 act('oldDelete',()=>deleteArchive(r));
 act('oldExport',()=>call('export',{text:[r.topic,...r.posts.map(p=>p.name+'\n'+p.text)].join('\n\n')}));
 act('resumeOld',async()=>{
   const c=thread(true,ids,r.topic.slice(0,32));message(c,'me',r.topic);
   for(const m of r.members)c.roles[m.id]={role:m.role,brief:m.brief||''};
   for(const p of r.posts.filter(p=>!p.skip))message(c,p.user?'me':p.id,p.text,{name:p.name,role:p.role,status:'旧版记录'});
   db.chats.unshift(c);await write();closePop();enter(c)
 })
}
window.addEventListener('focus',()=>{const c=current();if(screen==='inbox'&&c?.unread){c.unread=0;update();saveSoon()}});
