function handoffText(c){
 const labels=new Map();
 return c.msgs.filter(p=>!p.replaced&&!p.pending&&p.author!=='sys'&&p.epoch===c.epoch&&p.text)
 .map(p=>{
    if(p.author!=='me'&&!labels.has(p.author))labels.set(p.author,'成员 '+(labels.size+1));
    return (p.author==='me'?'我':labels.get(p.author))+' · '+day(p.at)+' '+time(p.at)+'\n'+p.text
 }).join('\n\n')
}
function exportHandoff(c){
 const value=handoffText(c);
 if(!value)return error('本话题当前没有可交接的正文。');
 modal('加密交接当前话题','<p class="hint">请删去不想分享的段落。仅保存下方文字，不含账号配置、草稿、附件和其他话题。正文中的个人信息请自行核对。</p>'+
 '<textarea id="transferText" rows="8" spellcheck="false">'+esc(value)+'</textarea>'+
 '<label>文件口令（至少 12 位，建议用随机长口令）</label><input id="pass1" maxlength="256" type="password" autocomplete="new-password">'+
 '<label>再次输入</label><input id="pass2" maxlength="256" type="password" autocomplete="new-password">'+
 '<small>口令遗失无法找回。请通过另一种方式传递口令。文件可在新版浏览器中离线解锁。</small>',btn('savePacket','加密保存',null,'primary'));
 const box=$('#popup'),one=$('#pass1'),two=$('#pass2'),body=$('#transferText');
 box.addEventListener('close',()=>{one.value=two.value=body.value=''},{once:true});
 act('savePacket',async()=>{
   const button=$('#savePacket');
   if(!body.value.trim()||one.value.trim().length<12||one.value!==two.value)return error('请检查正文和两次输入的口令。');
   if(button.disabled)return;button.disabled=one.disabled=two.disabled=body.disabled=true;
   try{
     const packet=await packText(body.value,one.value);
     if(!box.open||button!==$('#savePacket'))return;
     if(await call('saveTransfer',{packet})){closePop();notice('加密文件已保存。口令未保存。')}
   }finally{one.value=two.value='';button.disabled=one.disabled=two.disabled=body.disabled=false}
 })
}
async function importHandoff(){
 const packet=await call('openTransfer');if(!packet)return;
 modal('打开加密交接文件','<p>解锁后仅在本机预览。不会覆盖聊天记录或登录信息。</p><label>文件口令</label><input type="password" autocomplete="off" id="readPass" maxlength="256">',btn('unlockPacket','解锁预览',null,'primary'));
 const box=$('#popup'),pass=$('#readPass');
 box.addEventListener('close',()=>{pass.value=''},{once:true});
 act('unlockPacket',async()=>{
   const b=$('#unlockPacket');if(b.disabled)return;
   b.disabled=true;
   try{
     const text=await unpackText(packet,pass.value);
     if(box.open&&b===$('#unlockPacket'))previewDoc({name:'交接资料 '+day(Date.now()),text,cut:false})
   }finally{pass.value='';b.disabled=false}
 })
}
