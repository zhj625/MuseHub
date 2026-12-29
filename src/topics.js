const topicFields=['topicName','msgs','slots','draft','quote','attachment','mentions','when','epoch','shared','knowledge','unread'];
function topicSnapshot(c){
 const snap={};for(const f of topicFields)if(c[f]!==undefined)snap[f]=c[f];
 snap.topicName||='原话题';return snap
}
function newTopic(c,title,keep){
 return {topicName:title,msgs:[],slots:{},draft:'',mentions:[],when:Date.now(),epoch:c.epoch,unread:0,
   shared:keep?c.shared:'',knowledge:keep?structuredClone(c.knowledge||[]):[]}
}
async function switchTopic(c,next){
 if(byId(c.id)!==c||next.epoch!==c.epoch||!c.group||jobs.has(c.id)||preparing.has(c.id)||checking.has(c.id)||batch||closingPages)return error('当前话题仍在使用，或群成员已经变化。');
 if(Object.values(c.slots).some(k=>slots.get(k)?.loading))return error('请等待网页准备完成。');
 if(typeof chatDispatchHeld==='function'&&chatDispatchHeld(c))return error('当前话题网页仍在结束上一轮发送，请稍后再切换。');
 if(Object.values(c.slots).some(k=>opens.has(k))&&!mode&&!confirm('切换会关闭本话题的网页，请先保存网页中未发出的内容。MuseHub 草稿与本地记录会保留。继续吗？'))return;
 const prev=topicSnapshot(c),oldList=c.topics||[],wasLast=c.when;
 const apply=(data,list)=>{for(const f of topicFields)delete c[f];Object.assign(c,data);c.topics=list};
 await releaseChats([c]);
 apply(next,[prev,...oldList.filter(t=>t!==next)]);c.when=Date.now();
 try{await write()}catch(e){apply(prev,oldList);c.when=wasLast;throw e}
 if(typeof project32Clear==='function')project32Clear(c);
 closePop();enter(c)
}
function topicsMenu(c){
 const list=c.topics||[];
 modal('群话题','<small>当前话题</small><h3>'+esc(c.topicName||'原话题')+'</h3><p class="hint">新话题单独保存消息、引用和草稿。成员与角色保留，旧话题的网页需要重新接入。</p>'+
 '<input id="topicTitle" maxlength="48" placeholder="新话题名称"><label class="member"><input type="checkbox" id="keepMemory">复制当前群规则与知识条目</label>'+
 '<button class="primary" id="createTopic">开启新话题</button> <button class="border" id="libraryGroup">群知识库</button>'+
 '<h3 style="margin-top:18px">其他话题</h3>'+list.map((t,i)=>'<button class="item" data-topic-index="'+i+'"><span class="fill cut">'+esc(t.topicName)+'</span><small>'+t.msgs.length+' 条 · '+(t.epoch===c.epoch?'切换':'仅回看')+'</small></button>').join(''));
 act('createTopic',async()=>{
  const name=$('#topicTitle').value.trim();
  if(!name||[c.topicName||'原话题',...list.map(t=>t.topicName)].includes(name))return error('请输入未使用的话题名称。');
  return switchTopic(c,newTopic(c,name,$('#keepMemory').checked))
 });
 act('libraryGroup',()=>memoryPanel(c));
 $$('[data-topic-index]').forEach(b=>b.onclick=async()=>{
   const t=list[+b.dataset.topicIndex];
   if(t.epoch!==c.epoch)return modal(t.topicName,'<p class="hint">参与成员已变，仅本机回看。</p>'+t.msgs.map(p=>'<p class="txt"><b>'+esc(p.name||'我')+'</b> '+esc(p.text)+'</p>').join(''));
   try{await switchTopic(c,t)}catch(e){error(e.message)}
 })
}
function memoryText(c){return (c.knowledge||[]).filter(x=>x.enabled).map(x=>x.title+'：'+x.body).join('\n')}
function memoryPanel(c,index=-1,post=null){
 if(jobs.has(c.id)||preparing.has(c.id))return notice('请在任务结束后编辑知识。');
 const docs=c.knowledge||[],selected=docs[index];
 modal('群知识库 · '+(c.topicName||'原话题'),'<p class="hint">启用的条目会随本话题以后的提问发送给发言成员。请勿添加密码或私人凭据。已有会话记录不自动更新。</p>'+
 docs.map((x,i)=>'<div class="row"><button class="plain" data-toggle-doc="'+i+'">'+(x.enabled?'已启用':'已停用')+'</button><button class="fill cut" data-edit-doc="'+i+'">'+esc(x.title)+'</button><button class="warn" data-drop-doc="'+i+'">删除</button></div>').join('')+
 '<label>群规则</label><textarea id="rules" maxlength="5000" rows="2">'+esc(c.shared||'')+'</textarea><label>条目标题</label><input id="memoryName" maxlength="60" value="'+esc(selected?.title||(post?'讨论结论':''))+'"><label>正文</label><textarea id="memoryBody" rows="5" maxlength="5000">'+esc(selected?.body||post?.text?.slice(0,5000)||'')+'</textarea>',
 btn('saveMemory',selected?'保存修改':'保存规则与条目',null,'primary'));
 async function commit(items,exit=false){
   if(byId(c.id)!==c||jobs.has(c.id)||preparing.has(c.id))return error('会话已变更，请重新打开。');
   if(items.reduce((n,x)=>n+x.title.length+x.body.length,0)>6000)return error('本话题的条目总长度上限为 6000 字。');
   c.knowledge=items;c.shared=$('#rules').value.trim();await write();if(exit)closePop();else memoryPanel(c)
 }
 $$('[data-edit-doc]').forEach(b=>b.onclick=()=>memoryPanel(c,+b.dataset.editDoc));
 $$('[data-drop-doc]').forEach(b=>b.onclick=()=>{if(confirm('删除本条知识？'))commit(docs.filter((_,i)=>i!==+b.dataset.dropDoc))});
 $$('[data-toggle-doc]').forEach(b=>b.onclick=()=>commit(docs.map((x,i)=>i===+b.dataset.toggleDoc?{...x,enabled:!x.enabled}:x)));
 act('saveMemory',()=>{
  const title=$('#memoryName').value.trim(),body=$('#memoryBody').value.trim(),items=docs.slice();
  if(title||body||selected){if(!title||!body)return error('请补齐条目标题和正文。');items[selected?index:items.length]={title,body,enabled:selected?.enabled??true}}
  return commit(items,true)
 })
}
