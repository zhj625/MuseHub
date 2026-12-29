const size=s=>s>1048576?(s/1048576).toFixed(1)+' MB':Math.max(1,Math.round(s/1024))+' KB';
async function pickLocal(){
 const f=await call('pickFile');if(!f)return;
 db.files.unshift(f);await write();return f;
}
async function chooseFile(c){
 if(jobs.has(c.id))return notice('请等这次回复结束。');
 const f=await pickLocal();if(f)putDraftFile(c,f)
}
function putDraftFile(c,f){c.attachment=f;chips(c);write()}
async function saveAttachment(f){if(await call('saveFile',f))notice('附件已保存。')}
function confirmFile(c,ids,file){
 return confirm(`将「${file.name}」（${size(file.size)}）交给 ${ids.map(id=>find(id).name).join('、')} 的 Muse 网页。${c.group?'群内其他成员可通过回答看到相关信息。':''}\n网页不支持自动选择文件时请手动上传。确定继续？`)
}
async function attachToPage(c,j,k){
 j.uploaded??=new Set();if(j.uploaded.has(k))return;
 const f=j.origin.attachment;
 if(!f||!f.key)return;
 setPhase(c,j,'核对附件');await page(k,'check');
 if(!isLive(c,j)||j.paused)throw Error('已暂停');
 await call('attach',{id:k,key:f.key,name:f.name});
 for(let i=0;i<(mode?12:40);i++){
   await sleep(mode?40:750);
   if(!isLive(c,j)||j.paused)throw Error('请先核对网页附件。');
   const ack=await page(k,'fileReady','',f.name);
   if(ack.ready){j.uploaded.add(k);return}
 }
 throw Error('未确认网页附件状态。请在官网核对文件后手动发送。')
}
function editMaterial(index=-1){
 const obj=db.library[index]||{};
 modal('本地资料库',`<label>标题</label><input id="libTitle" maxlength="80" value="${esc(obj.name)}"><label>正文</label><textarea rows="8" id="libText" maxlength="5000">${esc(obj.text)}</textarea>
 <input type="file" id="textfile" accept=".md,.txt,.csv" hidden><button class="border" id="readTxt">导入 UTF-8 文本</button><small> 最多 5000 字</small>`,btn('saveText','保存',null,'primary'));
 act('readTxt',()=>$('#textfile').click());
 $('#textfile').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   if(f.size>32000||!/\.(txt|md|csv)$/i.test(f.name))return error('请使用 32 KB 以内的文本文件。');
   const s=await f.text();if(s.length>5000||s.includes('\0'))return error('正文过长或格式不正确。');
   $('#libTitle').value=f.name.slice(0,80);$('#libText').value=s
 };
 act('saveText',async()=>{
  const name=$('#libTitle').value.trim(),text=$('#libText').value.trim();if(!name||!text)return error('标题和正文不能为空。');
  if(index<0)db.library.unshift({name,text});else db.library[index]={name,text};
  await write();closePop();if(screen==='files')navigate('files');else notice('资料已保存。')
 })
}
function chooseMaterial(c){
 modal('从资料库选用',`<p class="hint">文字会插入草稿，附件会进入待发送区。发送前可移除。</p>${db.library.map((v,i)=>`<button class="item" data-text="${i}">${icon('book')}<span class="cut">${esc(v.name)}</span></button>`).join('')}${db.files.map((f,i)=>`<button class="item" data-file="${i}">${icon('clip')}<span class="cut">${esc(f.name)}</span></button>`).join('')||''}`,
 btn('addText','新增文字',null,'border')+btn('pickOther','添加附件',null,'primary'));
 act('addText',()=>editMaterial());act('pickOther',()=>{closePop();return chooseFile(c)});
 $$('[data-text]').forEach(b=>b.onclick=()=>{
   const text=[c.draft,db.library[+b.dataset.text].text].filter(Boolean).join('\n');
   if(text.length>5000)return error('合并后的草稿超过 5000 字。');
   closePop();$('#draft').value=text;$('#draft').oninput()
 });
 $$('[data-file]').forEach(b=>b.onclick=()=>{closePop();putDraftFile(c,db.files[+b.dataset.file])})
}
function fileList(){
 const matches=v=>v.name.toLowerCase().includes(filter);
 $('#list').innerHTML=`<div class="crumb">文字资料</div>`+db.library.map((v,i)=>matches(v)?`<button class="item" data-note="${i}">${icon('book')}<span class="cut">${esc(v.name)}</span></button>`:'').join('')+
 `<div class="crumb">附件</div>`+db.files.map((f,i)=>matches(f)?`<button class="item" data-fid="${i}">${icon('clip')}<span class="cut">${esc(f.name)}</span></button>`:'').join('');
 $$('[data-note]').forEach(b=>b.onclick=()=>fileDetail(+b.dataset.note,true));
 $$('[data-fid]').forEach(b=>b.onclick=()=>fileDetail(+b.dataset.fid,false))
}
function fileDetail(i,isText){
 const f=(isText?db.library:db.files)[i];document.body.classList.remove('drawer');
 panel(f.name,`<div class="record"><p class="txt">${isText?esc(f.text):'本机加密保存 · '+size(f.size)}</p></div><div class="flex">${btn('fileUse','放入当前会话草稿',null,'primary')}${btn('fileEdit',isText?'编辑':'另存为',null,'border')}${btn('fileDelete',isText?'删除资料':'移除附件','trash','warn border')}</div>`);
 act('fileDelete',()=>deleteMaterial(i,isText));
 act('fileEdit',()=>isText?editMaterial(i):saveAttachment(f));
 act('fileUse',()=>{const c=current();if(!c)return notice('请先选择会话。');if(isText){if(c.draft)return notice('当前有草稿，请在对话中点资料库按钮插入。');c.draft=f.text}else c.attachment=f;enter(c)})
}
