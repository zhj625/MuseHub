// Local resource diagnostics. Only bounded aggregate numbers enter this view.
const resource33Number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const resource33Int=x=>Number.isSafeInteger(x)&&x>=0?x:null;
function resource33HostView(raw){
 const r=raw&&typeof raw==='object'?raw:{},coverage=['webview2','host-only','unknown'].includes(r.processCoverage)?r.processCoverage:'unknown';
 return {webviews:resource33Int(r.webviews),browserProcesses:resource33Int(r.browserProcesses),
  browserWorkingSetBytes:coverage==='webview2'?resource33Number(r.browserWorkingSetBytes):null,
  hostWorkingSetBytes:resource33Number(r.hostWorkingSetBytes),sampledAt:resource33Number(r.sampledAt)<=8640000000000000?resource33Number(r.sampledAt):null,
  processCoverage:coverage};
}
function resource33Snapshot(){
 const now=Date.now(),stages={preparing:0,scheduled:0,queued:0,running:0,paused:0,approval:0,review:0,stopping:0,other:0};
 const values=typeof jobs!=='undefined'?[...jobs.values()]:[];
 let oldestTaskMs=null;
 for(const j of values){
  if(j.stopped||j.cancelled)stages.stopping++;
  else if(j.approval)stages.approval++;
  else if(j.waiting)stages.review++;
  else if(j.paused)stages.paused++;
  else if(Number.isFinite(j.when)&&j.when>now)stages.scheduled++;
  else if(j.phase==='排队等待全局许可')stages.queued++;
  else if(j.busy)stages.running++;
  else if(j.phase==='准备中'||j.phase==='准备下一位')stages.preparing++;
  else stages.other++;
  if(Number.isFinite(j.start)&&j.start>=0){const ms=Math.max(0,now-j.start);oldestTaskMs=oldestTaskMs===null?ms:Math.max(oldestTaskMs,ms)}
 }
 return {sampledAt:now,dispatch:typeof dispatch33Stats==='function'?dispatch33Stats():null,
   tasks:{total:values.length,stages,oldestTaskMs,preparingChats:typeof preparing!=='undefined'?preparing.size:null,checkingChats:typeof checking!=='undefined'?checking.size:null}};
}
const resource33Value=x=>resource33Number(x)===null?'未知':String(x);
const resource33Ms=x=>resource33Number(x)===null?'未知':(Math.round(x*1000)/1000)+' ms';
const resource33Mb=x=>resource33Number(x)===null?'未知':(Math.round(x/1048576*10)/10)+' MiB';
const resource33Time=x=>resource33Number(x)===null||x>8640000000000000?'未知':new Date(x).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
function resource33Pairs(xs){return '<div class="flex">'+xs.map(([label,n])=>'<div class="box"><b>'+label+'</b><br>'+resource33Value(n)+'</div>').join('')+'</div>'}
function resource33Timing(t){
 const rows=[['入队至开始',t.queue],['本地验证和加锁开销',t.overhead],['持锁执行至结算',t.active],['入队至结算',t.total],['入队至未执行拒绝',t.dropped]];
 return '<div class="gridScroll"><table><thead><tr><th>阶段</th><th>样本</th><th>P50</th><th>P95</th></tr></thead><tbody>'+rows.map(([label,v])=>'<tr><td>'+label+'</td><td>'+resource33Value(v.samples)+'</td><td>'+resource33Ms(v.p50Ms)+'</td><td>'+resource33Ms(v.p95Ms)+'</td></tr>').join('')+'</tbody></table></div>';
}
function resource33LocalHtml(s){
 const d=s.dispatch,t=s.tasks,st=t.stages;
 return '<p class="hint" id="resource33Scope">仅本机聚合诊断，不读取账号资料、消息、网址、令牌或进程标识；刷新不发消息、不打开网页、不改变并发上限。</p>'+
 '<div class="record"><h3>全局发送队列</h3>'+
 (d?resource33Pairs([['活跃（上限 '+d.max+'）',d.active],['排队',d.queued],['本次启动峰值',d.peak],['账号独占锁',d.accountLocks],['网页独占锁',d.slotLocks]])+
 '<p>最久排队 '+resource33Ms(d.oldestQueueMs)+' · 最久持锁 '+resource33Ms(d.oldestActiveMs)+'</p><h3>排队等待原因（可能重叠）</h3>'+
 resource33Pairs([['已达全局上限',d.waiting.capacity],['账号锁',d.waiting.account],['网页锁',d.waiting.slot],['较早请求预留',d.waiting.predecessor]])+
 '<p class="hint">取消仅阻止未开始的工作，已开始的操作须等原操作结算后才释放锁。</p>':'<p>当前队列统计未知。</p>')+'</div>'+
 '<div class="record"><h3>任务阶段（按本地任务聚合）</h3>'+
 resource33Pairs([['任务总数',t.total],['准备',st.preparing],['预约',st.scheduled],['排队',st.queued],['执行中',st.running],['暂停',st.paused],['待分工确认',st.approval],['待核对',st.review],['停止中',st.stopping],['其他',st.other],['接入检查',t.preparingChats],['核对回复',t.checkingChats]])+
 '<p>最久任务 '+resource33Ms(t.oldestTaskMs)+'。任务阶段与发送请求并非一一对应。</p></div>'+
 (d?'<div class="record"><h3>本次启动累计</h3>'+resource33Pairs([['已入队',d.enqueued],['入队前拒绝',d.preRejected],['排队取消或拒绝',d.dropped],['已开始',d.started],['执行正常结算',d.settledOk],['执行异常结算',d.settledFailed]])+
 '<p class="hint">执行正常结算不代表送达确认。计数仅本次应用进程，不跨重启保存。</p></div>'+
 '<div class="record"><h3>本地耗时（最近 '+d.sampleLimit+' 样本/阶段）</h3>'+resource33Timing(d.timing)+
 '<p class="hint">P50/P95为各阶段样本的中位/95百分位。排队时间含等待；本地开销仅含候选校验与锁操作，不含网页生成时间。执行与全程含网页或接口的实际等待。</p></div>':'')+
 '<p class="hint">本地采样 '+resource33Time(s.sampledAt)+'；使用“刷新”获取当前快照。</p>';
}
function resource33HostHtml(raw){
 const h=resource33HostView(raw),scope=h.processCoverage==='webview2'?'当前 WebView2 环境进程完整采样':h.processCoverage==='host-only'?'浏览器进程未能完整采样，仅已确认的本机进程值':'采样覆盖范围未知';
 return resource33Pairs([['已管理 WebView',h.webviews],['环境进程数',h.browserProcesses]])+
 '<p>主进程工作集 '+resource33Mb(h.hostWorkingSetBytes)+' · WebView2 环境工作集 '+resource33Mb(h.browserWorkingSetBytes)+'</p>'+
 '<p class="hint">'+scope+' · 采样 '+resource33Time(h.sampledAt)+'。已管理 WebView 数含主界面和账号视图，不单计登录弹窗；登录相关进程可能计入环境进程。共享工作集可能重复统计，并非整台电脑或系统总内存。</p>';
}
let resource33Probe=null,resource33Generation=0;
function resource33ReadHost(){
 if(!resource33Probe){
   // Share one bounded read per probe, not a separate deadline per panel.
   // Timeout only detaches this local read; it does not cancel an underlying
   // Host call or start another. Only an explicit new refresh creates a probe.
   const native=Promise.resolve().then(()=>call('resource33'));
   let timer;
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),3500)});
   const probe=Promise.race([native,deadline]);resource33Probe=probe;
   const clear=()=>{clearTimeout(timer);if(resource33Probe===probe)resource33Probe=null};
   probe.then(clear,clear);
 }
 return resource33Probe;
}
async function resource33Panel(){
 const generation=++resource33Generation,snap=resource33Snapshot();
 modal('本地资源诊断',resource33LocalHtml(snap)+'<div class="record"><h3>本机进程资源</h3><div id="resource33Host" role="status">读取中…</div></div>',btn('resource33Refresh','刷新',null,'primary'));
 act('resource33Refresh',resource33Panel);
 const box=$('#resource33Host');
 const isCurrent=()=>generation===resource33Generation&&$('#popup')?.open&&$('#resource33Host')===box;
 try{
   const result=await resource33ReadHost();
   if(isCurrent())box.innerHTML=resource33HostHtml(result);
 }catch{
   if(isCurrent())box.innerHTML=resource33HostHtml(null)+'<p class="hint">本次未能取得主机采样，未估算未知资源值。</p>';
 }
}