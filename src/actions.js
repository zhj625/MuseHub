function chatOptions(c){
 const busy=jobs.has(c.id);
 modal(nameOf(c),`<div class="menu">
 ${btn('diagnose','连接诊断','help','border')}
 ${typeof project32Center==='function'?btn('project32CenterMenu','项目空间','folder','border')+btn('project32ScopeMenu','本次项目引用','book','border'):''}
 ${btn('pinChat',c.pinned?'取消置顶':'置顶会话','pin','border')}
 ${btn('exportChat','导出记录','tray','border')}${btn('handoff','加密交接',null,'border')}
 ${c.group?btn('editGroup','群成员与角色','users','border')+btn('graph','通信与进度','stack','border'):btn('editPerson','编辑联系人','edit','border')}
 ${btn('plan','预约消息','clock','border')}${btn('silence','停止朗读',null,'border')}
 ${btn('clearChat','清空聊天记录','trash','border')}${btn('deleteChat',c.group?'删除群聊':'删除私聊','trash','warn border')}</div>
 ${c.group?'':`<label class="member"><input id="persona" type="checkbox" ${c.personalRole?'checked':''}>私聊使用联系人角色</label>`}
 <label class="member"><input id="manual" type="checkbox" ${c.manual?'checked':''} ${busy?'disabled':''}>手动接力</label>
 <p class="hint">每场会话只引用自己的近期记录。网页端账号可能有跨对话的长期记忆。切换话题或群时请选用独立的 Muse 聊天页。</p>`);
 act('diagnose',()=>diagnostics(c));
 act('project32CenterMenu',()=>project32Center());act('project32ScopeMenu',()=>project32Scope(c));
 act('clearChat',()=>deleteConversation(c,true));act('deleteChat',()=>deleteConversation(c));
 act('pinChat',()=>{c.pinned=!c.pinned;update();closePop();write()});
 act('persona',()=>{c.personalRole=$('#persona').checked;write()});
 act('manual',()=>{c.manual=$('#manual').checked;write()});
 act('editGroup',()=>{closePop();groupEditor(c)});
 act('editPerson',()=>editAccount(find(c.ids[0])));
 act('handoff',()=>exportHandoff(c));
 act('exportChat',()=>{closePop();exportChat(c)});
 act('graph',()=>graph(c));act('plan',()=>planMessage(c));
 act('silence',()=>{closePop();return call('speak',{text:''})});
}
function quoteMessage(c,p){
 if(typeof project32BlockLegacy==='function'&&project32BlockLegacy(c,p))return;
 c.quote=(p.name||'我')+'：'+p.text.slice(0,1200);chips(c);write();$('#draft').focus()
}
function messageOptions(c,p){
 const mine=p.author==='me', busy=jobs.has(c.id);
 modal('消息操作',`<p class="box">${esc(p.text.slice(0,220))}</p>
 <div class="menu">
 ${c.group&&p.epoch===c.epoch?btn('remember','存入群知识库','book','border'):''}
 ${typeof project32SaveMessage==='function'?btn('project32SaveMessage','保存到项目','folder','border'):''}
 ${btn('quote','引用回复','chat','border')}${btn('copy','复制',null,'border')}
 ${btn('forward','转发','arrow','border')}${btn('say','朗读',null,'border')}
 ${busy?'':mine?btn('edit','编辑消息','edit','border')+btn('resend',p.pending?'发送这条':'再次发送','send','border'):btn('redo','重新生成',null,'border')}
 ${p.attachment?btn('saveFile','保存附件','tray','border'):''}
 ${busy?'':btn('drop','删除消息','trash','warn border')}</div>
 <small>编辑和删除只影响本机。引用或转发只携带选中文字，附件需另行选择。</small>`);
 act('project32SaveMessage',()=>project32SaveMessage(c,p));
 act('remember',()=>{if(typeof project32BlockLegacy==='function'&&project32BlockLegacy(c,p))return;memoryPanel(c,-1,p)});act('quote',()=>{closePop();quoteMessage(c,p)});
 act('copy',async()=>{await call('copy',{text:p.text});closePop();notice('已复制')});
 act('say',async()=>{closePop();await call('speak',{text:p.text})});
 act('saveFile',()=>saveAttachment(p.attachment));
 act('forward',()=>forwardDialog(c,p));
 act('edit',()=>{
  modal('编辑本地消息',`<textarea id="replacement" rows="6" maxlength="5000">${esc(p.text)}</textarea><p class="hint">保存不会重新发送，你可以在消息菜单里再次发送。</p>`,btn('applyEdit','保存修改',null,'primary'));
  act('applyEdit',async()=>{let s=$('#replacement').value.trim();if(!s)return error('请填写消息');p.text=s;p.edited=true;await write();closePop();refresh(c)})
 });
 act('drop',()=>deletePost(c,p));
 act('resend',()=>{if(p.epoch!==c.epoch)return error('群成员已变化，请重新选择转发范围。');
   if(c.group&&p.needsTarget){
     modal('选择转发接收人','<p class="hint">只有选中的成员会回答，之后本群成员可看到相关内容。</p>'+c.ids.map(id=>'<label class="member"><input type="checkbox" data-pick="'+id+'">'+esc(find(id).name)+'</label>').join(''),btn('confirmRecipients','确认发送',null,'primary'));
     act('confirmRecipients',async()=>{
       const ids=$$('[data-pick]:checked').map(b=>b.dataset.pick);
       if(!ids.length)return error('请选择接收人。');
       closePop();await sendText(c,p.text,{origin:p,kind:'only',plan:ids})
     });
     return
   }
   closePop();return sendText(c,p.text,{origin:p.pending?p:null,attachment:p.attachment,quote:p.quote,ignoreChips:true,
      plan:p.pending||p.addressed?p.targets:undefined,kind:p.addressed?'only':p.pending?p.forwardKind:undefined})
 });
 act('redo',async()=>{
  if(p.epoch!==c.epoch||!c.ids.includes(p.author))return error('群成员已变更，请开启新的提问。');
  const src=c.msgs.find(x=>x.id===p.batch);
  if(!src)return error('原提问已删除。');
  closePop();await sendText(c,src.text,{origin:src,plan:[p.author],kind:'only',summary:p.summary,replace:p.id,attachment:src.attachment})
 })
}
function forwardDialog(c,p){
 if(typeof project32BlockLegacy==='function'&&project32BlockLegacy(c,p))return;
 modal('转发到',`<p class="box">${esc(p.text.slice(0,180))}</p><p class="hint">只转发这段文字。选中的群成员都可能看到它。未接入的目标将保留为待发送。</p>
 ${db.chats.filter(t=>t!==c&&!lockedGroup(t)).map(t=>`<label class="member personrow"><input type="checkbox" data-to="${t.id}">${av(t)}<span class="fill cut">${esc(nameOf(t))}</span><small>${t.group?'群 · '+(t.ids.length+1)+' 人':'私聊'}</small></label>`).join('')}
 <label>附言</label><textarea id="forwardNote" rows="2" maxlength="500"></textarea>`,btn('forwardSend','确认转发',null,'primary'));
 act('forwardSend',async()=>{
  const targets=$$('[data-to]:checked').map(b=>byId(b.dataset.to));if(!targets.length)return error('请选择会话。');
  const note=$('#forwardNote').value.trim();
  const text=(note?note+'\n\n':'')+'[转发] '+p.text;closePop();
  let sent=0;
  for(const t of targets){
   t.hidden=false;
   const opts={ignore:true};
   const needsTarget=t.group&&t.kind==='only';
   const plan=needsTarget?[]:t.group?route(t,text,opts):t.ids;
   const deferred=t.manual||jobs.has(t.id)||plan.some(id=>!linked.has(slot(t,id)))||t.kind==='only'&&t.group;
   if(deferred){const f=message(t,'me',text,{pending:true,status:needsTarget?'待选接收人 · 点消息菜单发送':'待发送 · 点消息菜单发送',targets:plan,forwardKind:t.kind,needsTarget});f.failed=true;await write();refresh(t)}
   else if(await sendText(t,text,{...opts,plan}))sent++
  }
  notice(`已启动 ${sent} 场转发，${targets.length-sent} 条保留为待发送。`)
 })
}
