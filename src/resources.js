function resourceControls(){
 return '<div class="flex toolsRow"><select aria-label="账号状态筛选" id="scopeFilter"><option value="all">全部账号</option><option value="ready">私聊已接入</option><option value="needs">需要处理</option><option value="idle">未打开或休眠</option></select><button id="freeIdle" class="border">释放空闲网页</button>'+ (typeof resource33Panel==='function'?'<button id="resource33" class="border">资源诊断</button>':'') +'<small id="footprint"></small></div>'
}
function filterResources(){
 const f=$('#scopeFilter');if(!f||typeof privateSessionBusy==='function'&&privateSessionBusy())return;
 for(const row of $$('[data-batch]')){
  const s=directState(row.dataset.batch),idle=['已休眠','未打开'].includes(s);
  const show=f.value==='all'||(f.value==='ready'?s==='已接入':f.value==='idle'?idle:!idle&&!['连接中','加载中','排队中','已接入'].includes(s));
  row.closest('.record').hidden=!show;
  if(!show)row.checked=false
 }
}
async function measure(){
 const r=await call('footprint');
 if($('#footprint'))$('#footprint').textContent=r.views+' 个网页 · 主进程 '+r.mb+' MB（不含网页进程）'
}
function safeToSleep(k,s){
 const c=byId(s.chat);
 return c&&!(typeof privateSessionBusy==='function'&&privateSessionBusy())&&opens.has(k)&&linked.has(k)&&!batch&&!closingPages&&!s.loading&&!s.binding&&docked!==k&&
   !(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k))&&
  current()!==c&&!jobs.has(c.id)&&!preparing.has(c.id)&&!checking.has(c.id)&&!c.draft&&!c.attachment&&!c.quote&&
  !c.msgs.some(p=>p.receipts?.[s.account]?.slot===k&&!p.receipts[s.account].done)
}
let freeing=false;
async function trimPages(manual=false){
 if((typeof privateSessionBusy==='function'&&privateSessionBusy())||freeing||batch||closingPages)return manual&&notice('请等待当前会话创建或网页操作完成。');
 const limit=Number(db.prefs.pageCap)||0;
 if(!manual&&!limit)return;
 freeing=true;let n=0;
 try{
  for(const [k,s] of [...slots].sort((a,b)=>a[1].used-b[1].used)){
   if(!manual&&opens.size<=limit)break;
   if(!safeToSleep(k,s))continue;
   try{await page(k,'check');if(safeToSleep(k,s)){await sleepSlot(k);n++}}catch{}
  }
 }finally{freeing=false;update()}
 if(manual){notice('释放了 '+n+' 个空闲网页，保留登录配置。');await measure()}
}
function favoriteIds(){
 const recent=current()?.ids||[],pinned=db.chats.filter(c=>c.pinned&&!c.hidden).flatMap(c=>c.ids);
 const order=[...db.accounts].sort((a,b)=>(direct(b.id)?.when||0)-(direct(a.id)?.when||0));
 const n=Number(db.prefs.pageCap)||3;
 return [...new Set([...recent,...pinned,...order.map(a=>a.id)])].filter(id=>!find(id)?.provider).slice(0,db.prefs.light?n:db.accounts.length)
}
function bindResources(){
 $('#scopeFilter').onchange=()=>{if(!(typeof privateSessionBusy==='function'&&privateSessionBusy()))updateBatchUI();};
 act('freeIdle',()=>trimPages(true));if(typeof resource33Panel==='function')act('resource33',()=>{if(!(typeof privateSessionBusy==='function'&&privateSessionBusy()))return resource33Panel();});if(!(typeof privateSessionBusy==='function'&&privateSessionBusy()))measure().catch(()=>{})
}
