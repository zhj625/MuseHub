function directState(id){
 if(find(id)?.provider)return configured.has(id)?'接口已配置':'需配置接口';
 const s=slots.get(id);
 if(linked.has(id))return '已接入';
 if(s?.loading)return '连接中';
 if(batch?.queue.some(t=>t.k===id))return '排队中';
 return s?.status||'未打开'
}
// Three separate, display-only dimensions: browser evidence, main binding,
// and saved independent private slots. No read, open, bind or send RPC.
function accountConnectionSnapshot(id){
 const a=find(id),mainStatus=directState(id),provider=!!a?.provider;
 if(provider)return {provider:true,mainStatus,mainLinked:false,childTotal:0,childLinked:0,loginCode:'external',loginLabel:'外部接口'};
 const chats=Array.isArray(db?.chats)?db.chats:[],children=chats.filter(c=>!c.group&&c.privateSession===true&&c.ids?.length===1&&c.ids[0]===id&&c.id!==id);
 const childKeys=new Set(children.map(c=>c.id));
 const keys=new Set([id,...childKeys,...chats.filter(c=>c.group&&c.ids?.includes(id)).map(c=>c.slots?.[id]).filter(Boolean)]);
 const mainLinked=mainStatus==='已接入';
 let browserReady=mainLinked,verify=false;
 for(const k of keys){
  const s=slots.get(k);
  if(s&&s.account!==undefined&&s.account!==id)continue;
  if(linked.has(k))browserReady=true;
  if(opens.has(k)&&s){
   if(s.status==='待登录或验证')verify=true;
   else if(s.status==='待接入')browserReady=true;
  }
 }
 const childLinked=[...childKeys].filter(k=>linked.has(k)&&(!slots.has(k)||slots.get(k).account===undefined||slots.get(k).account===id)).length;
 const loginCode=browserReady&&verify?'conflict':verify?'verify':browserReady?'usable':'unknown';
 const loginLabel=({usable:'聊天页可用',verify:'待登录/验证',conflict:'状态待核对',unknown:'未独立确认'})[loginCode];
 return {provider:false,mainStatus,mainLinked,childTotal:childKeys.size,childLinked,loginCode,loginLabel};
}
function stateBadge(id){
 const v=accountConnectionSnapshot(id),status=v.mainStatus,s=slots.get(id);
 const tone=({'连接中':'blue','加载中':'blue','待接入':'green','待登录或验证':'gold','网页异常':'red','已接入':'violet','待确认':'gold','需重新接入':'gold'})[status]||'gray';
 if(v.provider)return `<span class="pageState ${tone}" title="外部接口，与 Muse 网页登录无关"><i></i>${esc(status)}</span>`;
 const mainLabel=status==='待接入'?'待手动接入':status==='未打开'||status==='已休眠'?'未接入':status;
 const loginTone=({usable:'green',conflict:'gold',verify:'gold',unknown:'gray'})[v.loginCode];
 return `<span class="v4-account-status"><span class="v4-account-login ${loginTone}" title="只依据当前可用聊天页或明确登录验证提示，未独立确认官网登录"><i></i>登录 · ${esc(v.loginLabel)}</span><span class="pageState ${tone}" title="${esc(s?.issue||status)}"><i></i>主聊天 · ${esc(mainLabel)}</span><span class="v4-account-child" title="已接入的独立私聊 / 已保存的独立私聊（包括归档）">独立对话 · <b>${v.childLinked}/${v.childTotal}</b></span></span>${status==='网页异常'&&s?.issue?`<span class="failureNote">${esc(s.issue.slice(0,66))}</span>`:''}`
}
function statsNow(){
 const rows=db.accounts.map(a=>accountConnectionSnapshot(a.id)),states=rows.map(v=>v.mainStatus);
 const n=(...keys)=>states.filter(x=>keys.includes(x)).length;
 const web=rows.filter(v=>!v.provider);
 return {total:states.length,linked:n('已接入'),verify:n('待登录或验证'),check:n('待确认','待接入','需重新接入'),fail:n('网页异常'),loading:n('连接中','加载中','排队中'),closed:n('未打开','已休眠'),
 loginUsable:web.filter(v=>v.loginCode==='usable').length,loginVerify:web.filter(v=>v.loginCode==='verify'||v.loginCode==='conflict').length,loginUnknown:web.filter(v=>v.loginCode==='unknown').length,
 childLinked:web.reduce((sum,v)=>sum+v.childLinked,0),childTotal:web.reduce((sum,v)=>sum+v.childTotal,0)};
}
// One filter/selection boundary for the account workspace. Hidden checkboxes
// retain explicit local selections but are never part of a scoped batch.
function accountBatchMatches(a){
 if(!a)return false;
 const text=typeof filter==='string'?filter.trim().toLowerCase():'';
 const matched=!text||String(a.name||'').toLowerCase().includes(text)||[a.group,a.role,a.note].join(' ').toLowerCase().includes(text);
 if(!matched)return false;
 const scope=$('#scopeFilter')?.value||'all',status=directState(a.id),idle=['已休眠','未打开'].includes(status);
 if(scope==='children')return !a.provider&&accountConnectionSnapshot(a.id).childLinked>0;
 if(scope==='login')return !a.provider&&['verify','conflict'].includes(accountConnectionSnapshot(a.id).loginCode);
 return scope==='all'||(scope==='ready'?status==='已接入':scope==='idle'?idle:scope==='needs'&&!idle&&!['连接中','加载中','排队中','已接入'].includes(status));
}
function accountBatchBoxes(){
 if(typeof screen!=='undefined'&&screen!=='accounts')return [];
 return $$('[data-batch]').filter(x=>{const a=find(x.dataset.batch);return !!(a&&!a.provider&&x.closest('.record'));});
}
function accountBatchVisibleBoxes(){return accountBatchBoxes().filter(x=>!x.disabled&&!x.hidden&&!x.closest('.record').hidden&&accountBatchMatches(find(x.dataset.batch)))}
function accountBatchSelectedIds(){return [...new Set(accountBatchVisibleBoxes().filter(x=>x.checked).map(x=>x.dataset.batch))]}
function accountBatchHiddenCount(){return new Set(accountBatchBoxes().filter(x=>x.checked&&(x.hidden||x.closest('.record').hidden||!accountBatchMatches(find(x.dataset.batch)))).map(x=>x.dataset.batch)).size}
function accountBatchSyncList(){
 if(typeof renderList!=='function'||!$('#list')||typeof screen==='undefined'||screen!=='accounts')return;
 // Do not redraw the center or checkboxes when a status/search result changes.
 const wanted=new Set($$('[data-batch]').filter(x=>!x.closest('.record')?.hidden).map(x=>direct(x.dataset.batch)?.id).filter(Boolean));
 const listed=new Set($$('#list [data-thread]').map(x=>x.dataset.thread));
 if(wanted.size!==listed.size||[...wanted].some(x=>!listed.has(x)))renderList();
}
function batchControls(){
 return `<section class="record batchBox"><div class="row"><h3 class="fill">批量管理</h3>${btn('openPrefs','加载设置','cog','plain')}</div>
 ${resourceControls()}<div id="counts" class="flex"></div><div id="batchProgress"></div>
 <div class="flex bulkButtons">${btn('openEvery','全部打开','login','primary')}${btn('openPicks','打开选中',null,'border')}${btn('linkDirect','打开待手动接入的主聊天',null,'border')}${btn('retryBad','重试失败',null,'border')}${btn('closeEvery','关闭全部网页',null,'plain')}</div>
 <div class="flex" id="batchOps" hidden>${btn('pauseBatch','暂停',null,'pale')}${btn('cancelBatch','取消后续加载',null,'border')}</div>
 <small>只在打开 MuseHub 后加载。主聊天需在官网手动选择并接入；群聊保留原自动接入规则。</small></section>
 <label class="member pickAll"><input id="pickAll" type="checkbox">全选当前结果</label><small id="accountBatchScope" class="hint" role="status" aria-live="polite"></small>`
}
function bindBatchControls(){
 bindResources();
 act('openPrefs',()=>navigate('settings'));
 act('openEvery',()=>startBatch(allDirect(),{auto:false,name:'全部打开'}));
 act('openPicks',()=>startBatch(batchTargets(accountBatchSelectedIds()),{auto:false,name:'打开选中'}));
 act('linkDirect',()=>startBatch(allDirect().filter(t=>!linked.has(t.k)),{name:'打开主聊天（手动接入）',auto:false}));
 act('retryBad',retryFailures);act('closeEvery',()=>releaseAll());
 act('pauseBatch',pauseBatch);act('cancelBatch',cancelBatch);
 $('#pickAll').onchange=e=>{if(typeof privateSessionBusy==='function'&&privateSessionBusy()){updateBatchUI();return;}accountBatchVisibleBoxes().forEach(x=>x.checked=e.target.checked);updateBatchUI()};
 $$('[data-batch]').forEach(x=>x.onchange=updateBatchUI);
 updateBatchUI()
}
function progressLabel(b){
 if(!b)return '';
 if(!b.cancelled&&b.groupLinked!==undefined)return '本批群成员已接入 '+b.groupLinked+'/'+b.total+(b.groupLinked<b.total?' · 请核对未接入成员':'');
 return (b.cancelled?'已取消':b.paused?'已暂停':batch?b.name:b.name+'完成')+' · '+b.done+'/'+b.total
}
function updateBatchUI(){
 if(!db)return;
 const stats=statsNow(),b=batch||lastBatch,privateBusy=typeof privateSessionBusy==='function'&&privateSessionBusy();
 const quick=$('#quickBatch');
 if(quick){
   const summary=`${stats.total} 个账号 · 登录页可用 ${stats.loginUsable} · 主聊天已接入 ${stats.linked} · 独立对话 ${stats.childLinked}/${stats.childTotal}${stats.loginVerify?' · '+stats.loginVerify+' 待登录核对':''}${stats.fail?' · '+stats.fail+' 主聊天异常':''}`;
   quick.title=summary;quick.setAttribute('aria-label','账号管理，'+summary+(batch?'，'+progressLabel(batch):''));
   quick.innerHTML=`<span class="row"><b class="cut fill">${batch?esc(progressLabel(batch)):'账号管理'}</b><small>${stats.total} 个</small>${icon('right')}</span>`;
   quick.onclick=()=>{if(typeof studioDrawerClose==='function')studioDrawerClose(false);else document.body.classList.remove('drawer');navigate('accounts')}
 }
 for(const el of $$('[data-state]'))el.innerHTML=stateBadge(el.dataset.state);
 if(!$('#counts'))return;
 $('#counts').innerHTML=[['全部账号',stats.total],['聊天页可用',stats.loginUsable],['主聊天已接入',stats.linked],['独立已接入 / 总数',stats.childLinked+'/'+stats.childTotal],['待登录核对',stats.loginVerify],['登录未确认',stats.loginUnknown],['主聊天加载中',stats.loading],['主聊天待确认',stats.check],['主聊天异常',stats.fail],['主聊天未打开',stats.closed]].map(([k,n])=>`<span>${k} <b>${n}</b></span>`).join('');
 $('#batchProgress').innerHTML=b?`<div class="row"><span class="fill cut">${esc(progressLabel(b))}</span><small>${b.skipped} 跳过 · ${b.failed} 异常</small></div><progress max="${b.total}" value="${b.done}"></progress>`:'';
 filterResources();
 for(const el of $$('[data-batch]')){
   if(privateBusy&&!el.disabled){el.dataset.privateBusyDisabled='1';el.disabled=true;}
   else if(!privateBusy&&el.dataset.privateBusyDisabled==='1'){delete el.dataset.privateBusyDisabled;el.disabled=false;}
 }
 const picks=accountBatchSelectedIds().length,visible=new Set(accountBatchVisibleBoxes().map(x=>x.dataset.batch)).size,hidden=accountBatchHiddenCount();
 $('#pickAll').disabled=!!privateBusy||!visible;$('#pickAll').checked=visible>0&&picks===visible;$('#pickAll').indeterminate=picks>0&&picks<visible;
 const selection=$('#accountBatchScope');
 if(selection)selection.textContent='当前结果 '+visible+' 个可操作账号，已选 '+picks+' 个'+(hidden?'；另有 '+hidden+' 个已选账号被筛选隐藏，本次不处理。':'。');
 $('#openPicks').textContent='打开选中'+(picks?' ('+picks+')':'');
 for(const k of ['openEvery','openPicks','linkDirect','retryBad','closeEvery'])$('#'+k).disabled=!!privateBusy||!!batch||closingPages;
 for(const id of ['scopeFilter','freeIdle','resource33']){const el=$('#'+id);if(el)el.disabled=!!privateBusy;}
 $('#retryBad').disabled||=!failedPages().length;$('#openPicks').disabled||=!picks;$('#closeEvery').disabled||=!opens.size;
 $('#batchOps').hidden=!batch;$('#pauseBatch').textContent=batch?.paused?'继续':'暂停';
 $('#pauseBatch').disabled=$('#cancelBatch').disabled=!!privateBusy||!!batch?.cancelled;
 accountBatchSyncList();
 if(typeof quota342QueueDisplay==='function')quota342QueueDisplay();
 for(const el of $$('[data-login]')){
   el.disabled=!!privateBusy;el.textContent=directState(el.dataset.login)==='待登录或验证'?'去登录':opens.has(el.dataset.login)?'查看网页':'打开网页'
 }
}
function startupSettings(){
 return `<div class="record"><h3>应用启动</h3>
 <label class="member"><input type="checkbox" id="autoOpen" ${db.prefs.autoOpen?'checked':''}>打开 MuseHub 时自动加载全部账号</label>
 <label class="member"><input type="checkbox" id="autoLink" ${db.prefs.autoLink?'checked':''}>群聊发送前自动接入可核实的空白发言成员（主聊天与已有独立私聊需手动接入）</label>
 <label class="member"><input type="checkbox" id="light" ${db.prefs.light?'checked':''}>轻量启动，优先打开当前会话和置顶账号</label>
 <div class="row"><span class="fill">网页保留目标</span><select id="pageCap">${[0,2,3,5,8,12,16,24].map(n=>opt(n,n?n+' 页':'不限',db.prefs.pageCap||0)).join('')}</select></div>
 <small>轻量启动未设目标时先开 3 个账号。每分钟检查空闲网页，当前会话、任务和草稿可能使页数超过目标。</small>
 <div class="row"><span class="fill">同时加载的页面数</span><select style="width:105px" id="parallel">${[1,2,3,4,5,6].map(n=>opt(n,n+' 个',db.prefs.parallel)).join('')}</select></div>
 <small>仅在打开应用后运行，不随 Windows 开机启动。加载数量从下一批起生效。不填写密码或验证码，不自动发消息。</small></div>`
}
function bindStartupSettings(){
 for(const key of ['autoLink','autoOpen','parallel','light','pageCap'])$('#'+key).onchange=async e=>{
   db.prefs[key]=['parallel','pageCap'].includes(key)?+e.target.value:e.target.checked;await write()
 }
}
