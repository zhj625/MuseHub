let batch=null,lastBatch=null,closingPages=false;
const batchPrivateBusy=()=>typeof privateSessionBusy==='function'&&privateSessionBusy();
const statuses={waiting:'连接中',page:'待确认',editor:'待接入',form:'待登录或验证',failed:'网页异常'};
const batchTargets=(ids,group=null)=>batchPrivateBusy()?[]:[...new Set(ids)].map(id=>{
 const c=group||direct(id);
 return c&&find(id)&&!find(id).provider&&c.ids.includes(id)?{id,c,k:slot(c,id)}:null
}).filter(Boolean);
function startupPages(){
 if(!db.prefs.autoOpen||!db.accounts.length)return;
 return startBatch(batchTargets(favoriteIds()),{name:db.prefs.light?'轻量加载':'启动加载',auto:false})
}
function renderBatch(){
 if(typeof updateBatchUI==='function')updateBatchUI()
}
function pauseBatch(){
 if(batchPrivateBusy()||!batch||batch.cancelled)return;
 batch.paused=!batch.paused;renderBatch()
}
function cancelBatch(){
 if(batchPrivateBusy()||!batch)return;
 batch.cancelled=true;batch.paused=false;batch.queue.length=0;renderBatch()
}
function prioritize(k){
 if(!batch)return;
 const i=batch.queue.findIndex(t=>t.k===k);
 if(i>0)batch.queue.unshift(...batch.queue.splice(i,1))
}
async function prepareMember(t,b){
 const {c,id,k}=t,auto=!!(b.auto&&c.group);
 if(!c.group&&slots.has(k))slots.get(k).pendingAuto=false;
 if(batchPrivateBusy()||byId(c.id)!==c||!find(id)||!c.ids.includes(id)||jobs.has(c.id)||linked.has(k)||(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k)))return 'skipped';
 if(opens.has(k)&&!b.retry&&!auto)return 'skipped';
 if(opens.has(k)&&slots.get(k)?.status==='网页异常')b.recover.add(k);
 const s=slots.get(k)||{chat:c.id,account:id,status:'连接中'};
 slots.set(k,s);s.used=Date.now();s.loading=true;s.issue='';
 if(!opens.has(k)||b.retry)s.status='连接中';
 try{
  renderBatch();
  const result=await call('prepare',{id:k,profile:id,retry:b.retry||b.recover.has(k)?'1':'0',group:c.group?'1':'0',privateSession:c.privateSession===true?'1':'0'});
  if(slots.get(k)!==s)return 'skipped';
  opens.add(k);s.status=statuses[result.area]||'待确认';s.retries=result.attempt;
  if(result.area==='failed'){s.issue=pageFailure(result.reason);s.pendingAuto=!!(auto&&!b.cancelled);return 'failed'}
  s.pendingAuto=!!(!b.cancelled&&auto&&['page','form'].includes(result.area));
  if(!b.cancelled&&auto&&typeof autoAttach==='function'&&result.area==='editor'&&!jobs.has(c.id)&&!linked.has(k))
    await autoAttach(t,s);
  return result.existing&&!auto&&!b.retry?'skipped':'ready'
 }catch(e){
   if(slots.get(k)!==s)return 'skipped';
   s.status='网页异常';s.issue=e.message;return 'failed'
 }finally{s.loading=false}
}
async function startBatch(targets,opts={}){
 if(batchPrivateBusy()||batch||closingPages)return notice('请等待当前会话创建或批量操作完成。');
 if(!targets.length)return notice('没有需要处理的账号。');
 const b=batch={forChat:opts.forChat,queue:targets.slice(),recover:new Set(),errors:new Set(),total:targets.length,name:opts.name||'批量打开',auto:!!opts.auto,retry:!!opts.retry,
   paused:false,cancelled:false,done:0,ready:0,skipped:0,failed:0,active:0,peak:0,first:targets[0].id};
 lastBatch=b;
 async function worker(){
   while(!b.cancelled&&b.queue.length){
    if(b.paused||((b.retry||b.errors.size)&&b.active>0)){await sleep(mode?30:180);continue}
    const t=b.queue.shift();
    b.active++;b.peak=Math.max(b.peak,b.active);
    try{const state=await prepareMember(t,b);b[state]++;if(state==='failed')b.errors.add(t.k)}
    finally{b.active--;b.done++;renderBatch()}
   }
 }
 try{
  if(targets.some(t=>t.c.group))await write();
  renderBatch();
  await Promise.all(Array.from({length:Math.min(b.retry?1:db.prefs.parallel,b.total)},async(_,i)=>{
    if(i&&!['--batch','--verify'].includes(mode))await sleep(i*1250);
    return worker()
  }));
  return b
 }finally{
   if(b.auto&&targets.every(t=>t.c.group))b.groupLinked=targets.filter(t=>linked.has(t.k)).length;
   batch=null;renderBatch();update();
   if(!b.cancelled&&typeof afterBatch==='function')afterBatch(b);
   notice(b.cancelled?'已取消后续加载，已打开的网页保留。':b.groupLinked!==undefined?progressLabel(b):b.name+'完成 · '+b.done+'/'+b.total+'，跳过 '+b.skipped+'，异常 '+b.failed)
 }
}
async function autoAttach({c,id,k},s){
 // Main chat and existing independent private chats must be chosen and bound manually.
 // Only the original group workflow may use the generic automatic attach path.
 if(!c?.group||!c.ids.includes(id)||c.slots?.[id]!==k){s.pendingAuto=false;return;}
 if(batchPrivateBusy()||s.binding||s.status!=='待接入'||!opens.has(k)||linked.has(k)||jobs.has(c.id)||byId(c.id)!==c||closingPages||(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k)))return;
 s.pendingAuto=false;s.binding=true;
 try{
   await call('autoBind',{id:k});
   if(slots.get(k)===s&&linked.has(k)){s.issue='';s.status='已接入'}
 }catch(e){
   if(!linked.has(k)&&slots.get(k)===s){s.issue=e.message;if(s.status==='待接入')s.status='待确认'}
 }finally{s.binding=false;renderBatch()}
}
function inspectStatus(m,s){
 if(m.event==='bind'){s.issue='';s.pendingAuto=false}
 if(m.event==='web'){
   s.retries=m.retries||0;
   if(m.status==='网页异常')s.issue=pageFailure(m.reason);
   else if(!s.loading&&['待登录或验证','待接入','待确认'].includes(m.status))s.issue='';
   if(m.status!=='网页异常'&&m.status!=='连接中'&&lastBatch?.errors?.delete(m.id))lastBatch.failed=lastBatch.errors.size;
   if(m.status==='待登录或验证'&&linked.has(m.id))linked.delete(m.id);
   const c=byId(s.chat);
   if(!c?.group)s.pendingAuto=false;
   if(!batchPrivateBusy()&&c?.group&&s.pendingAuto&&m.status==='待接入'&&!s.loading&&db.prefs.autoLink){
     setTimeout(()=>{const currentChat=byId(s.chat);if(!batchPrivateBusy()&&currentChat===c&&currentChat.group&&slots.get(m.id)===s&&s.pendingAuto&&!s.loading)autoAttach({c:currentChat,id:s.account,k:m.id},s)},400)
   }
 }
 renderBatch()
}
function allDirect(){return batchTargets(db.accounts.map(a=>a.id))}
function failedPages(){
 if(batchPrivateBusy())return [];
 const list=[];
 for(const [k,s] of slots){
   const c=byId(s.chat);
   if(c&&!c.privateSession&&s.status==='网页异常'&&!linked.has(k)&&!jobs.has(c.id)&&c.ids.includes(s.account)&&slot(c,s.account)===k&&!(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k)))
     list.push({c,id:s.account,k})
 }
 return list
}
let needsReconnect=false;
function retryFailures(){
 return startBatch(failedPages(),{retry:true,auto:db.prefs.autoLink,name:'重试失败页'})
}
function afterBatch(){
 if(!batchPrivateBusy()&&needsReconnect&&navigator.onLine&&failedPages().length&&!closingPages){
   needsReconnect=false;setTimeout(()=>{if(!batchPrivateBusy()&&!batch&&!closingPages&&failedPages().length)retryFailures()},600)
 }
}
function observeNetwork(){
 window.addEventListener('offline',()=>{needsReconnect=true;notice('网络已断开，恢复后只重试加载失败的页面。')});
 window.addEventListener('online',()=>{
   needsReconnect=true;
   if(!batch){if(failedPages().length)afterBatch();else needsReconnect=false}
 })
}
async function releaseAll(ask=true){
 if(batchPrivateBusy()||closingPages||batch)return notice('请等待当前会话创建或批次结束。');
 if(jobs.size)return notice('请先停止发送、接力或预约。');
 if(typeof dispatch31Busy==='function'&&dispatch31Busy())return notice('上一轮发送仍在结束，请稍后关闭网页。');
 if(!opens.size)return notice('当前没有打开的网页。');
 if(ask&&!confirm('关闭所有私聊和群聊网页？请先保存网页草稿。登录配置会保留，不会退出账号。'))return;
 closingPages=true;needsReconnect=false;
 try{
   for(const k of [...opens]){
     if(typeof dispatch31Holding==='function'&&dispatch31Holding(null,k))throw Error('该网页仍在结束上一轮发送，请稍后再试。');
     await sleepSlot(k)
   }
   lastBatch=null;notice('网页已关闭，登录目录已保留。')
 }finally{closingPages=false;renderBatch();update()}
}
function pageFailure(reason){
 const errors={'空白页':'网页返回后仍无可见内容，点查看网页可重新检查。',ConnectionAborted:'连接中断',ConnectionReset:'连接被重置',Timeout:'等待网页超时',HostNameNotResolved:'无法解析网站地址',blocked:'页面跳转被拦截',Disconnected:'网络已断开',CannotConnect:'无法连接到网站'};
 return errors[reason]||reason||'页面未能加载'
}
