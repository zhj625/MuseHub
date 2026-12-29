function richText(text){
 const inline=s=>esc(s).replace(/\x60([^\x60\n]{1,800})\x60/g,'<code>$1</code>').replace(/\*\*([^*\n]{1,800})\*\*/g,'<strong>$1</strong>');
 const rows=String(text).split('\n'),out=[];
 const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(x=>inline(x.trim()));
 for(let i=0;i<rows.length;i++){
  const line=rows[i];
  if(line.startsWith('\x60\x60\x60')){
   const code=[];while(++i<rows.length&&!rows[i].startsWith('\x60\x60\x60'))code.push(rows[i]);
   out.push('<div class="codeBox"><button class="copyCode">复制代码</button><pre>'+esc(code.join('\n'))+'</pre></div>');continue
  }
  if(line.includes('|')&&/^[\s|:-]+$/.test(rows[i+1]||'')&&rows[i+1].includes('---')){
    let grid='<div class="gridScroll"><table><thead><tr><th>'+cells(line).join('</th><th>')+'</th></tr></thead><tbody>';i++;
    while(i+1<rows.length&&rows[i+1].includes('|'))grid+='<tr><td>'+cells(rows[++i]).join('</td><td>')+'</td></tr>';
    out.push(grid+'</tbody></table></div>');continue
  }
  out.push(/^#{1,4} /.test(line)?'<b class="sectionLabel">'+inline(line.replace(/^#+ /,''))+'</b>':inline(line.replace(/^[-*] /,'• ')))
 }
 return out.join('\n')
}
// The current Studio edition is light-only. Preserve the legacy preference in storage for rollback.
const studioPresentationTheme='light';
function appearance(){
 document.body.classList.toggle('night',studioPresentationTheme==='legacy'&&!!db.prefs.dark);
 document.documentElement.style.setProperty('--reading',(db.prefs.large?17:14)+'px')
}
function readingPrefs(){
 const legacy='<label class="member"><input type="checkbox" id="dark" '+(db.prefs.dark?'checked':'')+'>深色界面</label>';
 const theme=studioPresentationTheme==='legacy'?legacy:'<input type="checkbox" id="dark" hidden disabled '+(db.prefs.dark?'checked':'')+'><div class="studio-theme-note">'+icon('cog')+'本版固定亮色界面 · 旧外观偏好已保留</div>';
 return theme+['large','alerts'].map((k,i)=>'<label class="member"><input type="checkbox" id="'+k+'" '+(db.prefs[k]?'checked':'')+'>'+['放大消息文字','后台新回复通知（隐藏正文）'][i]+'</label>').join('')
}
async function readDocument(){
 const item=await call('document');if(item)previewDoc(item)
}
function previewDoc(item){
 modal('本地预览','<input id="docTitle" maxlength="80" value="'+esc(item.name.slice(0,80))+'"><small>'+(item.cut?'预览已截断。':'')+'只提取文本和表格值，最多选用 5000 字。保存后不会自动发送。</small><textarea rows="11" id="docPreview">'+esc(item.text)+'</textarea>',
 btn('keepDoc','存入资料库',null,'primary'));
 act('keepDoc',async()=>{
  const el=$('#docPreview'),name=$('#docTitle').value.trim(),body=el.value;
  const text=(el.selectionStart!==el.selectionEnd?body.slice(el.selectionStart,el.selectionEnd):body).trim();
  if(!name||!text||text.length>5000)return error('请输入标题，选择或保留 1 至 5000 字。');
  const b=$('#keepDoc');if(b.disabled)return;b.disabled=true;
  const item={name,text};db.library.unshift(item);
  try{await write()}catch(e){db.library=db.library.filter(m=>m!==item);throw e}finally{b.disabled=false}
  closePop();navigate('files');notice('已存入本地资料库。')
 })
}
