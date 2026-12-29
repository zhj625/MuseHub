const apiSlots=new Map(),configured=new Map();
function apiSlot(id,k){
 apiSlots.set(k,id);
 if(configured.has(id))linked.add(k);else linked.delete(k)
}
async function loadProviders(){
 for(const k of apiSlots.keys())linked.delete(k);
 configured.clear();apiSlots.clear();
 for(const a of db.accounts.filter(x=>x.provider)){
   const meta=await call('providerInfo',{id:a.id});
   if(meta)configured.set(a.id,meta);
   apiSlot(a.id,a.id)
 }
}
function providerDialog(a){
 if(a&&db.chats.some(c=>c.ids.includes(a.id)&&(jobs.has(c.id)||preparing.has(c.id))))return notice('请先停止此成员的任务。');
 const meta=a&&configured.get(a.id);
 modal(a?'配置外部成员':'添加外部 AI 成员',
 '<p class="hint">仅支持兼容 Chat Completions 的文字接口。请核对服务域名和计费规则。每次发送都会确认完整正文与请求。配置的模型名称不是已验证的实际模型，不支持自动找回旧回复。密钥单独保存在当前 Windows 用户的本机加密文件中。</p>'+
 (meta?'<p>当前服务 '+esc(meta.host)+' · '+esc(meta.model)+'。重新配置需填写完整地址和新密钥。</p>':'')+
 '<label>联系人昵称</label><input id="apiName" maxlength="24" value="'+esc(a?.name||'')+'">'+
 '<label>完整 HTTPS 接口地址</label><input id="apiURL" autocomplete="off" placeholder="https://服务域名/v1/chat/completions">'+
 '<label>模型名称</label><input id="apiModel" maxlength="128" value="'+esc(meta?.model||'')+'">'+
 '<label>接口密钥</label><input id="apiKey" type="password" autocomplete="off" maxlength="3072">',btn('apiSave','保存到本机',null,'primary'));
 const popup=$('#popup'),keyField=$('#apiKey');popup.addEventListener('close',()=>{keyField.value=''},{once:true});
 act('apiSave',async()=>{
   const name=$('#apiName').value.trim(),button=$('#apiSave');
   if(!name||name.includes('@')||db.accounts.some(x=>x!==a&&x.name.toLowerCase()===name.toLowerCase()))return error('请填写不含 @ 且不重复的昵称。');
   const m=a||{...makeAccount(db.accounts.length),group:'外部服务',provider:true};
   if(button.disabled)return;button.disabled=true;
   try{
     const args={id:m.id,url:$('#apiURL').value.trim(),model:$('#apiModel').value.trim(),token:$('#apiKey').value.trim()};
     $('#apiKey').value='';
     const meta=await call('providerSave',args);
     m.name=name;
     if(!a){db.accounts.push(m);ensureDirect(db)}
     configured.set(m.id,meta);apiSlot(m.id,m.id);
     await write();closePop();enter(direct(m.id));notice('已保存，尚未访问外部服务。')
   }finally{button.disabled=false}
 })
}
function providerPanel(a){
 const meta=configured.get(a.id);
 panel(a.name,'<div class="record"><h3>外部文字接口</h3><p>'+esc(meta?meta.host+' · '+meta.model:'请重新配置')+'</p>'+
 '<p class="hint">已配置仅表示本机存在密钥。未检测可用额度。每次请求都会提示发送范围。删除账号后可从已删除账号恢复，本机密钥将保留。</p>'+(typeof adapter33Summary==='function'?'<p class="hint">'+esc(adapter33Summary(a.id))+'</p>':'')+'</div>'+
 '<div class="flex">'+btn('configureApi','重新配置',null,'border')+btn('change','编辑资料','edit','border')+btn('goDm','私聊','chat','primary')+btn('removeAccount','删除账号','trash','warn border')+'</div>');
 act('configureApi',()=>providerDialog(a));act('change',()=>editAccount(a));act('goDm',()=>enter(direct(a.id)));act('removeAccount',()=>deleteAccount(a))
}
