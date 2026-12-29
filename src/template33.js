// 3.3 portable workflow exchange. The portable format has no room for local
// account IDs, configuration, login records, history, prompts or attachments.
const template33Modes=new Set(['command','parallel','review','smart','all','free','only','round','lead','debate','vote']);
const template33MaxBytes=24000,template33MaxMembers=32;
const template33Obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function template33Assert(ok,message='可移植模板格式、版本或范围不受支持，未导入。'){if(!ok)throw Error(message)}
function template33Fields(x,required,optional=[]){
 template33Assert(template33Obj(x)&&required.every(k=>Object.prototype.hasOwnProperty.call(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k)));
}
const template33Normalize=s=>String(s??'').normalize('NFKC').toLowerCase();
function template33Text(v,max,privateTerms,role=false){
 template33Assert(typeof v==='string'&&v.length<=max&&(!role||v.trim().length>0),'角色文字为空或超过允许长度。');
 // Invisible direction/control characters or private identifiers/paths must
 // never be silently carried inside otherwise permitted free text.
 const text=template33Normalize(v);
 template33Assert(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u034f\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u.test(text)&&(!role||!/[\r\n\t]/.test(text)),'角色文字含不可见控制字符，未导入或导出。');
 template33Assert(!/[a-f0-9]{12}|[a-z]:[\\/]|\\\\|file:\/\/|https?:\/\/|\/(?:home|users|mnt|tmp|var|private|root|documents|desktop)\/|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b(?:sk|ghp|gho|github_pat|xox[bpasr])[-_][a-z0-9_-]{8,}|\bakia[a-z0-9]{16}\b|\bbearer\s+[a-z0-9._-]{8,}|(?:api[ _-]?key|token|password|secret|密钥|密码|凭据|账号|account[ _-]?id|provider|endpoint|login|slot|url)["']?\s*[:=：]\s*\S+/i.test(text),'角色文字疑似含本地标识、私有地址、路径或凭据，请删减后再试。');
 for(const raw of privateTerms||[]){const term=template33Normalize(raw).trim();if(term.length)template33Assert(!text.includes(term),'角色文字含本机账号名称或标识，请删减后再试。')}
 return v;
}
function template33Validate(t,privateTerms=[]){
 template33Fields(t,['format','version','mode','rounds','hostIndex','members']);
 template33Assert(t.format==='MuseHubWorkflow'&&t.version===1&&template33Modes.has(t.mode)&&Number.isInteger(t.rounds)&&t.rounds>=1&&t.rounds<=6&&Array.isArray(t.members)&&t.members.length>=2&&t.members.length<=template33MaxMembers);
 template33Assert(Number.isInteger(t.hostIndex)&&t.hostIndex>=-1&&t.hostIndex<t.members.length);
 for(const v of t.members){
  template33Fields(v,[],['role','brief']);
  if(Object.prototype.hasOwnProperty.call(v,'role'))template33Text(v.role,24,privateTerms,true);
  if(Object.prototype.hasOwnProperty.call(v,'brief'))template33Text(v.brief,400,privateTerms);
 }
 template33Assert(new TextEncoder().encode(JSON.stringify(t)).length<=template33MaxBytes,'模板超过 24 KB，未导入。');
 return t;
}
// JSON.parse silently drops a duplicate key. Reject duplicate property names
// (including escaped spellings), excessive nesting and malformed JSON before
// accepting a schema; never merge arbitrary parsed objects.
function template33UniqueKeys(raw){
 let i=0;
 const ws=()=>{while(/\s/.test(raw[i]||'')&&i<raw.length)i++};
 function string(){
  const start=i++;while(i<raw.length){
   const ch=raw[i++];if(ch==='\\'){i++;continue}if(ch==='"')return JSON.parse(raw.slice(start,i));
  }
  throw Error('JSON 字符串无效。')
 }
 function value(depth){
  template33Assert(depth<=8,'模板嵌套过深，未导入。');ws();
  const ch=raw[i];
  if(ch==='"'){string();return}
  if(ch==='{'){
   i++;ws();const keys=new Set();if(raw[i]==='}'){i++;return}
   while(i<raw.length){ws();const k=string();template33Assert(!keys.has(k),'模板含重复字段，未导入。');keys.add(k);ws();i++;value(depth+1);ws();if(raw[i++]==='}')return}
  }else if(ch==='['){
   i++;ws();if(raw[i]===']'){i++;return}
   while(i<raw.length){value(depth+1);ws();if(raw[i++]===']')return}
  }else while(i<raw.length&&!/[\s,\]}]/.test(raw[i]))i++;
 }
 value(0);
}
function template33Parse(raw,privateTerms=[]){
 template33Assert(typeof raw==='string'&&raw.length>0&&raw.length<=template33MaxBytes&&new TextEncoder().encode(raw).length<=template33MaxBytes,'模板为空或超过 24 KB，未导入。');
 let t;try{t=JSON.parse(raw)}catch{throw Error('模板不是有效 JSON，未导入。')}
 template33UniqueKeys(raw);
 return template33Validate(t,privateTerms);
}
// Build a new object by explicit fields. Custom text is absent unless the
// operator separately selects and supplies each edited text range.
function template33Export(local,choices=[],privateTerms=[]){
 template33Assert(template33Obj(local)&&template33Modes.has(local.mode)&&Array.isArray(local.members)&&local.members.length>=2&&local.members.length<=template33MaxMembers&&new Set(local.members).size===local.members.length);
 template33Assert(local.host===''||local.members.includes(local.host));
 template33Assert(Array.isArray(choices)&&choices.length<=local.members.length);
 const members=local.members.map((_,i)=>{
  const v=choices[i]||{},result={};
  if(v.includeRole===true)result.role=template33Text(v.role,24,privateTerms,true);
  if(v.includeBrief===true)result.brief=template33Text(v.brief,400,privateTerms);
  return result;
 });
 const t={format:'MuseHubWorkflow',version:1,mode:local.mode,rounds:local.rounds,hostIndex:local.host===''?-1:local.members.indexOf(local.host),members};
 return template33Parse(JSON.stringify(t,null,2),privateTerms);
}
// The local menu uses existing group order for mode semantics. A portable
// mapping must explicitly match every existing member, in that order, rather
// than changing the group's roster or reordering its historical slots.
function template33Plan(c,t,mapping,confirmed,roster,privateTerms=[]){
 template33Assert(confirmed===true,'尚未确认成员映射，未应用。');
 template33Validate(t,privateTerms);
 template33Assert(c?.group&&Array.isArray(c.ids)&&Array.isArray(roster)&&Array.isArray(mapping)&&mapping.length===t.members.length&&c.ids.length===t.members.length&&new Set(mapping).size===mapping.length&&Array.from(mapping).every((id,i)=>typeof id==='string'&&/^[A-F0-9]{12}$/.test(id)&&id===c.ids[i]&&roster.includes(id)),'成员数量、账号或顺序不匹配，未应用。请逐位映射当前群现有成员。');
 const roles=structuredClone(c.roles||{});
 for(let i=0;i<mapping.length;i++){
  const member=t.members[i],id=mapping[i];
  if(Object.keys(member).length){
   roles[id]={...roles[id]};
   if(Object.prototype.hasOwnProperty.call(member,'role'))roles[id].role=member.role;
   if(Object.prototype.hasOwnProperty.call(member,'brief'))roles[id].brief=member.brief;
  }
 }
 return {kind:t.mode,rounds:t.rounds,host:t.hostIndex===-1?'':mapping[t.hostIndex],roles};
}
const template33LocalTerms=()=>((db.accounts||[]).flatMap(a=>[a.id,a.name]).filter(x=>typeof x==='string'));
const template33Stamp=c=>JSON.stringify([c.id,c.epoch,c.ids,c.kind,c.rounds,c.host,c.roles]);
function template33ExportCurrent(c){return template33ExportDialog(workflows32Capture(c,'可移植预览'))}
function template33ExportDialog(local,prior=[]){
 const fields=local.members.map((_,i)=>{
  const source=local.assignments?.[i]||{},v=prior[i]||{};
  return '<div class="record"><b>位置 '+(i+1)+'</b><label class="member"><input type="checkbox" data-template33-role="'+i+'" '+(v.includeRole?'checked':'')+'>选入以下角色文字</label><input data-template33-roletext="'+i+'" maxlength="24" value="'+esc(v.role??source.role??'')+'"><label class="member"><input type="checkbox" data-template33-brief="'+i+'" '+(v.includeBrief?'checked':'')+'>选入以下职责文字</label><textarea data-template33-brieftext="'+i+'" rows="3" maxlength="400">'+esc(v.brief??source.brief??'')+'</textarea></div>'
 }).join('');
 modal('导出可移植工作流','<p class="hint">默认仅包含顺序位置、模式、轮数和主持位置，不含账号名称、ID、私有资料、历史、凭据、配置或角色手写文字。下面的文字只有逐项勾选后才会进入预览；可以先删减或改写。不要包含私人内容。</p>'+fields,btn('template33Preview','预览准确 JSON',null,'primary'));
 act('template33Preview',()=>{
  const choices=local.members.map((_,i)=>({includeRole:!!$('[data-template33-role="'+i+'"]').checked,role:$('[data-template33-roletext="'+i+'"]').value,includeBrief:!!$('[data-template33-brief="'+i+'"]').checked,brief:$('[data-template33-brieftext="'+i+'"]').value}));
  const t=template33Export(local,choices,[...template33LocalTerms(),...local.members]),raw=JSON.stringify(t,null,2);
  modal('可移植工作流 · 导出预览','<p class="hint">以下是实际复制的完整明文。请再核对所选文字；取消不会复制、保存或发送任何内容。</p><textarea id="template33Raw" rows="15" readonly>'+esc(raw)+'</textarea>',btn('template33ExportBack','返回删减',null,'border')+btn('template33Copy','复制此 JSON',null,'primary'));
  act('template33ExportBack',()=>template33ExportDialog(local,choices));act('template33Copy',async()=>{await call('copy',{text:raw});notice('已复制所预览的 JSON，未发送。')})
 });
}
function template33Import(c){
 if(!roles32GroupReady(c))return notice('群尚不可编辑，请结束任务或释放网页后再导入。');
 const stamp=template33Stamp(c),owner=db;
 modal('导入可移植工作流','<p class="hint">粘贴受支持的 JSON。预览不会保存、创建账号、加入成员或发送消息。未知字段会拒绝导入。</p><textarea id="template33Paste" maxlength="'+template33MaxBytes+'" rows="15"></textarea>',btn('template33Parse','解析并预览',null,'primary'));
 act('template33Parse',()=>{
  const t=template33Parse($('#template33Paste').value,template33LocalTerms());
  if(db!==owner||!roles32GroupReady(c)||template33Stamp(c)!==stamp)return error('当前群已变化，未应用。');
  if(c.ids.length!==t.members.length)return error('模板成员数与当前群不一致，未应用。');
  template33Mapping(c,t,stamp,owner)
 });
}
function template33Mapping(c,t,stamp,owner){
 const options='<option value="">请选择当前群成员</option>'+c.ids.map(id=>'<option value="'+esc(id)+'">'+esc(find(id)?.name||'现有成员')+'</option>').join('');
 modal('映射并确认导入','<p class="hint">仅改变工作模式、轮数、主持位置与明确包含的角色字段，未包含的角色内容保持原样。必须按当前群成员顺序逐位映射，不会重排列队、改成员或自动执行。确认仅保存群设置。</p><p>模式 '+esc(kinds[t.mode]||t.mode)+' · '+t.rounds+' 轮 · 主持位置 '+(t.hostIndex===-1?'默认':t.hostIndex+1)+'</p>'+
 t.members.map((v,i)=>'<div class="record"><b>位置 '+(i+1)+'</b><select data-template33-member="'+i+'">'+options+'</select><p>角色：'+esc(v.role??'保留原样')+'<br>职责：'+esc(v.brief??'保留原样')+'</p></div>').join(''),btn('template33Apply','确认应用（不发送）',null,'primary'));
 let busy=false;
 act('template33Apply',async()=>{
  if(busy)return;
  if(db!==owner||!roles32GroupReady(c)||template33Stamp(c)!==stamp)return error('当前群已变化，未应用。');
  const mapping=t.members.map((_,i)=>$('[data-template33-member="'+i+'"]').value),roster=(db.accounts||[]).map(a=>a.id);
  const next=template33Plan(c,t,mapping,true,roster,template33LocalTerms()),old={kind:c.kind,rounds:c.rounds,host:c.host,roles:c.roles};
  busy=true;Object.assign(c,next);
  try{await write()}catch(e){Object.assign(c,old);throw e}finally{busy=false}
  closePop();if(current()===c&&screen==='inbox')showChat();else refresh(c);notice('工作流已应用，未发送消息。');
 });
}
if(typeof module==='object'&&module.exports)module.exports={template33Parse,template33Validate,template33Export,template33Plan};
