function directState(id){
 if(find(id)?.provider)return configured.has(id)?'接口已配置':'需配置接口';
 const s=slots.get(id);
 if(linked.has(id))return '已接入';
 if(s?.loading)return '连接中';
 if(batch?.queue.some(t=>t.k===id))return '排队中';
 return s?.status||'未打开'
}
function stateBadge(id){
 const status=directState(id),s=slots.get(id);
 const tone=({'连接中':'blue','加载中':'blue','待接入':'green','待登录或验证':'gold','网页异常':'red','已接入':'violet','待确认':'gold','需重新接入':'gold'})[status]||'gray';
 return `<span class="pageState ${tone}" title="${esc(s?.issue||status)}"><i></i>${esc(status)}</span>${status==='网页异常'&&s?.issue?`<span class="failureNote">${esc(s.issue.slice(0,66))}</span>`:''}`
}
function statsNow(){
 const states=db.accounts.map(a=>directState(a.id));
 const n=(...keys)=>states.filter(x=>keys.includes(x)).length;
 return {total:states.length,linked:n('已接入'),verify:n('待登录或验证'),check:n('待确认','待接入','需重新接入'),fail:n('网页异常'),loading:n('连接中','加载中','排队中'),closed:n('未打开','已休眠')}
}
// One filter/selection boundary for the account workspace. Hidden checkboxes
// retain explicit local selections but are never part of a scoped batch.
function accountBatchMatches(a){
 if(!a)return false;
 const text=typeof filter==='string'?filter.trim().toLowerCase():'';
 const matched=!text||String(a.name||'').toLowerCase().includes(text)||[a.group,a.role,a.note].join(' ').toLowerCase().includes(text);
 if(!matched)return false;
 const scope=$('#scopeFilter')?.value||'all',status=directState(a.id),idle=['已休眠','未打开'].includes(status);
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
   quick.innerHTML=`<span class="row"><b class="fill">${batch?esc(progressLabel(batch)):'账号概览'}</b>${icon('right')}</span><small>${stats.total} 个账号 · 私聊已接入 ${stats.linked}${stats.verify?' · '+stats.verify+' 待登录':''}${stats.fail?' · '+stats.fail+' 异常':''}</small>`;
   quick.onclick=()=>{if(typeof studioDrawerClose==='function')studioDrawerClose(false);else document.body.classList.remove('drawer');navigate('accounts')}
 }
 for(const el of $$('[data-state]'))el.innerHTML=stateBadge(el.dataset.state);
 if(!$('#counts'))return;
 $('#counts').innerHTML=[['全部',stats.total],['加载中',stats.loading],['已接入',stats.linked],['待登录',stats.verify],['待确认',stats.check],['异常',stats.fail],['未打开',stats.closed]].map(([k,n])=>`<span>${k} <b>${n}</b></span>`).join('');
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
