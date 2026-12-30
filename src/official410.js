// The official private workspace is an independent native browser surface.
// It owns no relay slot, never attaches a local conversation, and does not
// inspect or mirror the website DOM. Legacy local records remain accessible.
let official410Account='',official410Requested='',official410Visible='',official410Epoch=0,official410Frame=0,official410Observer=null,official410Installed=false,official410Failed='',official410LastRect='',official410LegacyOverlay=false,official410QueryPending=false;
const official410Choices=()=>db.accounts.filter(a=>a?.id&&!a.provider);
// Official private quota has an independent, read-only account queue. It
// never opens or attaches a local conversation and does not inspect the visible
// website. Each successful result is accepted only for its exact account.
const official411Status=new Map(),official411Queue=new Map(),official411Seen=new Map(),official411LoginRetry=new Map(),official411Budgeted=new Set(),official411Attempted=new Set(),official411Deferred=new Map();
let official411Timer=0,official411Running=false,official411AutoStarted=0;
const official411AutoEnabled=()=>!mode||['--official411','--official412'].includes(mode);
const official411Labels={queued:'等待读取额度',loading:'额度读取中…',ok:'已更新',auth:'需登录或验证',waiting:'官网尚未准备好',busy:'等待空闲读取',throttled:'稍后可刷新',limit:'本次读取已达上限','verification-required':'需先核对官网用量',timeout:'额度读取超时',blocked:'官网读取受限',unrecognized:'额度未识别',failed:'额度读取未成功','save-failed':'额度保存失败',cancelled:'本次未更新',stability:'官网正在变化 · 等待稳定'};
function official411State(a){const s=official411Status.get(a.id);return s?.a===a?s:null}
function official411Set(a,status,attempted=null){
 if(find(a.id)!==a)return;
 official411Status.set(a.id,{a,status,at:Date.now(),attempted});
 for(const el of document.querySelectorAll('.official411-quota[data-quota341-key]'))if(el.dataset.quota341Key===a.id)el.outerHTML=official411Compact(a);
 const info=$('#official411QuotaLive');if(info?.dataset?.account===a.id)info.textContent=official411Labels[status]||'额度读取未确认';
}
function official411TokenText(text){
 // Keep the official amount and unit; only remove duplicated remaining label.
 const raw=String(text||'').replace(/^剩余\s*/,'').replace(/^remaining\s*/i,'').trim();
 const match=raw.match(/^([0-9,]{1,24})\s*(?:tokens?|词元|令牌)$/i);
 if(!match)return raw;
 // Compact only mathematically exact integers; no rounding or invented value.
 try{
  const n=BigInt(match[1].replaceAll(',',''));
  for(const [base,unit] of [[100000000n,'亿'],[10000n,'万']]){
   if(n>=base&&n%(base/100n)===0n){
    const whole=n/base,decimal=(n%base)/(base/100n);
    return whole.toString()+(decimal?'.'+decimal.toString().padStart(2,'0').replace(/0+$/,''):'')+unit+' Token'
   }
  }
 }catch{}
 return raw;
}
// Historical values are read from the same strict record validator, never
// reconstructed from elapsed time or a guessed reset. The shared live model
// intentionally blanks stale values for legacy/group; only this official view
// adds explicitly labelled old snapshots.
function official412Historical(a,q=quota342View(a),v=quota3412ChatView(a,q,null)){
 const r=q.record,latest=quota342Record(a),out={weekly:'',extra:'',weeklyAt:null,extraAt:null};
 if(r&&q.state==='stale'){
  const period=r.period==='week'?'周':'',prefix=r.source==='manual'?'上次手记 ':'上次';
  if(r.kind==='remainingPct')out.weekly=prefix+period+'剩余 '+r.value+'%';
  else if(r.kind==='usedPct')out.weekly=prefix+period+(r.source==='manual'?'已用 '+r.value+'%':'剩余 '+Math.round((100-r.value)*1e6)/1e6+'%');
  else if(r.kind==='limited')out.weekly=prefix+period+'额度已达限制';
  else if(r.kind==='tokens'||r.kind==='count')out.weekly=prefix+period+'剩余 '+r.value+(r.kind==='count'?' 次':' Token');
  if(out.weekly)out.weeklyAt=r.at;
 }
 if(latest&&v.extra.state==='stale'){
  if(latest.extraTokenText||latest.extraTokens!=null)out.extra='上次额外 '+official411TokenText(latest.extraTokenText??('剩余 '+latest.extraTokens+' Token'));
  else if(latest.extraUsedPct!=null)out.extra='上次额外剩余 '+Math.round((100-latest.extraUsedPct)*1e6)/1e6+'%';
  if(out.extra)out.extraAt=latest.at;
 }
 return out
}
function official411Compact(a){
 const q=quota342View(a),v=quota3412ChatView(a,q,null),w=v.weekly,x=v.extra,s=official411State(a),r=q.record,h=official412Historical(a,q,v);
 if(r&&q.state!=='stale')quota341WakeAt(q.expiry??quota341Expiry(r));
 let weekly='',extra='';
 const fresh=r&&q.state!=='stale',period=w.period==='week'?'周额度':'额度';
 if(fresh){
  if(w.remainingPct!=null)weekly=(w.period==='week'?'周剩余 ':'剩余 ')+w.remainingPct+'%';
  else if(w.usedPct!=null)weekly=(w.period==='week'?'周已用 ':'已用 ')+w.usedPct+'%';
  else if(w.value)weekly=period+' '+w.value;
 }else if(h.weekly)weekly=h.weekly;
 else if(q.state==='stale')weekly=period+'待更新';
 if(x.state==='known'){
  if(x.tokenText)extra='额外 '+official411TokenText(x.tokenText);
  else if(x.remainingPct!=null)extra='额外剩余 '+x.remainingPct+'%';
  else if(x.usedPct!=null)extra='额外已用 '+x.usedPct+'%';
 }else if(h.extra)extra=h.extra;
 else if(x.state==='stale')extra='额外待更新';
 if(weekly&&!extra)extra='额外未知';
 let reset='';
 if(fresh&&r.source!=='manual'&&w.period==='week'){
  if(r.resetAt)reset='周重置 '+quota341ShortTime(r.resetAt);
  else if(r.resetDateLabel)reset='周重置 '+r.resetDateLabel;
 }
 const expired=q.state==='stale'||x.state==='stale';
 let status=expired?'已过期 · 待更新':'';
 if(s?.status&&s.status!=='ok')status+=(status?' · ':'')+(official411Labels[s.status]||'额度读取未确认');
 if(!weekly&&!extra&&!status)status='额度未知';
 const at=Math.max(r?.at||0,x.at||0);
 if(at){
  const source=r?.source==='manual'?'手记 ':'记录 ';
  status+=(status?' · ':'')+source+quota341ShortTime(at);
  // Independent snapshots can have distinct timestamps.
  if(r?.at&&x.at&&r.at!==x.at)status+='（周 '+quota341ShortTime(r.at)+'；额外 '+quota341ShortTime(x.at)+'）';
 }
 const detail=[q.detail,w.resetText,x.expiryText,h.weekly,h.extra,expired?'历史快照已过期；不代表目前额度。':'',s?.status?official411Labels[s.status]:''].filter(Boolean).join('；');
 return '<span class="quota341 official411-quota" data-quota341-variant="official-compact" data-quota341-key="'+esc(a.id)+'" data-quota-state="'+esc(q.state)+'" data-official-quota-state="'+esc(s?.status||q.state)+'" title="'+esc(detail)+'">'+
  (weekly?'<span class="official411-metric" data-official-quota-part="weekly"'+(h.weekly?' data-official-quota-stale="true"':'')+'>'+esc(weekly)+'</span>':'')+
  (extra?'<span class="official411-metric" data-official-quota-part="extra"'+(h.extra?' data-official-quota-stale="true"':'')+'>'+esc(extra)+'</span>':'')+
  (reset?'<span class="official411-status" data-official-quota-part="reset">'+esc(reset)+'</span>':'')+
  (status?'<span class="official411-status" data-official-quota-part="status">'+esc(status)+'</span>':'')+'</span>';
}
function official411Detail(a){
 const q=quota342View(a),v=quota3412ChatView(a,q,null),h=official412Historical(a,q,v);
 if(q.record&&q.state!=='stale')quota341WakeAt(q.expiry??quota341Expiry(q.record));
 let html=quota341ChatDetail(a,q,null).replace('data-quota341-variant="chat-detail"','data-quota341-variant="official-detail"');
 if(h.weekly||h.extra){
  const history='<span class="official412-history" data-official-quota-history="stale"><strong>上次快照（已过期，不代表当前额度）</strong>'+
   (h.weekly?'<span>'+esc(h.weekly)+' · 记录 '+esc(quota341ShortTime(h.weeklyAt))+'</span>':'')+
   (h.extra?'<span>'+esc(h.extra)+' · 记录 '+esc(quota341ShortTime(h.extraAt))+'</span>':'')+'</span>';
  const end=html.lastIndexOf('</span>');if(end>=0)html=html.slice(0,end)+history+html.slice(end);
 }
 return html
}
// The cache may age after 15m, but an automatic successful-read generation
// renews no sooner than 30m. This permit is only a UI hint; native independently
// authorizes each renewal from its exact committed ordinal/account/timestamp.
const official412Interval=30*60*1000,official412Due=new Map(),official412Permit=new Map();
let official412DueTimer=0,official412DueAt=Infinity,official412ReadyEpoch=0,official412QueueTimerAt=Infinity;
function official412Forget(a){
 if(official412Due.get(a.id)?.a===a)official412Due.delete(a.id);
 if(official412Permit.get(a.id)?.a===a)official412Permit.delete(a.id);
 official412ScheduleDue()
}
function official412Plan(a,record,renew=false){
 if(!official411AutoEnabled()||find(a.id)!==a||!record||record.source==='manual')return;
 official412Due.set(a.id,{a,recordAt:record.at,due:record.at+official412Interval,renew});
 official412ScheduleDue()
}
function official412CanRenew(a,recordAt){
 const permit=official412Permit.get(a.id),record=quota342Record(a);
 return permit?.a===a&&permit.recordAt===recordAt&&record?.at===recordAt&&Date.now()>=recordAt+official412Interval
}
function official412ScheduleDue(){
 if(!official411AutoEnabled()||screen!=='official'){
  clearTimeout(official412DueTimer);official412DueTimer=0;official412DueAt=Infinity;return
 }
 let earliest=Infinity;
 for(const [id,e] of official412Due){
  if(find(id)!==e.a||e.a.provider){official412Due.delete(id);continue}
  earliest=Math.min(earliest,e.due)
 }
 if(earliest===official412DueAt&&official412DueTimer)return;
 clearTimeout(official412DueTimer);official412DueTimer=0;official412DueAt=earliest;
 if(Number.isFinite(earliest))official412DueTimer=setTimeout(()=>{official412DueTimer=0;official412DueAt=Infinity;official412QueueDue()},Math.min(2147483600,Math.max(10,earliest-Date.now()+20)))
}
function official412QueueDue(){
 if(!official411AutoEnabled()||screen!=='official')return;
 for(const [id,e] of [...official412Due]){
  if(find(id)!==e.a||e.a.provider){official412Due.delete(id);continue}
  if(e.due>Date.now())continue;
  const record=quota342Record(e.a);
  if(record?.at!==e.recordAt){
   official412Due.delete(id);
   // A newer unrelated cache does not qualify for native periodic renewal.
   if(record&&!official411Attempted.has(id))official412Plan(e.a,record,false);
   continue
  }
  const valid=e.renew?official412CanRenew(e.a,e.recordAt):!official411Attempted.has(id);
  if(valid)official411Enqueue(e.a,false,e);
  official412Due.delete(id)
 }
 official412ScheduleDue()
}
function official411Schedule(delay=750){
 const when=Date.now()+delay;
 if(official411Timer&&official412QueueTimerAt<=when)return;
 clearTimeout(official411Timer);official412QueueTimerAt=when;
 official411Timer=setTimeout(()=>{official411Timer=0;official412QueueTimerAt=Infinity;official411Pump().catch(()=>{})},delay)
}
function official411Busy(a,own=false){
 return !!((typeof privateSessionBusy==='function'&&privateSessionBusy())||(!own&&quota342Pending)||quota342QueueRunning||quota343Running||quota343Queued.size||
  jobs.size||(typeof preparing!=='undefined'&&preparing.size)||(typeof checking!=='undefined'&&checking.size)||batch||closingPages||docked||$('#popup')?.open||document.hidden||
  (typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,null))||
  [...slots.values()].some(s=>s.binding||s.loading));
}
function official411Enqueue(a,manual=false,due=null){
 if(!a||a.provider||find(a.id)!==a||(!manual&&!official411AutoEnabled()))return false;
 const dueValid=!!due&&official412Due.get(a.id)===due&&due.a===a&&due.due<=Date.now()&&quota342Record(a)?.at===due.recordAt&&
  (due.renew?official412CanRenew(a,due.recordAt):!official411Attempted.has(a.id));
 if(!manual&&!dueValid&&(official411Seen.get(a.id)===a||official411Attempted.has(a.id)))return false;
 if(manual){official411Deferred.delete(a.id);if(official412Due.get(a.id)?.a===a)official412Due.delete(a.id);official412ScheduleDue()}
 const current=official411Queue.get(a.id);
 if(official411State(a)?.status==='loading')return false;
 official411Seen.set(a.id,a);
 const priority=a.id===official410Account?2:quota342Record(a)?1:0;
 official411Queue.set(a.id,{a,manual:manual||!!current?.manual,priority,renew:!manual&&!!due?.renew,recordAt:dueValid?due.recordAt:null,stableRetry:false,
  notBefore:Math.max(Date.now(),(quota342RefreshLast.get(a.id)||0)+30000)});
 official411Set(a,'queued');official411Schedule();return true
}
function official411QueueAll(){
 if(!official411AutoEnabled())return;
 for(const a of official410Choices()){
  if(official411Seen.get(a.id)===a)continue;
  const record=quota342Record(a);
  if(record){
   // Every already persisted genuine cache receives its first due opportunity
   // in this process. Even a short-lived cache skipped at launch can age.
   official411Seen.set(a.id,a);
   if(!official411Attempted.has(a.id))official412Plan(a,record,false);
   continue
  }
  official411Enqueue(a)
 }
 official412QueueDue();
 if(official411Queue.size)official411Schedule()
}
function official412EntryAllowed(e){
 return e.manual?true:e.renew?official412CanRenew(e.a,e.recordAt):!official411Attempted.has(e.a.id)
}
function official411ResumeDeferred(_id=''){
 // Readiness is GLOBAL: focus moving off one visible account may make any
 // of the independent deferred readers eligible; never spend a fake retry
 // counter just because readiness happened while another account had focus.
 if(!official411AutoEnabled()||screen!=='official')return;
 official412ReadyEpoch++;
 for(const [key,e] of official411Deferred){
  if(find(key)!==e.a||e.a.provider||!official412EntryAllowed(e)){official411Deferred.delete(key);continue}
  if(official411Queue.has(key)||official411State(e.a)?.status==='loading')continue;
  official411Deferred.delete(key);
  official411Queue.set(key,{...e,notBefore:Math.max(e.notBefore||0,Date.now()+1250)});
 }
 official412QueueDue();
 if(official411Queue.size)official411Schedule(1250)
}
function official411Ready(id){
 // Authentication, throttling and actual/unknown failures are terminal
 // automatic outcomes. A late navigation signal cannot replay them.
 if(find(id))official411ResumeDeferred()
}
function official412Defer(e,r,started,readyEpoch,contextChanged=false){
 if(e.manual||r?.attempted!==false||r.retryAllowed!==true)return '';
 const reason=r.reason||'';
 if(reason==='resource-changed'||reason==='proof-not-ready'||reason==='proof-timeout'){
  if(e.stableRetry)return '';
  official411Queue.set(e.a.id,{...e,stableRetry:true,notBefore:Math.max(Date.now()+1500,started+31000)});
  return 'stability'
 }
 if(r.status==='busy'||reason==='user-active'||reason==='cancelled'||contextChanged&&r.status==='cancelled'){
  const next={...e,notBefore:Math.max(Date.now()+1250,reason==='busy'?0:started+31000),readyEpoch};
  official411Deferred.set(e.a.id,next);
  return 'busy'
 }
 return ''
}
async function official411Pump(){
 if(official411Running)return;
 const eligible=[];
 for(const [id,e] of official411Queue){
  if(find(id)!==e.a||e.a.provider){official411Queue.delete(id);continue}
  if(!official412EntryAllowed(e)){
   official411Queue.delete(id);const q=quota342View(e.a);official411Set(e.a,q.record&&q.state!=='stale'?'ok':'cancelled',true);continue
  }
  if(screen==='official'||e.manual&&screen==='accounts')eligible.push(e)
 }
 if(!eligible.length)return;
 eligible.sort((a,b)=>Number(b.manual)-Number(a.manual)||b.priority-a.priority||a.notBefore-b.notBefore);
 const e=eligible.find(x=>x.notBefore<=Date.now());
 if(!e){official411Schedule(Math.max(100,Math.min(...eligible.map(x=>x.notBefore))-Date.now()+20));return}
 if(official411Busy(e.a)){official411Schedule(1500);return}
 const a=e.a;official411Queue.delete(a.id);
 if(!e.manual&&!official411Budgeted.has(a.id)){
  if(official411AutoStarted>=32){official411Set(a,'limit',false);official412Forget(a);if(official411Queue.size)official411Schedule();return}
  official411Budgeted.add(a.id);official411AutoStarted++;
 }
 const route=screen,selected=official410Account,started=Date.now(),readyEpoch=official412ReadyEpoch;
 official411Running=true;quota342Pending=true;official411Set(a,'loading');
 let r,status='failed',usageFallback=false,recordSaved=null,nativeCommitted=false,deferred=false;
 try{
  try{r=await call('directQuotaRead',{id:a.id,...(e.manual?{manual:true,priorOfficial:!!quota342RecordValue(a,a.quota342,'official-page')}:(e.renew?{renew:true}:{}))})}catch{r=null}
  if(e.manual&&r?.account===a.id&&r?.slot==='refresh'&&r.status==='limit'&&r.reason==='verification-required'&&r.attempted===false&&
     find(a.id)===a&&screen===route&&official410Account===selected&&!official411Busy(a,true)){
   usageFallback=true;
   try{r=await call('quota342Refresh',{id:a.id})}catch{r=null}
  }
  if(!r||r.attempted!==false){
   quota342RefreshLast.set(a.id,Date.now());
   // Any actual/uncertain attempt consumes this automatic generation; a new
   // one exists only after exact durable save and native commit confirmation.
   official411Attempted.add(a.id);quota343Seen.add(a.id);official412Forget(a)
  }
  if(r?.account!==a.id||r?.slot!=='refresh'){official412Forget(a);return}
  if(find(a.id)!==a||a.provider||screen!==route||official410Account!==selected||official411Busy(a,true)){
   status='cancelled';
   if(find(a.id)===a&&!a.provider){const wait=official412Defer(e,r,started,readyEpoch,true);if(wait){status=wait;deferred=true}else official412Forget(a)}
   if(Number.isSafeInteger(r.ordinal)&&r.ordinal>0)await call('quota343Commit',{id:a.id,ordinal:r.ordinal,status:'rejected'}).catch(()=>{});
   return
  }
  if(r.status==='ok'&&(usageFallback?(r.source==null||r.source==='official-page')&&r.attempted!==false:r.attempted===true&&r.source==='official-subscription')){
   const now=Date.now(),next={source:usageFallback?'official-page':r.source,account:r.account,kind:r.kind,value:r.value,period:r.period,at:r.at,resetAt:r.resetAt??null,extraTokens:r.extraTokens??null,...quota3412Fields(r)};
   const value=quota342RecordValue(a,next,usageFallback?'official-page':'official-subscription',now),old=quota342Record(a,now);
   if(value&&value.at>=now-60000&&(!old||value.at>=old.at)){
    status=await quota342Save(a,next)?'ok':'save-failed';
    if(status==='ok'){quota342Failures.delete(a.id);recordSaved=value}
   }else if(value&&old&&old.at>value.at)status='cancelled';
  }else if(r.status==='limit'&&r.reason==='verification-required')status='verification-required';
  else if(r.status!=='ok'&&Object.hasOwn(official411Labels,r.status))status=r.status;
  if(status!=='ok'){
   const wait=official412Defer(e,r,started,readyEpoch);
   if(wait){status=wait;deferred=true}
   else if(status==='busy'||status==='waiting')status='cancelled';
  }
  if(Number.isSafeInteger(r.ordinal)&&r.ordinal>0){
   const ack=await call('quota343Commit',{id:a.id,ordinal:r.ordinal,status:status==='ok'?'committed':status==='save-failed'?'save-failed':'rejected'}).catch(()=>false);
   nativeCommitted=ack===true
  }
  if(status==='ok'&&!usageFallback&&nativeCommitted&&recordSaved&&find(a.id)===a&&quota342Record(a)?.at===recordSaved.at){
   official412Permit.set(a.id,{a,recordAt:recordSaved.at});official412Plan(a,recordSaved,true)
  }else if(!deferred&&status!=='ok')official412Forget(a)
 }finally{
  quota342Pending=false;official411Running=false;
  if(find(a.id)===a){official411Set(a,status,r?.attempted===false?false:true);quota342UpdateVisible(a)}
  // A real readiness event may have arrived just before the refusal receipt.
  if(deferred&&status==='busy'&&official412ReadyEpoch!==readyEpoch)official411ResumeDeferred();
  if(official411Queue.size)official411Schedule(1000)
 }
}
function official411Manual(a){
 if(!official411Enqueue(a,true))return notice('正在读取该账号额度，请稍候。');
 notice('已安排查询此账号额度。')
}
function official410Remember(id){
 official410Account=id;
 // This is a presentation preference only; it is not a conversation binding.
 try{if(!mode)localStorage.setItem('MuseHub.official410.account',id)}catch{}
}
function official410Choose(){
 const choices=official410Choices(),valid=id=>choices.some(a=>a.id===id);
 let stored='';try{if(!mode)stored=localStorage.getItem('MuseHub.official410.account')||''}catch{}
 return valid(official410Account)?official410Account:valid(stored)?stored:valid(current()?.ids?.[0])&&!current()?.group?current().ids[0]:choices[0]?.id||'';
}
function official410Enabled(){return screen==='official'}
function official410Suspend(){
 // Invalidate every in-flight show before posting a hide. Native also guards
 // stale completions; neither operation releases a website's drafts.
 if(!official410Requested&&!official410Visible)return;
 ++official410Epoch;
 official410Requested=official410Visible=official410LastRect='';
 call('directHide').catch(()=>{});
}
function official410Schedule(){
 if(official410Frame)return;
 official410Frame=requestAnimationFrame(()=>{official410Frame=0;official410Sync()});
}
function official410Rectangle(el){
 const r=el.getBoundingClientRect();
 if(r.width<1||r.height<1)return null;
 // CSS pixels, native maps to its own client pixels using viewport ratios.
 return {x:r.left,y:r.top,w:r.width,h:r.height,viewportW:innerWidth,viewportH:innerHeight};
}
function official410Blocked(){
 return !official410Enabled()||!official410Account||official410LegacyOverlay||official410QueryPending||!!$('#popup')?.open||document.body.classList.contains('drawer')||!!document.hidden;
}
function official410SetStatus(message,failed=false){
 const status=$('#official410Status'),retry=$('#official410Retry');
 if(status){status.textContent=message;status.hidden=!message}
 if(retry)retry.hidden=!failed;
}
async function official410Sync(){
 const region=$('#official410Viewport'),a=official410Choices().find(x=>x.id===official410Account);
 if(!region||!a||official410Blocked()){official410Suspend();return}
 if(official410Failed===a.id)return;
 const rect=official410Rectangle(region);
 if(!rect){official410Suspend();return}
 const key=JSON.stringify(rect);
 if(official410Requested===a.id){
   if(official410LastRect!==key){
     official410LastRect=key;
     call('directLayout',{id:a.id,...rect}).catch(()=>{});
   }
   return
 }
 // Native accepts latest intent; queue a hide before changing from one view
 // to another. It never closes the prior WebView or switches its history.
 official410Suspend();
 const epoch=++official410Epoch;
 official410Requested=a.id;official410LastRect=key;official410SetStatus('正在打开 Muse 官网…');
 try{
   const result=await call('directShow',{id:a.id,name:a.name,...rect});
   if(epoch!==official410Epoch||official410Requested!==a.id)return;
   if(result?.visible!==true){official410Requested='';official410Visible='';official410Failed=a.id;official410SetStatus('官网尚未打开，请重试。',true);return}
   official410Visible=a.id;official410SetStatus('');
   // Region may have moved while controller was preparing; send latest bounds.
   const latest=official410Rectangle(region);
   if(latest&&JSON.stringify(latest)!==key){official410LastRect=JSON.stringify(latest);call('directLayout',{id:a.id,...latest}).catch(()=>{})}
 }catch(e){
   if(epoch!==official410Epoch||official410Requested!==a.id)return;
   official410Requested=official410Visible='';official410Failed=a.id;
   official410SetStatus('无法打开 Muse 官网：'+String(e?.message||'请重试'),true)
 }
}
function official410Install(){
 if(official410Installed)return;official410Installed=true;
 const changed=()=>{if(official410Blocked())official410Suspend();else official410Schedule()};
 const resized=()=>{official410LastRect='';changed()};
 window.addEventListener('resize',resized);window.visualViewport?.addEventListener('resize',resized);document.addEventListener('visibilitychange',()=>{changed();if(!document.hidden)official411ResumeDeferred()});
 window.addEventListener('focus',()=>official411ResumeDeferred());
 document.addEventListener('pointerup',e=>{if(e.isTrusted&&e.target?.closest?.('#nav,#left'))official411ResumeDeferred()},true);
 // Modal and narrow-drawer paint must never sit behind an overlapping native
 // child window. Explicit pre-open hooks hide it; observer covers all callers
 // and resumes the existing view after dismissing an overlay.
 new MutationObserver(changed).observe(document.body,{attributes:true,attributeFilter:['class']});
 const popup=$('#popup');if(popup)new MutationObserver(()=>{changed();if(!popup.open)official411ResumeDeferred()}).observe(popup,{attributes:true,attributeFilter:['open']});
 official410Observer=new ResizeObserver(()=>{if(official410Enabled())official410Schedule()});
}
function official410Select(id){
 if(!official410Choices().some(a=>a.id===id))return;
 if(official410Account!==id){
   official410Suspend();official410Remember(id);official410Failed='';
 }
 if(!official410Enabled()){navigate('official');return}
 studioDrawerClose(false);official410List();official410Footer();official410Mount();official411QueueAll();official411ResumeDeferred()
}
function official410List(){
 const list=$('#list');if(!list)return;
 const focused=document.activeElement?.dataset?.officialAccount;
 const rows=official410Choices().filter(a=>!filter||[a.name,a.group,a.role,a.note].some(s=>String(s||'').toLowerCase().includes(filter)));
 list.innerHTML=rows.map(a=>`<button type="button" class="official410-account item ${a.id===official410Account?'active':''}" data-official-account="${esc(a.id)}" aria-current="${a.id===official410Account?'page':'false'}" title="${esc(a.name)}">${face(a)}<span class="mid"><b class="cut">${esc(a.name)}</b>${official411Compact(a)}</span></button>`).join('')||'<div class="v4-session-empty">'+(filter?'暂无匹配账号':'还没有 Muse 账号')+'</div>';
 $$('[data-official-account]').forEach(b=>{b.onclick=()=>official410Select(b.dataset.officialAccount);if(focused===b.dataset.officialAccount)b.focus({preventScroll:true})});
 // Removal or restoration may invalidate the selected account without a route
 // change. Switch only to a currently present account; never its legacy slot.
 if(official410Account&&!official410Choices().some(a=>a.id===official410Account)){
   official410Suspend();official410Remember(official410Choose());official410Failed='';official410Footer();official410Mount();
 }
}
function official410Footer(){
 const bottom=$('#bottom');if(!bottom)return;
 bottom.innerHTML='<button type="button" class="plain official410-footer" id="official410Quota">'+icon('stack')+'<span>账号额度</span></button><button type="button" class="plain official410-footer" id="official410Manage">'+icon('cog')+'<span>账号管理</span></button>';
 const a=find(official410Account);
 $('#official410Quota').disabled=!a||!!a.provider;
 act('official410Quota',()=>{if(!find(official410Account))return;official410Suspend();studioDrawerClose(false);official410QuotaOpen()});
 act('official410Manage',()=>{studioDrawerClose(false);navigate('accounts')});
}
function official410Mount(){
 official410Install();
 if(official410Observer)official410Observer.disconnect();
 const account=official410Choices().find(a=>a.id===official410Account),main=$('#main');
 main.innerHTML='<div class="official410-mobilebar">'+btn('back','账号与群组导航','menu')+'<strong class="cut">'+esc(account?.name||'MuseHub')+'</strong></div>'+
 (account?'<div id="official410Viewport" aria-label="Muse 官网对话区域"><div class="official410-placeholder"><p id="official410Status" role="status" aria-live="polite">正在打开 Muse 官网…</p><button id="official410Retry" class="border" type="button" hidden>重新打开</button></div></div>':'<div class="official410-empty"><span class="logo" aria-hidden="true"></span><h2>添加 Muse 账号</h2><p>登录后直接使用 Muse 官网对话。群聊仍在左侧。</p><button id="official410AddFirst" class="primary" type="button">'+icon('plus')+'添加账号</button></div>');
 act('back',studioDrawerToggle);$('#back')?.setAttribute('aria-controls','left');$('#back')?.setAttribute('aria-expanded',String(studioDrawerActive));
 act('official410AddFirst',()=>editAccount());act('official410Retry',()=>{official410Failed='';official410Schedule()});
 const region=$('#official410Viewport');if(region)official410Observer?.observe(region);
 if(account&&official410Visible===account.id)official410SetStatus('');
 else if(account&&official410Failed===account.id)official410SetStatus('官网尚未打开，请重试。',true);
 official410Schedule()
}
function official410Navigate(){
 // Existing local state is untouched. There is no startup bulk attachment.
 // Native directShow may hide an existing legacy pane but refuses when a
 // manual binding operation is pending. Do not bypass that native guard.
 official410LegacyOverlay=false;
 official410Remember(official410Choose());official410List();official410Footer();official410Mount();official411QueueAll();official411ResumeDeferred()
}
// Direct official quota uses account identity, not a local conversation slot.
function official410QuotaOpen(){
 const a=find(official410Account);if(!a||a.provider)return;
 const state=official411State(a),busy=state?.status==='loading';
 modal('账号额度',`<div id="official410QuotaModal"><p class="hint">显示本账号最近读取的周额度、额外额度。过期时保留明确标记的上次快照，不代表当前额度；以官网设置中的 Usage 为准。</p><div class="studioQuotaList" role="list"><div class="studio-quota-row" role="listitem"><div class="studio-quota-name">${esc(a.name)}</div>${official411Detail(a)}</div></div><p class="hint" id="official411QuotaLive" data-account="${esc(a.id)}">${esc(state?official411Labels[state.status]||'额度未确认':'登录后自动读取，未获得可靠数据时显示未知。')}</p><div class="flex"><button type="button" id="studioQuotaQueryModal" class="border"${busy?' disabled':''}>查询额度</button><button type="button" id="official410QuotaManage" class="plain">账号管理</button></div><p class="hint">如需登录或官网读取失败，可使用官网自己的设置 → Usage 查看真实额度。</p></div>`);
 act('official410QuotaManage',()=>{closePop();navigate('accounts');manageAccount(a)});
 act('studioQuotaQueryModal',()=>{if(screen!=='official'||official410Account!==a.id||find(a.id)!==a)return;closePop();official411Manual(a)})
}
function official410Pick(){
 const accounts=official410Choices();
 if(!accounts.length){editAccount();return}
 modal('打开 Muse 官网',`<p class="hint">通过官网自己的新建对话按钮创建或切换聊天。</p><label for="official410PickAccount">选择账号</label><select id="official410PickAccount">${accounts.map(a=>`<option value="${esc(a.id)}"${a.id===official410Account?' selected':''}>${esc(a.name)}</option>`).join('')}</select>`,btn('official410PickOpen','打开官网',null,'primary'));
 act('official410PickOpen',()=>{const id=$('#official410PickAccount')?.value;closePop();official410Select(id)});
 $('#official410PickAccount')?.focus({preventScroll:true})
}
