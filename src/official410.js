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
const official411AutoEnabled=()=>!mode||mode==='--official411';
const official411Labels={queued:'等待读取额度',loading:'额度读取中…',ok:'已更新',auth:'需登录或验证',waiting:'官网尚未准备好',busy:'等待当前操作',throttled:'稍后可刷新',limit:'本次读取已达上限','verification-required':'需先核对官网用量',timeout:'额度读取超时',blocked:'官网读取受限',unrecognized:'额度未识别',failed:'额度读取未成功','save-failed':'额度保存失败',cancelled:'额度读取已停止'};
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
function official411Compact(a){
 const q=quota342View(a),v=quota3412ChatView(a,q,null),w=v.weekly,x=v.extra,s=official411State(a),r=q.record;
 if(r&&q.state!=='stale')quota341WakeAt(q.expiry??quota341Expiry(r));
 let weekly='',extra='';
 const fresh=r&&q.state!=='stale',period=w.period==='week'?'周额度':'额度';
 if(fresh){
  if(w.remainingPct!=null)weekly=(w.period==='week'?'周剩余 ':'剩余 ')+w.remainingPct+'%';
  else if(w.usedPct!=null)weekly=(w.period==='week'?'周已用 ':'已用 ')+w.usedPct+'%';
  else if(w.value)weekly=period+' '+w.value;
 }else if(q.state==='stale')weekly=period+'待更新';
 if(x.state==='known'){
  if(x.tokenText)extra='额外 '+official411TokenText(x.tokenText);
  else if(x.remainingPct!=null)extra='额外剩余 '+x.remainingPct+'%';
  else if(x.usedPct!=null)extra='额外已用 '+x.usedPct+'%';
 }else if(x.state==='stale')extra='额外待更新';
 // Unknown is explicit, not zero. Keep independent extra unknown visible when
 // the weekly portion exists, but do not clutter empty accounts with two cards.
 if(weekly&&!extra)extra='额外未知';
 let reset='';
 if(fresh&&r.source!=='manual'&&w.period==='week'){
  if(r.resetAt)reset='周重置 '+quota341ShortTime(r.resetAt);
  else if(r.resetDateLabel)reset='周重置 '+r.resetDateLabel;
 }
 let status='';
 if(s?.status&&s.status!=='ok')status=official411Labels[s.status]||'额度读取未确认';
 if(!weekly&&!extra&&!status)status='额度未知';
 const at=Math.max(r?.at||0,x.at||0);
 if(at){const source=r?.source==='manual'?'手记 ':'记录 ';status=(status?status+' · ':'')+source+quota341ShortTime(at)}
 const detail=[q.detail,w.resetText,x.expiryText,s?.status?official411Labels[s.status]:''].filter(Boolean).join('；');
 return '<span class="quota341 official411-quota" data-quota341-variant="official-compact" data-quota341-key="'+esc(a.id)+'" data-quota-state="'+esc(q.state)+'" data-official-quota-state="'+esc(s?.status||q.state)+'" title="'+esc(detail)+'">'+
  (weekly?'<span class="official411-metric" data-official-quota-part="weekly">'+esc(weekly)+'</span>':'')+
  (extra?'<span class="official411-metric" data-official-quota-part="extra">'+esc(extra)+'</span>':'')+
  (reset?'<span class="official411-status" data-official-quota-part="reset">'+esc(reset)+'</span>':'')+
  (status?'<span class="official411-status" data-official-quota-part="status">'+esc(status)+'</span>':'')+'</span>';
}
function official411Detail(a){
 const q=quota342View(a);if(q.record&&q.state!=='stale')quota341WakeAt(q.expiry??quota341Expiry(q.record));
 return quota341ChatDetail(a,q,null).replace('data-quota341-variant="chat-detail"','data-quota341-variant="official-detail"');
}
function official411Schedule(delay=750){
 if(official411Timer)return;
 official411Timer=setTimeout(()=>{official411Timer=0;official411Pump().catch(()=>{})},delay);
}
function official411Busy(a,own=false){
 return !!((typeof privateSessionBusy==='function'&&privateSessionBusy())||(!own&&quota342Pending)||quota342QueueRunning||quota343Running||quota343Queued.size||
  jobs.size||(typeof preparing!=='undefined'&&preparing.size)||(typeof checking!=='undefined'&&checking.size)||batch||closingPages||docked||$('#popup')?.open||document.hidden||
  (typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,null))||
  [...slots.values()].some(s=>s.binding||s.loading));
}
function official411Enqueue(a,manual=false){
 if(!a||a.provider||find(a.id)!==a||(!manual&&!official411AutoEnabled()))return false;
 if(!manual&&(official411Seen.get(a.id)===a||official411Attempted.has(a.id)))return false;
 if(manual)official411Deferred.delete(a.id);
 const current=official411Queue.get(a.id);
 // The same account cannot be read twice concurrently; manual can promote
 // a waiting entry, but will not replay a request in flight.
 if(official411State(a)?.status==='loading')return false;
 official411Seen.set(a.id,a);
 const priority=a.id===official410Account?2:quota342Record(a)?1:0;
 official411Queue.set(a.id,{a,manual:manual||!!current?.manual,priority,retries:current?.retries||0,notBefore:Math.max(Date.now(),(quota342RefreshLast.get(a.id)||0)+30000)});
 official411Set(a,'queued');official411Schedule();return true
}
function official411QueueAll(){
 if(!official411AutoEnabled())return;
 for(const a of official410Choices()){
  if(official411Seen.get(a.id)===a)continue;
  // A fresh verified snapshot is already a truthful cached result; do not
  // immediately consume another request just because the app reopened.
  const q=quota342View(a);
  if(q.record&&q.record.source!=='manual'&&q.state!=='stale'){official411Seen.set(a.id,a);continue}
  official411Enqueue(a)
 }
 if(official411Queue.size)official411Schedule()
}
function official411ResumeDeferred(id=''){
 if(!official411AutoEnabled()||screen!=='official')return;
 for(const [key,e] of official411Deferred){
  if(id&&key!==id)continue;
  if(find(key)!==e.a||e.a.provider||official411Attempted.has(key)){official411Deferred.delete(key);continue}
  if((e.resumes||0)>=2||official411Queue.has(key)||official411State(e.a)?.status==='loading')continue;
  official411Deferred.delete(key);
  official411Queue.set(key,{...e,resumes:(e.resumes||0)+1,notBefore:Date.now()+1250});
 }
 if(official411Queue.size)official411Schedule(1250)
}
function official411Ready(id){
 const a=find(id),s=a&&official411State(a);
 if(s?.status==='busy'&&s.attempted===false){official411ResumeDeferred(id);return}
 // Only one additional login-triggered opportunity for a not-ready account;
 // no repeat on ordinary page navigation or after a read with unknown outcome.
 if(!official411AutoEnabled()||!a||a.provider||!s||!['auth','waiting'].includes(s.status)||s.attempted!==false||official411LoginRetry.get(id)===a)return;
 official411LoginRetry.set(id,a);official411Seen.delete(id);official411Enqueue(a)
}
async function official411Pump(){
 if(official411Running)return;
 const eligible=[];
 for(const [id,e] of official411Queue){
  if(find(id)!==e.a||e.a.provider){official411Queue.delete(id);continue}
  if(!e.manual&&official411Attempted.has(id)){official411Queue.delete(id);const q=quota342View(e.a);official411Set(e.a,q.record&&q.state!=='stale'?'ok':'unrecognized',true);continue}
  if(screen==='official'||e.manual&&screen==='accounts')eligible.push(e)
 }
 if(!eligible.length)return;
 eligible.sort((a,b)=>Number(b.manual)-Number(a.manual)||b.priority-a.priority||a.notBefore-b.notBefore);
 const e=eligible.find(x=>x.notBefore<=Date.now());
 if(!e||official411Busy(e.a)){official411Schedule(1500);return}
 const a=e.a;official411Queue.delete(a.id);
 if(!e.manual&&!official411Budgeted.has(a.id)){
  if(official411AutoStarted>=32){official411Set(a,'cancelled',false);if(official411Queue.size)official411Schedule();return}
  official411Budgeted.add(a.id);official411AutoStarted++;
 }
 const route=screen,selected=official410Account;
 official411Running=true;quota342Pending=true;official411Set(a,'loading');
 let r,status='failed',usageFallback=false;
 try{
  try{r=await call('directQuotaRead',{id:a.id,...(e.manual?{manual:true,priorOfficial:!!quota342RecordValue(a,a.quota342,'official-page')}:{})})}catch{r=null}
  // On a new install, only an explicit query may use the existing
  // independent Usage reader when native directs us to verification. This
  // is a no-slot read; it does not create or attach a conversation.
  if(e.manual&&r?.account===a.id&&r?.slot==='refresh'&&r.status==='limit'&&r.reason==='verification-required'&&r.attempted===false&&
     find(a.id)===a&&screen===route&&official410Account===selected&&!official411Busy(a,true)){
   usageFallback=true;
   try{r=await call('quota342Refresh',{id:a.id})}catch{r=null}
  }
  // Uncertain request receipt counts towards cooldown and is not replayed.
  if(!r||r.attempted!==false){
   quota342RefreshLast.set(a.id,Date.now());
   // A real or uncertain automatic direct read must not later be repeated by
   // the independent legacy automatic reader. Explicit manual refresh remains.
   if(!e.manual){official411Attempted.add(a.id);quota343Seen.add(a.id)}
  }
  if(r?.account!==a.id||r?.slot!=='refresh')return;
  if(find(a.id)!==a||a.provider||screen!==route||official410Account!==selected||official411Busy(a,true)){
   status='cancelled';
   if(r.attempted===false&&!e.manual&&find(a.id)===a&&!a.provider&&e.retries<2){
    official411Queue.set(a.id,{...e,retries:e.retries+1,notBefore:Date.now()+2500});status='queued';
   }
   if(Number.isSafeInteger(r.ordinal)&&r.ordinal>0)await call('quota343Commit',{id:a.id,ordinal:r.ordinal,status:'rejected'}).catch(()=>{});
   return;
  }
  if(r.status==='ok'&&(usageFallback?(r.source==null||r.source==='official-page')&&r.attempted!==false:r.attempted===true&&r.source==='official-subscription')){
   const now=Date.now(),next={source:usageFallback?'official-page':r.source,account:r.account,kind:r.kind,value:r.value,period:r.period,at:r.at,resetAt:r.resetAt??null,extraTokens:r.extraTokens??null,...quota3412Fields(r)};
   const value=quota342RecordValue(a,next,usageFallback?'official-page':'official-subscription',now),old=quota342Record(a,now);
   if(value&&value.at>=now-60000&&(!old||value.at>=old.at)){
    status=await quota342Save(a,next)?'ok':'save-failed';if(status==='ok')quota342Failures.delete(a.id)
   }else if(value&&old&&old.at>value.at){status='cancelled'} // Never overwrite or acknowledge a newer snapshot.
  }else if(r.status==='limit'&&r.reason==='verification-required')status='verification-required';
  else if(r.status!=='ok'&&Object.hasOwn(official411Labels,r.status))status=r.status;
  // A native refusal that definitely made no request may be deferred a
  // bounded number of times; actual/uncertain reads never auto-repeat.
  if(r.attempted===false&&status==='busy'&&!e.manual&&(e.resumes||0)<2){
   // Wait for explicit desk/rail focus or a native readiness signal. Do not
   // poll the website merely because a preflight refused while user-active.
   official411Deferred.set(a.id,e)
  }
  if(Number.isSafeInteger(r.ordinal)&&r.ordinal>0)await call('quota343Commit',{id:a.id,ordinal:r.ordinal,status:status==='ok'?'committed':status==='save-failed'?'save-failed':'rejected'}).catch(()=>{});
 }finally{
  quota342Pending=false;official411Running=false;
  if(find(a.id)===a){official411Set(a,status,r?.attempted===false?false:true);quota342UpdateVisible(a)}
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
 const popup=$('#popup');if(popup)new MutationObserver(changed).observe(popup,{attributes:true,attributeFilter:['open']});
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
 modal('账号额度',`<div id="official410QuotaModal"><p class="hint">显示本账号最近读取的周额度、额外额度。实际额度以官网设置中的 Usage 为准。</p><div class="studioQuotaList" role="list"><div class="studio-quota-row" role="listitem"><div class="studio-quota-name">${esc(a.name)}</div>${official411Detail(a)}</div></div><p class="hint" id="official411QuotaLive" data-account="${esc(a.id)}">${esc(state?official411Labels[state.status]||'额度未确认':'登录后自动读取，未获得可靠数据时显示未知。')}</p><div class="flex"><button type="button" id="studioQuotaQueryModal" class="border"${busy?' disabled':''}>查询额度</button><button type="button" id="official410QuotaManage" class="plain">账号管理</button></div><p class="hint">如需登录或官网读取失败，可使用官网自己的设置 → Usage 查看真实额度。</p></div>`);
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
