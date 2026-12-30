// Local quota snapshots only. Neither local traffic nor elapsed time determines an official balance.
const quota341Kinds=new Map([['remainingPct','剩余百分比'],['usedPct','已用百分比'],['tokens','剩余 Token'],['count','剩余次数'],['limited','已达限制']]);
const quota341Periods=new Map([['unknown','未注明'],['session','本时段'],['day','本日'],['week','本周'],['month','本月'],['other','其他周期']]);
const quota341Date=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000;
const quota341Time=n=>new Date(n).toLocaleString('zh-CN',{hour12:false});
const quota341Expiry=q=>Math.min(q.at+86400000,q.resetAt??Infinity);
function quota341ShortTime(n){const d=new Date(n),pad=v=>String(v).padStart(2,'0');return pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
function quota341Record(raw,now=Date.now()){
 if(!raw||raw.source!=='manual'||!quota341Kinds.has(raw.kind)||!quota341Periods.has(raw.period)||
    !quota341Date(raw.at)||raw.at>now||(raw.resetAt!=null&&!quota341Date(raw.resetAt)))return null;
 const val=raw.value,k=raw.kind;
 if(k==='limited'?val!==null:typeof val!=='number'||!Number.isFinite(val)||val<0||
   (k==='usedPct'||k==='remainingPct'?val>100:!Number.isSafeInteger(val)))return null;
 return {source:'manual',kind:k,value:val,period:raw.period,at:raw.at,resetAt:raw.resetAt??null};
}
function quota341View(a,now=Date.now()){
 const unknown={state:'unknown',label:a?.provider?'接口额度未知':'额度未知',detail:a?.provider?'来源：未连接服务商的官方计费数据。':'来源：尚未读取官方 Usage；不是按本机消息数估算。',record:null};
 if(!a||a.provider)return unknown;
 const q=quota341Record(a.quota341,now);if(!q)return unknown;
 const v=q.value, display=q.kind==='limited'?'已达限制':q.kind==='usedPct'?'已用 '+v+'%':q.kind==='remainingPct'?'剩余 '+v+'%':'剩余 '+v+(q.kind==='count'?' 次':' Token');
 const stale=quota341Expiry(q)<=now;
 const empty=q.kind==='limited'||(q.kind==='usedPct'?v===100:v===0);
 const low=!empty&&(q.kind==='usedPct'?v>=90:q.kind==='remainingPct'&&v<=10);
 const detail='来源：手动记录，非实时。记录于 '+quota341Time(q.at)+'；周期：'+quota341Periods.get(q.period)+'；'+(q.resetAt?'记录的重置时间：'+quota341Time(q.resetAt):'未记录重置时间')+'。手记在 24 小时后或注明的重置时间（较早者）标为待更新，不代表实际额度重置。';
 return {state:stale?'stale':empty?'empty':low?'low':'manual',label:stale?'手记到期 · 待更新':'手记 · '+display,detail,display,record:q};
}
// Official page snapshots are separate from manual notes. Capture only the currently visible
// first-party Usage section; no external requests or background account switching.
const quota342TTL=15*60000,quota342WriteInterval=5*60000;
const quota342Failures=new Map(),quota342Last=new Map();let quota342Pending=false;
// One automatic reading per genuinely bound account per app session. Startup/background
// binding is limited to two actual attempts; normal user-initiated bind is a separate trigger.
const quota343Queued=new Map(),quota343Seen=new Set(),quota343Live=new Map();
const quota344Rejected=new Map();let quota344InFlight='';
// Only the production bound reader/new isolated test observes trusted local composer
// input or selection gestures. No input value/event.data/message contents are consulted.
let quota346ShellAccount='',quota346ShellInterrupted=false;
let quota3411ChatRun=null,quota3411ChatLast=null;
const quota346ShellEnabled=()=>typeof mode!=='undefined'&&mode==='--quota346';
const quota347ShellEnabled=()=>typeof mode!=='undefined'&&(!mode||mode==='--quota347');
const quota346ShellSelection=()=>[typeof activeId==='undefined'?'':activeId,typeof docked==='undefined'?'':docked,typeof screen==='undefined'?'':screen].join('|');
function quota346ShellInput(e){
 if(e?.isTrusted!==true)return false;
 if(e.type==='beforeinput'||e.type==='compositionstart')return e.target?.id==='draft'&&e.target?.tagName==='TEXTAREA';
 return e.type==='click'&&!!e.target?.closest?.('#list .item,[data-nav]');
}
function quota346ShellInterrupt(e){
 if(quota3411ChatRun&&quota346ShellInput(e))quota3411ChatRun.cancelled=true;
 if((!quota346ShellEnabled()&&!quota347ShellEnabled()&&!quota3411ChatRun)||!quota346ShellAccount||quota346ShellInterrupted||!quota346ShellInput(e))return;
 // The observed Settings reader never clicks/navigates. Allow opening the same
 // authorized account to reach its own Settings; native guard rejects other accounts.
 // Normal opening of the specific original webpage is a separate explicit
 // button, not a generic list/navigation click. Those selection clicks revoke.
 quota346ShellInterrupted=true;call('quota342Cancel').catch(()=>{});
}
if(typeof document!=='undefined'&&document.addEventListener)for(const event of ['beforeinput','compositionstart','click'])document.addEventListener(event,quota346ShellInterrupt,true);
let quota343StartupUsed=0,quota343Timer=0,quota343Running=false,quota343Stopped=false,quota343ActiveAccount='';
const quota343PhaseNames={proof:'正在核验接入',opening:'正在打开官网',menu:'正在查找官网菜单',settings:'正在查找设置',usage:'正在查找用量区',general:'正在打开常规设置','await-settings':'等待官网正常打开用量',read:'正在识别用量字段'};
const quota343Statuses=new Set(['ok','auth','blocked','ambiguous-nav','not-usage','unrecognized','cancelled','timeout','not-visible','throttled','waiting','changed','busy','limit','save-failed']);
const quota343Reasons=new Set(['validated','cancelled','timeout','auth','blocked-route','blocked-sensitive-route','unexpected-official-route','unexpected-query','other-origin','ambiguous-control','missing-control','unrecognized-fields','navigation-failed','reader-error','binding-lost','token-missing','owner-mismatch','view-missing','visit-not-current','visit-not-ready','area-blocked','profile-mismatch','profile-case','environment-mismatch','profile-path-mismatch','private-profile','profile-inspection-failed','source-not-official','source-changed','resource-changed','token-changed','binding-changed','marker-missing','login-visible','editor-not-ready','proof-not-ready','proof-timeout','proof-error','awaiting-reply','user-active','generation-active','foreign-popup','lease-lost','cleanup-unavailable','visible-view','not-visible','throttled','changed','busy','limit','save-failed']);
const quota343Enabled=()=>typeof mode!=='undefined'&&(!mode||mode==='--quota343'||mode==='--quota344'||mode==='--quota345'||mode==='--quota346'||mode==='--quota347');
const quota345StartupLimit=()=>typeof mode!=='undefined'&&!mode?1:2;let quota345StartupClosed=false;
function quota343Attempt(a,now=Date.now()){
 const d=a?.quota343Attempt;
 if(!d||a.provider||d.account!==a.id||!quota343Statuses.has(d.status)||!Object.hasOwn(quota343PhaseNames,d.phase)||!quota343Reasons.has(d.reason)||!quota341Date(d.at)||d.at>now)return null;
 return d;
}
function quota343Status(a){
 if(!quota343Enabled()||!a||a.provider)return null;
 const live=quota343Live.get(a.id),saved=quota343Attempt(a);
 if(live==='queued')return {label:'等空闲读取',detail:'账号已确认接入，等待当前任务结束后自动只读获取一次。',pending:true};
 if(live==='cap')return {label:'可手动读取',detail:'本次启动自动读取名额已用完；可点「读取官网用量」单独刷新。'};
 if(live==='cancelled')return {label:'已停止自动读取',detail:'本会话自动读取已停止，仍可手动刷新。'};
 if(Object.hasOwn(quota343PhaseNames,live))return {label:quota343PhaseNames[live],detail:quota343PhaseNames[live]+'，不影响原聊天。',pending:true};
 if(!saved){if(quota342Record(a)||quota341Record(a.quota341))return null;return quota343Link(a)?{label:'已接入待读取',detail:'账号已接入，尚未确认官网用量；可手动读取。'}:{label:'待确认接入后自动读取',detail:'确认接入后自动读取一次；也可选择手动读取官网用量。'};}
 const labels={ok:'读取成功',auth:'需登录或验证',blocked:'官网跳转受限','ambiguous-nav':'入口不明确','not-usage':'未找到用量入口',unrecognized:'用量格式未识别',cancelled:'已取消',timeout:'读取超时','not-visible':'未确认接入',throttled:'读取频繁',waiting:'页面未准备好',changed:'账号状态已变化',busy:'其他任务占用',limit:'本次自动读取已达上限','save-failed':'本地保存失败'};
 let detail=labels[saved.status]||'未确认';
 if(saved.reason==='missing-control')detail=saved.phase==='menu'?'未找到唯一明确的官网菜单':saved.phase==='settings'?'未找到唯一明确的设置入口':'未找到可安全识别的官网 Usage 区';
 if(saved.reason==='navigation-failed')detail='官网页面未能正常加载';
 if(saved.reason==='blocked-sensitive-route')detail='官网跳转到管理、账单或支付相关入口，已停止';
 if(saved.reason==='unexpected-official-route')detail='官网路径不属于当前已验证的设置入口，已停止';
 if(saved.reason==='unexpected-query')detail='官网附带未验证的跳转参数，已停止';
 if(saved.reason==='other-origin')detail='官网跳转到其他网站或弹窗，已停止';
 if(saved.reason==='reader-error')detail='读取窗口发生异常';
 if(saved.reason==='resource-changed')detail='官网客户端资源在核验后变化，本次已停止且未采用额度结果；请稍后手动查询';
 if(saved.reason==='binding-lost')detail='接入已变化，已停止读取';
 const proofReasons={'token-missing':'本地接入标记已失效','owner-mismatch':'原会话归属变化','view-missing':'原接入网页关闭','visit-not-current':'原网页已更换','visit-not-ready':'原网页仍在初始化','area-blocked':'原网页提示登录或异常','profile-mismatch':'原网页配置身份不匹配','profile-case':'原网页配置名称大小写不一致，未放宽校验','source-not-official':'原网页已离开官网','source-changed':'网页地址在核验期间变化','token-changed':'原绑定已重新建立或撤销','binding-changed':'原网页实例或接入已变化','marker-missing':'原网页缺少有效接入标记','login-visible':'原网页可见登录或验证码','editor-not-ready':'原绑定编辑器已不可用','proof-not-ready':'原绑定编辑器尚未达到可核验状态','proof-timeout':'原网页核验超时','proof-error':'原网页本地核验异常','awaiting-reply':'原网页正在等待回复'};
 if(Object.hasOwn(proofReasons,saved.reason))detail=proofReasons[saved.reason];
 if(saved.reason==='environment-mismatch')detail='浏览器环境不匹配，已停止';
 if(saved.reason==='profile-path-mismatch')detail='浏览器账号配置目录不匹配，已停止';
 if(saved.reason==='private-profile')detail='浏览器隐私会话与原登录不一致，已停止';
 if(saved.reason==='profile-inspection-failed')detail='无法核验浏览器配置，已停止';
 if(saved.reason==='user-active')detail='检测到你正在操作网页，自动读取已停止';
 if(saved.reason==='visible-view')detail='当前官网页面仍在显示，收起后再读取，不打扰操作';
 if(saved.reason==='generation-active')detail='官网正在生成回复，自动读取已停止';
 if(saved.reason==='foreign-popup')detail='网页有其他弹窗，自动读取未干扰';
 if(saved.reason==='lease-lost')detail='原网页操作许可已变化，自动读取已停止';
 if(saved.reason==='cleanup-unavailable')detail='无法明确识别本次打开的关闭按钮，未执行额外操作';
 if(saved.attempted===false)detail+='，未访问官网用量页';
 if(saved.reason==='unrecognized-fields')detail='已到达用量区，但官方字段未通过识别校验';
 return {label:labels[saved.status]||'未确认',detail:detail+'；最近尝试 '+quota341Time(saved.at)+'。',at:saved.at,status:saved.status};
}
function quota343Progress(m){
 if(!quota343Enabled()||m?.account!==quota343ActiveAccount||!Object.hasOwn(quota343PhaseNames,m.phase))return;
 const a=find(m.account);if(!a||a.provider)return;
 quota343Live.set(a.id,m.phase);quota342UpdateVisible(a);
}
function quota343Link(a,preferred){
 if(!a||a.provider||typeof linked==='undefined')return null;
 if(preferred&&linked.has(preferred)&&slots.get(preferred)?.account===a.id)return preferred;
 return [...linked].find(k=>slots.get(k)?.account===a.id)||null;
}
function quota343Schedule(delay=350){
 if(quota343Timer||quota343Running||quota343Stopped||!quota343Queued.size)return;
 quota343Timer=setTimeout(()=>{quota343Timer=0;quota343Drain().catch(()=>{});},delay);
}
function quota343Bind(k,automatic=true){
 if(!quota343Enabled()||quota343Stopped||typeof linked==='undefined'||!linked.has(k))return;
 const selected=slots.get(k),id=selected?.account,a=id?find(id):null;
 const related=typeof byId==='function'&&selected?.chat?byId(selected.chat):null;
 // An explicit newly created private side is only another view of the same
 // account quota. It must not schedule an additional automatic lookup.
 if(selected?.privateSession===true||related?.privateSession===true||selected?.chat===k&&k!==id)return;
 if(!a||a.provider||quota343Seen.has(id)||quota343Queued.has(id)||quota344InFlight===id||!quota343Link(a,k))return;
 if(quota344Rejected.has(id)&&automatic)return;
 if(!automatic)quota344Rejected.delete(id);
 const cache=quota342Record(a);
 // Single production verification selects an already-confirmed account without any
 // prior official snapshot. Preserve prior genuine results, even if they naturally age.
 if(cache&&(quota342Expiry(cache)>Date.now()||automatic&&!mode)){quota343Seen.add(id);return;}
 const trigger=automatic?'startup':'bind';
 if(!mode&&automatic){quota343Live.set(id,'cap');quota342UpdateVisible(a);return;} // live observer requires explicit existing read or later real bind
 if(trigger==='startup'&&(quota345StartupClosed||quota343StartupUsed+[...quota343Queued.values()].filter(j=>j.trigger==='startup').length>=quota345StartupLimit())){
  quota343Live.set(id,'cap');quota342UpdateVisible(a);return;
 }
 quota343Queued.set(id,{slot:k,trigger,retries:0});quota343Live.set(id,'queued');quota342UpdateVisible(a);quota342QueueDisplay();quota343Schedule();
}
function quota344Unbind(k){
 if(!quota343Enabled())return;
 for(const [id,slot] of quota344Rejected)if(slot===k)quota344Rejected.delete(id);
}
function quota343ScanLinked(){if(quota343Enabled()&&typeof linked!=='undefined')for(const k of linked)quota343Bind(k,true);}
async function quota343Drain(){
 if(!quota343Enabled()||quota343Stopped||quota343Running||!quota343Queued.size)return;
 if((typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342Pending||quota342QueueRunning||jobs.size||batch||closingPages||$('#popup')?.open){quota343Schedule(1200);return;}
 const [id,job]=quota343Queued.entries().next().value,a=find(id),k=quota343Link(a,job.slot),cache=quota342Record(a);
 if(!a||!k||a.provider||quota343Seen.has(id)||cache&&quota342Expiry(cache)>Date.now()){
  quota343Queued.delete(id);quota343Live.delete(id);if(a){if(cache&&quota342Expiry(cache)>Date.now())quota343Seen.add(id);quota342UpdateVisible(a);}
  quota342QueueDisplay();quota343Schedule();return;
 }
 if(job.trigger==='startup'&&(quota345StartupClosed||quota343StartupUsed>=quota345StartupLimit())){quota343Queued.delete(id);quota343Live.set(id,'cap');quota342UpdateVisible(a);quota342QueueDisplay();quota343Schedule();return;}
 if(job.waitHidden&&docked===k){quota343Schedule(1200);return;} // only local state, no repeated website/preflight calls while visible
 if(quota342Busy(a,k)){quota343Schedule(1200);return;}
 quota343Queued.delete(id);quota344InFlight=id;
 quota343Running=true;quota343Live.set(id,'proof');quota342UpdateVisible(a);quota342QueueDisplay();
 let requeued=false;
 try{
  const raw=await quota342Refresh(a,{slot:k,trigger:job.trigger});
  const result=typeof raw==='string'?{status:raw,attempted:false,reason:raw}:raw;
  if(job.trigger==='startup'&&result?.reason==='limit')quota345StartupClosed=true;
  if(result?.attempted!==false){quota343Seen.add(id);if(typeof official411Attempted!=='undefined')official411Attempted.add(id);if(job.trigger==='startup')quota343StartupUsed++;}
  else if(!quota343Stopped&&quota343Link(a,k)===k&&result.reason==='visible-view'&&!job.waitHidden&&docked===k){
   quota343Queued.set(id,{...job,waitHidden:true});quota343Live.set(id,'queued');requeued=true;
  }else if(!quota343Stopped&&quota343Link(a,k)===k&&job.retries<1&&['busy','awaiting-reply','proof-not-ready','proof-timeout','visit-not-ready'].includes(result.reason)){
   // Exactly one local preflight recheck, never a second actual website visit.
   quota343Queued.set(id,{slot:k,trigger:job.trigger,retries:job.retries+1});quota343Live.set(id,'queued');requeued=true;
  }else quota344Rejected.set(id,k);
  if(result?.status==='cancelled'&&result.reason==='cancelled'&&quota343Link(a,k))quota343Stop();
 }finally{quota344InFlight='';quota343Running=false;if(!requeued)quota343Live.delete(id);if(find(id)===a)quota342UpdateVisible(a);quota342QueueDisplay();quota343Schedule(requeued?1200:350);}
}
function quota343Stop(){
 quota343Stopped=true;clearTimeout(quota343Timer);quota343Timer=0;
 for(const [id] of quota343Queued){const a=find(id);if(a){quota343Live.set(id,'cancelled');quota342UpdateVisible(a);}}
 quota343Queued.clear();quota342QueueDisplay();
}
function quota343Diagnostic(a,r){
 const status=quota343Statuses.has(r.status)?r.status:'unrecognized',phase=Object.hasOwn(quota343PhaseNames,r.phase)?r.phase:r.status==='ok'?'read':'opening';
 const defaults={ok:'validated',auth:'auth',blocked:'blocked-route','ambiguous-nav':'ambiguous-control','not-usage':'missing-control',unrecognized:'unrecognized-fields',cancelled:'cancelled',timeout:'timeout','not-visible':'not-visible',throttled:'throttled',waiting:'missing-control',changed:'changed',busy:'busy',limit:'limit','save-failed':'save-failed'};
 return {account:a.id,status,phase,reason:quota343Reasons.has(r.reason)?r.reason:(defaults[status]||'reader-error'),attempted:typeof r.attempted==='boolean'?r.attempted:undefined,at:Date.now()};
}
async function quota343Apply(a,r,automatic){
 if(!quota343Enabled())return quota342Accept(a,r,true,automatic);
 const before=a.quota342,beforeDirect=a.quota347,previous=a.quota343Attempt,attempt=quota343Diagnostic(a,r);
 if(r.status==='ok'){
  const source=r.source==='official-subscription'?'official-subscription':'official-page',field=source==='official-subscription'?'quota347':'quota342';
  const q=quota342Record({id:a.id,[field]:{source,account:a.id,kind:r.kind,value:r.value,period:r.period,at:r.at,resetAt:r.resetAt??null,extraTokens:r.extraTokens??null,...quota3412Fields(r)}}),old=quota342Record(a);
  if(!q||q.at<Date.now()-60000||old&&q.at<old.at){attempt.status='unrecognized';attempt.reason='unrecognized-fields';}
 }
 a.quota343Attempt=attempt;
 const result=await quota342Accept(a,r,true,automatic);
 if(r.status==='ok'&&result!=='ok'&&attempt.status==='ok'){attempt.status='save-failed';attempt.reason='save-failed';}
 if(a.quota342===before&&a.quota347===beforeDirect){
  try{await write()}catch{if(a.quota343Attempt===attempt){if(previous===undefined)delete a.quota343Attempt;else a.quota343Attempt=previous}}
 }
 if(Number.isSafeInteger(r.ordinal)&&r.ordinal>0)await call('quota343Commit',{id:a.id,ordinal:r.ordinal,status:result==='ok'?'committed':attempt.status==='save-failed'?'save-failed':'rejected'}).catch(()=>{});
 quota342UpdateVisible(a);
 return result;}
function quota3412MonthDay(raw){
 if(typeof raw!=='string'||raw.length>100)return null;
 const text=raw.trim().replace(/[ \t\u00a0]+/g,' ');
 const cn=text.match(/^(?:周限额(?:重置时间|重置日期)\s*[:：]\s*|周限额(?:将于|将在)\s*)?([0-9]{1,2})月\s*([0-9]{1,2})日(?:\s*重置)?[。.]?$/);
 const en=text.match(/^(?:weekly (?:usage )?limit resets? (?:on|at) )?(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+([0-9]{1,2})[.]?$/i);
 const short=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 let month=cn?Number(cn[1]):en?short.findIndex(x=>x.toLowerCase()===en[1].slice(0,3).toLowerCase())+1:0,day=Number(cn?.[2]??en?.[2]);
 if(!month||month>12||day<1||day>[31,29,31,30,31,30,31,31,30,31,30,31][month-1])return null;
 return cn?month+'月'+day+'日':short[month-1]+' '+day;
}
function quota3412PlanLabel(raw){
 if(typeof raw!=='string'||raw.length>24)return null;
 const s=raw.trim();
 return /^(?:Free plan|Power plan|Maximum plan|Plus|免费版|订阅版|赠送版)$/i.test(s)?s:null;
}
function quota3412TokenText(raw){
 if(typeof raw!=='string'||raw.length>80)return null;
 const s=raw.trim().replace(/[ \t\u00a0]+/g,' ');
 const amount='(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,16})(?:\\.[0-9]{1,6})?';
 const unit=amount+'\\s*(?:[KMBT]|万|亿|兆|千|百万|十亿)?\\s*(?:个\\s*)?(?:tokens?|词元|令牌)';
 const m=s.match(new RegExp('^(?:剩余|remaining)\\s*[:：]?\\s*('+unit+')$','i'))||s.match(new RegExp('^('+unit+')\\s+(?:left|remaining)$','i'));
 return m?'剩余 '+m[1]:null;
}
function quota3412Fields(raw){
 const out={},plan=quota3412PlanLabel(raw?.planLabel),date=quota3412MonthDay(raw?.resetDateLabel),token=quota3412TokenText(raw?.extraTokenText);
 const used=raw?.extraUsedPct;
 if(plan)out.planLabel=plan;if(date)out.resetDateLabel=date;if(token)out.extraTokenText=token;
 if(typeof used==='number'&&Number.isFinite(used)&&used>=0&&used<=100)out.extraUsedPct=used;
 if(raw?.extraNoExpiry===true&&(out.extraUsedPct!=null||token||Number.isSafeInteger(raw?.extraTokens)&&raw.extraTokens>=0))out.extraNoExpiry=true;
 return out;
}
function quota342RecordValue(a,raw,source,now=Date.now()){
 if(!raw||raw.source!==source||raw.account!==a.id||a.provider)return null;
 if(!['usedPct','remainingPct','tokens','limited'].includes(raw.kind)||!['week','unknown'].includes(raw.period))return null;
 const base=quota341Record({...raw,source:'manual'},now);if(!base)return null;
 if(raw.extraTokens!=null&&(!Number.isSafeInteger(raw.extraTokens)||raw.extraTokens<0))return null;
 const failedAt=quota341Date(raw.failedAt)&&raw.failedAt>=base.at&&raw.failedAt<=now?raw.failedAt:null;
 return {...base,account:a.id,source,extraTokens:raw.extraTokens??null,failedAt,...quota3412Fields(raw)};
}
function quota342Record(a,now=Date.now()){
 const visible=quota342RecordValue(a,a?.quota342,'official-page',now),direct=quota342RecordValue(a,a?.quota347,'official-subscription',now);
 return direct&&(!visible||direct.at>=visible.at)?direct:visible;
}
function quota342Expiry(q){return Math.min(q.at+quota342TTL,q.resetAt??Infinity,q.failedAt??Infinity)}
function quota342View(a,now=Date.now()){
 const manual=quota341View(a,now),q=quota342Record(a,now);
 if(!q)return {...manual,detail:manual.detail+(quota342Failures.has(a?.id)?' 最近一次官网读取未成功，未生成数字。':'')};
 const stale=quota342Expiry(q)<=now;
 if(stale&&manual.record&&manual.state!=='stale'&&manual.record.at>=q.at)return {...manual,detail:manual.detail+' 上次官网快照已待更新。'};
 let text,remaining;
 if(q.kind==='usedPct'){remaining=Math.round((100-q.value)*1e6)/1e6;text='剩余 '+remaining+'%（已用 '+q.value+'%）';}
 else if(q.kind==='remainingPct'){remaining=q.value;text='剩余 '+remaining+'%';}
 else if(q.kind==='tokens')text='剩余 '+q.value+' Token';
 else text='已达限制';
 const empty=q.kind==='limited'||(remaining??q.value)===0,low=!empty&&remaining!=null&&remaining<=10;
 const period=q.period==='week'?'周用量':'用量',detail=(q.source==='official-subscription'?'来源：官网订阅读取，非实时。读取于 ':'来源：官网 Usage 可见字段，非实时。读取于 ')+quota341Time(q.at)+'；'+(q.period==='week'?'周期：本周。':'官网周期未注明。')+
  (q.kind==='usedPct'?'剩余百分比按 100% - 官网已用百分比换算，并非官网直接提供的剩余值。':'')+
  (q.resetAt?'官网明确重置时间：'+quota341Time(q.resetAt)+'。':q.resetDateLabel?'官网重置日期：'+q.resetDateLabel+'，具体时刻未提供。':'官网重置时间未识别。')+
  (q.extraTokens!=null?'另有 '+q.extraTokens+' 额外 Token（不计入上述额度）。':'')+(q.extraUsedPct!=null?'额外额度已使用 '+q.extraUsedPct+'%，不计入周额度。':'')+(q.extraTokenText?'额外额度 '+q.extraTokenText+'（官网标签）。':'')+(q.extraNoExpiry?'官网注明额外额度从不过期。':'')+
  (q.failedAt?'最近一次读取未成功，历史值保留。':'')+' 15 分钟后或官网注明的更早重置时间标为待更新，不推断刷新后的余额。';
 return {state:stale?'stale':empty?'empty':low?'low':'official',label:stale?'官网快照 · 待更新':'官网 · '+period+' '+text,display:text,detail,record:q,expiry:quota342Expiry(q)};
}
function quota342UpdateVisible(a){
 for(const el of document.querySelectorAll('.quota341[data-quota341-key]'))if(el.dataset.quota341Key===a.id)el.outerHTML=quota341Compact(a,el.dataset.quota341Variant);
 const panel=$('#quota341Panel');
 if(panel?.dataset.quota342Account===a.id){panel.outerHTML=quota341Summary(a);act('quota341Edit',()=>quota341Form(a));act('quota342Read',()=>quota411ReadAccount(a));}
 quota3411ChatQueryDisplay();
}
function quota342Busy(a,k){
 return !!((typeof privateSessionBusy==='function'&&privateSessionBusy())||jobs.size||batch||closingPages||(typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,k))||$('#popup')?.open);
}
async function quota342Save(a,next){
 const field=next.source==='official-subscription'?'quota347':'quota342',previous=a[field];a[field]=next;
 try{await write();return true}catch{if(a[field]===next){if(previous===undefined)delete a[field];else a[field]=previous}return false;}
}
const quota342Metric=r=>JSON.stringify([r.source,r.kind,r.value,r.period,r.resetAt??null,r.extraTokens??null,quota3412Fields(r)]);
async function quota342Read(a,k,explicit=false){
 if(!a||a.provider||find(a.id)!==a||!k||docked!==k||slots.get(k)?.account!==a.id||quota342Busy(a,k)||quota342Pending)return;
 let now=Date.now();if(now-(quota342Last.get(a.id)??-Infinity)<8000){if(explicit)notice('额度读取频繁，请稍后再试。');return;}
 quota342Pending=true;quota342Last.set(a.id,now);
 try{
  let r;try{r=await call('quota342Read',{id:k,profile:a.id})}catch{r={status:'unrecognized',account:a.id,slot:k}}
  if(find(a.id)!==a||docked!==k||slots.get(k)?.account!==a.id||quota342Busy(a,k)||r?.account!==a.id||r?.slot!==k)return;
  return await quota342Accept(a,r,explicit);
 }finally{quota342Pending=false;}
}
async function quota342Accept(a,r,explicit,silent=false){
 const now=Date.now(),old=quota342Record(a,now);
 if(r.status==='ok'){
  const source=r.source==='official-subscription'?'official-subscription':'official-page',field=source==='official-subscription'?'quota347':'quota342';
  const next={source,account:a.id,kind:r.kind,value:r.value,period:r.period,at:r.at,resetAt:r.resetAt??null,extraTokens:r.extraTokens??null,...quota3412Fields(r)};
  const q=quota342Record({id:a.id,[field]:next},now);
  if(q&&q.at>=now-60000&&(!old||q.at>=old.at)){
   quota342Failures.delete(a.id);
   if(explicit||!old||old.failedAt||quota342Metric(q)!==quota342Metric(old)||now-old.at>=quota342WriteInterval){
    if(await quota342Save(a,next)){if(explicit&&!silent)notice('官网额度已读取。');}
    else {quota342Failures.set(a.id,'save');quota342UpdateVisible(a);return 'failed';}
   }
   quota342UpdateVisible(a);return 'ok';
  }
 }
 if(['changed','throttled','waiting','cancelled'].includes(r.status))return r.status;
 if(!explicit&&['not-usage','not-visible'].includes(r.status))return r.status;
 quota342Failures.set(a.id,r.status==='not-usage'?'not-usage':'unrecognized');
 if(old&&!old.failedAt)await quota342Save(a,{...old,failedAt:now});
 quota342UpdateVisible(a);
 if(explicit&&!silent)notice(r.status==='auth'?'此账号未登录、需验证或官网拒绝读取，请自行核对。':r.status==='not-usage'?'未识别到官网用量区。也可自行打开「菜单 → 设置」，显示后会自动尝试读取。':'未能可靠读取官网额度，请稍后核对 Usage 页面。');
 return 'failed';
}
function quota342Poll(){
 const k=docked,s=k?slots.get(k):null,a=s?find(s.account):null;
 if(a&&!quota342QueueRunning&&!quota343Running&&!quota343Queued.size)quota342Read(a,k).catch(()=>{});
}
let quota342QueueRunning=false,quota342QueueCancelled=false;
const quota342RefreshLast=new Map();
async function quota342Refresh(a,autoJob=null,chatGuard=null){
 const automatic=!!autoJob;
 if(chatGuard&&(!chatGuard.valid()||automatic||quota343Link(a,chatGuard.slot)!==chatGuard.slot))return 'changed';
 if(!a||a.provider||find(a.id)!==a||quota342Busy(a,null)||quota342Pending)return 'busy';
 const now=Date.now();if(now-(quota342RefreshLast.get(a.id)??-Infinity)<30000)return 'throttled';
 if(automatic&&(!quota343Enabled()||quota343Link(a,autoJob.slot)!==autoJob.slot))return 'changed';
 quota342Pending=true;if(!automatic)quota342RefreshLast.set(a.id,now);
 const selectedSlot=automatic?autoJob.slot:chatGuard?chatGuard.slot:quota347ShellEnabled()?quota343Link(a):null;
 const boundGuard=automatic&&quota346ShellEnabled()||!!selectedSlot&&quota347ShellEnabled()||!!chatGuard,selection=boundGuard?quota346ShellSelection():'';
 const localChatBefore=typeof activeId==='undefined'?'':activeId,localScreenBefore=typeof screen==='undefined'?'':screen;
 if(boundGuard){quota346ShellAccount=a.id;quota346ShellInterrupted=false;}
 if(quota343Enabled()){quota343ActiveAccount=a.id;quota343Live.set(a.id,automatic?'proof':'opening');quota342UpdateVisible(a);}
 try{
  let r;try{r=automatic?await call('quota343Auto',{id:a.id,slot:autoJob.slot,trigger:autoJob.trigger}):await call('quota342Refresh',{id:a.id,slot:selectedSlot||'',priorOfficial:!!quota342RecordValue(a,a.quota342,'official-page')})}
  catch{r={status:'unrecognized',account:a.id,slot:'refresh',phase:'opening',reason:'reader-error'}}
  const shellChanged=boundGuard&&(quota346ShellInterrupted||quota346ShellEnabled()&&quota346ShellSelection()!==selection||quota347ShellEnabled()&&(typeof activeId!=='undefined'&&activeId!==localChatBefore||typeof screen!=='undefined'&&screen!==localScreenBefore));
  const chatChanged=!!chatGuard&&(!chatGuard.valid()||quota343Link(a,chatGuard.slot)!==chatGuard.slot);
  if(boundGuard)quota346ShellAccount='';
  const attempted=r?.attempted!==false; // missing/uncertain receipt is never replayed
  if(automatic&&attempted)quota342RefreshLast.set(a.id,now);
  if(find(a.id)!==a||a.provider||r?.account!==a.id||r?.slot!=='refresh')return automatic?{status:'changed',attempted,reason:'binding-changed'}:'changed';
  if(shellChanged||chatChanged)r={status:'cancelled',account:a.id,slot:'refresh',phase:r.phase||'read',reason:'user-active',attempted,ordinal:r.ordinal};
  if(automatic&&quota343Link(a,autoJob.slot)!==autoJob.slot)r={status:'cancelled',account:a.id,slot:'refresh',phase:r.phase||'read',reason:'binding-lost',attempted,ordinal:r.ordinal};
  if(quota342Busy(a,null)&&r.status==='ok')r={status:'busy',account:a.id,slot:'refresh',phase:'read',reason:'busy',ordinal:r.ordinal,attempted};
  const result=await quota343Apply(a,r,automatic);
  return automatic?{status:result,attempted,reason:r.reason||r.status}:result;
 }finally{if(boundGuard&&quota346ShellAccount===a.id)quota346ShellAccount='';quota342Pending=false;if(quota343ActiveAccount===a.id){quota343ActiveAccount='';quota343Live.delete(a.id);if(find(a.id)===a)quota342UpdateVisible(a);}}
}
async function quota342ReadButton(a){
 if(quota342QueueRunning||quota342Pending||quota342Busy(a,null))return notice('有操作正在进行，请结束后读取官网额度。');
 const result=await quota342Refresh(a);
 if(result==='throttled')notice('额度读取频繁，请稍后再试。'); if(result==='cancelled')notice('已取消读取。');
}
function quota411ReadAccount(a){return typeof official411AutoEnabled==='function'&&official411AutoEnabled()&&!a.provider?official411Manual(a):quota342ReadButton(a)}
function quota342QueueDisplay(){
 const start=$('#quota342Selected'),stop=$('#quota342Stop');
 if(start){
  const n=typeof accountBatchSelectedIds==='function'?accountBatchSelectedIds().length:0;
  start.textContent='刷新选中额度'+(n?' ('+n+')':'');
  start.disabled=!!(typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342QueueRunning||quota343Running||!n;
 }
 if(stop)stop.hidden=!quota342QueueRunning&&!quota343Running&&!quota343Queued.size;
 quota3411ChatQueryDisplay();
}
async function quota342RefreshSelected(){
 if((typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342QueueRunning||quota342Pending||jobs.size||batch||closingPages)return notice('请等待当前会话创建或操作结束。');
 const ids=typeof accountBatchSelectedIds==='function'?accountBatchSelectedIds():[];
 const accounts=[...new Set(ids)].map(find).filter(a=>a&&!a.provider);
 if(!accounts.length)return notice('请先选择要读取额度的账号。');
 quota342QueueRunning=true;quota342QueueCancelled=false;quota342QueueDisplay();
 let ok=0,done=0;
 try{
  for(const a of accounts){
   if(quota342QueueCancelled||quota342Busy(a,null))break;
   notice('正在只读刷新 '+(done+1)+'/'+accounts.length+' 个已选账号的官网额度。');
   const result=await quota342Refresh(a);done++;if(result==='ok')ok++;
   if(result==='cancelled'||result==='busy'||result==='changed')break;
  }
 }finally{quota342QueueRunning=false;quota342QueueDisplay();notice('额度读取结束：'+ok+' 个成功，'+(done-ok)+' 个未确认，'+(accounts.length-done)+' 个未读取。')}
}
// Explicit chat-only handoff to the existing manual quota reader. No new
// account is connected, no slot is created, and no automatic read is queued.
function quota3411ChatIds(c){
 if(!c||!Array.isArray(c.ids))return [];
 return [...new Set(c.group?c.ids:c.ids.slice(0,1))];
}
function quota3411ChatSame(c,ids){
 if(typeof current!=='function'||typeof screen==='undefined'||screen!=='inbox'||current()!==c)return false;
 const now=quota3411ChatIds(c);return now.length===ids.length&&now.every((id,i)=>id===ids[i]);
}
function quota3411ChatEntries(c,ids){
 return ids.map(id=>{const a=find(id);if(!a||a.provider)return null;
  const preferred=c.group?c.slots?.[id]:typeof privateSlot==='function'?privateSlot(c,id):c.privateSession===true?null:id;
  if(c.privateSession===true&&!preferred)return null;
  const slot=quota343Link(a,preferred);
  return slot?{a,slot}:null;
 }).filter(Boolean);
}
function quota3411ChatModal(c){
 const popup=$('#popup'),modal=$('#studioQuotaModal');
 return !!(popup?.open&&modal&&popup.contains(modal)&&modal.dataset.studioQuotaChat===c?.id);
}
function quota3411ChatQueryView(c){
 const ids=quota3411ChatIds(c),same=quota3411ChatSame(c,ids),own=quota3411ChatRun?.c===c;
 const busy=(typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342QueueRunning||quota342Pending||quota343Running||jobs.size||batch||closingPages||!!docked;
 const last=quota3411ChatLast?.c===c&&quota3411ChatSame(c,quota3411ChatLast.ids)?quota3411ChatLast.status:'';
 const count=same?quota3411ChatEntries(c,ids).length:0;
 const title=own?'正在查询当前会话中已接入的账号':busy?'请结束任务或收起官网网页后查询':count?'只查询当前会话已接入的 '+count+' 个账号，保留已有额度记录':'当前会话没有已接入的可查询账号';
 return {label:own?'查询中…':'查询额度',disabled:!same||!!busy,title,status:own?quota3411ChatRun.status:last};
}
function quota3411ChatQueryDisplay(){
 if(typeof current!=='function'||typeof screen==='undefined'||screen!=='inbox')return;
 const c=current();if(!c)return;
 const view=quota3411ChatQueryView(c);
 for(const suffix of ['Side','Modal']){
  if(suffix==='Modal'&&!quota3411ChatModal(c))continue;
  const b=$('#studioQuotaQuery'+suffix),status=$('#studioQuotaQueryStatus'+suffix);
  if(b){b.textContent=view.label;b.disabled=view.disabled;b.title=view.title;b.setAttribute('aria-label',view.title);}
  if(status){status.textContent=view.status||'';status.hidden=!view.status;}
 }
}
async function quota3411ChatQuery(c,fromModal=false){
 const ids=quota3411ChatIds(c);
 if(!quota3411ChatSame(c,ids)||fromModal&&!quota3411ChatModal(c))return notice('当前会话已变化，请重新查询。');
 if((typeof privateSessionBusy==='function'&&privateSessionBusy())||quota342QueueRunning||quota342Pending||quota343Running||jobs.size||batch||closingPages||docked||$('#popup')?.open&&!fromModal)return notice('请结束任务或收起官网网页后查询额度。');
 const entries=quota3411ChatEntries(c,ids),skipped=ids.length-entries.length;
 if(!entries.length){quota3411ChatLast={c,ids,status:'当前会话没有已接入的可查询账号。'};quota3411ChatQueryDisplay();return notice(quota3411ChatLast.status);}
 if(fromModal)closePop(); // only the verified read-only quota modal of this chat
 const run={c,ids,cancelled:false,status:'正在查询 '+entries.length+' 个已接入账号…'};
 quota3411ChatRun=run;quota342QueueRunning=true;quota342QueueCancelled=false;quota342QueueDisplay();
 let ok=0,done=0,stopped=false;
 const currentScope=()=>quota3411ChatRun===run&&!run.cancelled&&!quota342QueueCancelled&&quota3411ChatSame(c,ids)&&!docked;
 try{
  for(const entry of entries){
   const {a,slot}=entry;
   const valid=()=>currentScope()&&find(a.id)===a&&!a.provider&&quota343Link(a,slot)===slot&&!quota342Busy(a,slot);
   if(!valid()){stopped=true;break;}
   run.status='正在查询 '+(done+1)+' / '+entries.length;quota3411ChatQueryDisplay();
   const result=await quota342Refresh(a,null,{slot,valid});done++;if(result==='ok')ok++;
   if(!currentScope()||['cancelled','busy','changed'].includes(result)){stopped=true;break;}
  }
 }catch{stopped=true;}finally{
  const summary=(stopped?'查询已停止':'查询完成')+'：'+ok+' 个成功，'+(done-ok)+' 个未确认，'+(entries.length-done)+' 个未查询'+(skipped?'，'+skipped+' 个未接入或接口账号已跳过':'')+'。';
  quota3411ChatLast={c,ids,status:summary};quota3411ChatRun=null;quota342QueueRunning=false;quota342QueueDisplay();notice(summary);
 }
}
async function quota342StopSelected(){
 quota342QueueCancelled=true;if(quota343Enabled())quota343Stop();await call('quota342Cancel').catch(()=>{});
}

let quota341Timer=0,quota341Next=Infinity;
function quota341WakeAt(at){
 if(!at||at<=Date.now()||at>=quota341Next)return;
 clearTimeout(quota341Timer);quota341Next=at;
 quota341Timer=setTimeout(()=>{quota341Next=Infinity;
  for(const el of document.querySelectorAll('.quota341[data-quota341-key]')){const a=find(el.dataset.quota341Key);if(a)el.outerHTML=quota341Compact(a,el.dataset.quota341Variant)}
  if(typeof $==='function'){const panel=$('#quota341Panel'),a=panel?.dataset?.quota342Account?find(panel.dataset.quota342Account):null;if(a)quota342UpdateVisible(a)}
 },Math.min(2147483600,Math.max(1,at-Date.now()+20)));
}
// A readable, chat-only layout of the same validated view. The ordinary compact
// account badge and all data acquisition, storage and expiry rules remain unchanged.
function quota3412ChatView(a,q=quota342View(a),d=quota343Status(a),now=Date.now()){
 const r=q.record,fresh=!!r&&q.state!=='stale',official=r&&r.source!=='manual';
 const source=r?r.source==='manual'?'手记':r.source==='official-subscription'?'官网订阅':'官网 Usage':'暂无可核实记录';
 const pct=fresh&&['usedPct','remainingPct'].includes(r.kind)?r.value:null;
 const usedPct=pct==null?null:r.kind==='usedPct'?pct:Math.round((100-pct)*1e6)/1e6;
 const remainingPct=pct==null?null:r.kind==='remainingPct'?pct:Math.round((100-pct)*1e6)/1e6;
 const meterLabel=pct==null?'':r.kind==='usedPct'?'已使用':'剩余';
 const weekly={state:q.state,planLabel:official?r.planLabel??null:null,period:r?.period??'unknown',label:meterLabel,value:pct!=null?pct+'%':fresh?q.display:q.state==='stale'?'待更新':q.label,
  meterPct:pct,meterLabel,usedPct:r?.kind==='usedPct'?usedPct:null,remainingPct:official||r?.kind==='remainingPct'?remainingPct:null,source,at:r?.at??null,resetAt:r?.resetAt??null,resetText:'重置时间未提供'};
 if(r?.resetAt){
  const date=quota341Time(r.resetAt),prefix=official?'官网重置时间：':'手记重置时间：',ms=r.resetAt-now;
  if(ms<=0)weekly.resetText=prefix+date+' · 已到重置时间，待更新';
  else if(!fresh)weekly.resetText=prefix+date+' · 记录待更新';
  else{
   const mins=Math.max(1,Math.ceil(ms/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60),minutes=mins%60;
   weekly.resetText=prefix+date+' · 约 '+(days?days+'天 ':'')+(hours?hours+'小时 ':'')+(days?'':minutes+'分钟')+'后重置';
   quota341WakeAt(Math.min(r.resetAt,now+60000));
  }
 }else if(official&&r.resetDateLabel)weekly.resetText='官网日期 '+r.resetDateLabel+' · 具体时刻未提供';
 const latest=quota342Record(a,now),known=!!latest&&(latest.extraUsedPct!=null||latest.extraTokenText||latest.extraTokens!=null);
 // Supplemental freshness is independent of the weekly reset. No weekly refill
 // is synthesized; a supplemental snapshot is still subject to the local TTL.
 const expiry=latest?Math.min(latest.at+quota342TTL,latest.failedAt??Infinity):null;
 const state=!known?'unknown':expiry<=now?'stale':'known';
 if(state==='known')quota341WakeAt(expiry);
 const extra={state,usedPct:state==='known'?latest.extraUsedPct??null:null,remainingPct:state==='known'&&latest.extraUsedPct!=null?Math.round((100-latest.extraUsedPct)*1e6)/1e6:null,
  meterPct:state==='known'?latest.extraUsedPct??null:null,meterLabel:'已使用',
  tokenText:state==='known'?(latest.extraTokenText??(latest.extraTokens!=null?'剩余 '+latest.extraTokens+' Token':null)):null,
  expiryText:state==='unknown'?'额外额度未提供，查询后确认':state==='stale'?'额外额度记录待更新':latest.extraNoExpiry?'从不过期':'有效期未提供',
  source:known?(latest.source==='official-subscription'?'官网订阅':'官网 Usage'):'暂无可核实记录',at:known?latest.at:null};
 const diagnostic=d&&(d.pending||d.status!=='ok'&&q.state!=='official')?d.label+(d.at?' · 尝试 '+quota341ShortTime(d.at):''):'';
 return {weekly,extra,diagnostic};
}
function quota341ChatDetail(a,q,d){
 if(typeof studioQuota3412Detail==='function')return studioQuota3412Detail(a,q,d,quota3412ChatView(a,q,d));
 const r=q.record,fresh=r&&q.state!=='stale';
 const m=fresh&&q.display?.match(/^(剩余|已用) (.+?)(?:（已用 (.+)）)?$/);
 const label=m?m[1]:'',value=m?m[2]:fresh?q.display:q.state==='stale'?'待更新':q.label;
 const pct=m&&['remainingPct','usedPct'].includes(r.kind)&&m[2].endsWith('%')?Number(m[2].slice(0,-1)):null;
 const hasPercent=Number.isFinite(pct)&&pct>=0&&pct<=100;
 const source=r?(q.state==='stale'?(r.source==='manual'?'手记到期':'官网快照'):r.source==='official-subscription'?'官网订阅':r.source==='official-page'?'官网 Usage':'手记'):'暂无可核实记录';
 const period=r?(r.period==='unknown'?'周期未注明':quota341Periods.get(r.period)):'';
 const diagnostic=d&&(d.pending||d.status!=='ok'&&q.state!=='official')?d.label+(d.at?' · 尝试 '+quota341ShortTime(d.at):''):'';
 return '<span class="quota341 quota349-detail" data-quota341-variant="chat-detail" data-quota-state="'+q.state+'" data-quota341-key="'+esc(a?.id||'')+'" title="'+esc(q.detail+(d?' '+d.detail:''))+'">'+
 '<span class="quota349-metric'+(m?'':' quota349-status')+'">'+(label?'<span class="quota349-metric-label">'+esc(label)+'</span> ':'')+'<strong class="quota349-value">'+esc(value)+'</strong></span>'+
 (hasPercent?'<progress class="quota349-progress" max="100" value="'+pct+'" aria-label="'+esc(label+'百分比（记录值）')+'"></progress>':'')+
 (m?.[3]?'<span class="quota349-secondary">已用 '+esc(m[3])+'</span>':'')+
 '<span class="quota349-meta"><span>'+esc(source+(period?' · '+period:''))+'</span>'+(r?'<span>记录 '+esc(quota341ShortTime(r.at))+'</span>':'')+'</span>'+
 (diagnostic?'<span class="quota349-diagnostic">'+esc(diagnostic)+'</span>':'')+'</span>';
}
function quota341Compact(a,variant='compact'){
 if(variant==='official-compact'&&typeof official411Compact==='function')return official411Compact(a);
 if(variant==='official-detail'&&typeof official411Detail==='function')return official411Detail(a);
 const q=quota342View(a),d=quota343Status(a);if(q.record&&q.state!=='stale')quota341WakeAt(q.expiry??quota341Expiry(q.record));
 if(variant==='chat-detail')return quota341ChatDetail(a,q,d);
 const extra=d&&(d.pending||d.status!=='ok'&&q.state!=='official')?' · '+esc(d.label)+(d.at?' · 尝试 '+esc(quota341ShortTime(d.at)):''):'';
 return '<span class="quota341" data-quota-state="'+q.state+'" data-quota341-key="'+esc(a?.id||'')+'" title="'+esc(q.detail+(d?' '+d.detail:''))+'">'+esc(q.label)+(q.record?' · 记录 '+esc(quota341ShortTime(q.record.at)):'')+extra+'</span>';
}
function quota341Summary(a){
 const official=typeof official411AutoEnabled==='function'&&official411AutoEnabled()&&!a.provider;
 const q=quota342View(a),manual=quota341View(a),d=official?null:quota343Status(a);
 return '<div id="quota341Panel" data-quota342-account="'+esc(a.id)+'" class="record"><h3>账号额度</h3>'+quota341Compact(a,official?'official-detail':'compact')+
 '<p class="hint">'+esc(q.detail)+'</p>'+(q.record?'<p>上次'+(q.record.source==='manual'?'手记':'官网快照')+'：'+esc(q.display)+'。实际额度以官网为准。</p>':'')+
 (d?'<p class="hint" id="quota343Status">'+esc(d.detail)+'</p>':'')+
 (q.record&&q.record.source!=='manual'&&manual.record?'<p class="hint">备用手记：'+esc(manual.display)+' · '+esc(quota341Time(manual.record.at))+'</p>':'')+
 (official?'<p class="hint">已登录账号自动排队读取，也可点「读取官网用量」刷新。不改变官网对话。官网设置中的 Usage 是最终依据；未登录或字段不明确时显示未知。</p>':'<p class="hint">确认接入后会排队自动读取一次；也可点「读取官网用量」独立刷新。读取在本账号独立只读窗口完成，不影响已有聊天。也可正常打开官网 Usage，显示后自动尝试识别。未登录、需验证或字段不明确时不推算额度。</p>')+
 btn('quota342Read','读取官网用量',null,'border')+btn('quota341Edit',manual.record?'更新手记':'手动记录',null,'border')+'</div>';
}
function quota341Form(a){
 const q=quota341Record(a.quota341), options=(map,selected)=>Array.from(map,([v,t])=>opt(v,t,selected)).join('');
 modal('手动记录额度','<p class="hint">仅记录你刚在此账号官网看到的一个指标。不会读取网页、发送消息或改变账号额度。</p>'+
 '<label for="quota341Kind">官网显示的指标</label><select id="quota341Kind">'+opt('','请选择',q?.kind||'')+options(quota341Kinds,q?.kind||'')+'</select>'+
 '<div id="quota341ValueWrap"><label for="quota341Value">官网显示的数值</label><input id="quota341Value" type="number" min="0" step="any" value="'+esc(q?.value??'')+'"></div>'+
 '<label for="quota341Period">适用周期</label><select id="quota341Period">'+options(quota341Periods,q?.period||'unknown')+'</select>'+
 '<label for="quota341Reset">官网注明的重置时间（可选，本地时间）</label><input id="quota341Reset" type="datetime-local" step="1">'+
 '<p class="hint">如果官网没有给出时间，请留空。24 小时后或注明的重置时间（较早者）只提示待更新，不会推断余额。</p>',
 (q?btn('quota341Clear','清除手记',null,'border'):'')+btn('quota341Save','保存手记',null,'primary'));
 const kind=$('#quota341Kind'),value=$('#quota341Value'),reset=$('#quota341Reset');
 if(q?.resetAt){const d=new Date(q.resetAt);reset.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19)}
 const toggle=()=>{const k=kind.value;$('#quota341ValueWrap').hidden=k==='limited';value.disabled=k==='limited';value.max=k==='remainingPct'||k==='usedPct'?'100':'';value.step=k==='tokens'||k==='count'?'1':'any'};
 kind.onchange=()=>{value.value='';toggle()};toggle();
 let pending=false;
 const persist=async next=>{
  if(pending)return;const account=find(a.id);if(account!==a||a.provider)return error('此账号已变更，请重新打开。');
  pending=true;const previous=a.quota341;
  if(next)a.quota341=next;else delete a.quota341;
  try{await write()}catch(e){if(next?a.quota341===next:a.quota341===undefined){if(previous===undefined)delete a.quota341;else a.quota341=previous}pending=false;return error('手记未保存，请重试。')}
  closePop();manageAccount(a);renderList()
 };
 act('quota341Clear',()=>{if(confirm('只清除此账号的本地额度手记？'))return persist(null)});
 act('quota341Save',()=>{
  const k=kind.value,v=value.value.trim(),resetAt=reset.value?new Date(reset.value).getTime():null,at=Date.now();
  if(reset.validity?.badInput||k!=='limited'&&(!v||!value.checkValidity()))return error('请填写官网显示的有效数值。');
  const n=quota341Record({source:'manual',kind:k,value:k==='limited'?null:Number(v),period:$('#quota341Period').value,at,resetAt},at);
  if(!n)return error('请核对指标、数值与时间：百分比须为 0 至 100，次数及 Token 须为非负整数。');
  return persist(n);
 });
}
// Compact row reuses every existing action identifier and account scope boundary.
function v4AccountRow(c){
 const id=c.ids[0],a=find(id),name=nameOf(c),meta=[a.group,a.role,'已收 '+(db.stats[id]||0)+' 条'].filter(Boolean).join(' · ');
 const mainText=a.provider?'私聊':'本地记录';
 return `<div class="record v4-account-row" role="listitem"><span class="v4-account-select"><input type="checkbox" ${a.provider?'disabled hidden':''} aria-label="选择 ${esc(name)}" data-batch="${esc(id)}"></span>
 ${av(c)}<div class="v4-account-identity"><h3 class="cut" title="${esc(name)}">${esc(name)}</h3><small class="cut" title="${esc(meta)}">${esc(meta)}</small></div>
 <div class="v4-account-row-state" data-state="${esc(id)}">${stateBadge(id)}</div>
 <div class="v4-account-row-quota">${quota341Compact(a,typeof official411AutoEnabled==='function'&&official411AutoEnabled()&&!a.provider?'official-compact':'compact')}</div>
 <div class="v4-account-row-actions">${!a.provider?`<button data-login="${esc(id)}" class="pale">打开官网</button>`:''}<button class="plain" data-v4-main-chat="${esc(c.id)}" title="打开${mainText}">${mainText}</button><button class="border" data-go="${esc(c.id)}">管理</button><button class="warn v4-account-remove" title="删除账号" aria-label="删除账号 ${esc(name)}" data-delaccount="${esc(id)}">${icon('trash')}</button></div></div>`;
}
function workspace(to){
 const listing={people:['联系人','点击联系人直接私聊。编辑资料时可更改名称、头像边框颜色、分组和默认角色。','添加联系人',()=>editAccount()],
 groups:['群聊','选两位或更多 Muse 创建群聊。你是群主，同一联系人可以加入多个群。','新建群聊',()=>groupEditor()],
 files:['文件与知识库','选择左侧资料查看内容，或在聊天输入框旁点击附件和资料库按钮。','添加文字资料',()=>editMaterial()],
 accounts:['账号管理','登录只在 Muse 官网页面完成。每个位置沿用自己的网页配置。','添加账号',()=>editAccount()],
 inbox:['消息','先添加一个 Muse 账号。','添加账号',()=>editAccount()]};
 if(to==='settings')return settings();
 if((to==='accounts'||to==='inbox')&&!db.accounts.length){
  panel(to==='accounts'?'账号管理':'消息',`<div class="v4-empty-account"><span class="logo" aria-hidden="true"></span><h2>先添加一个 Muse 账号</h2><p>添加后直接打开 Muse 官网页登录并聊天，本地旧记录与群聊保留。</p><div class="flex">${btn('newItem','添加账号','plus','primary')}${to==='accounts'?btn('addProvider','添加外部 AI 成员',null,'plain'):''}</div></div>`);
  act('newItem',()=>editAccount());act('addProvider',()=>providerDialog());return;
 }
 if(to==='inbox'&&db.accounts.length)listing.inbox=['消息','从账号管理打开官网对话，旧版聊天记录在本地记录。','打开账号管理',()=>navigate('accounts')];
 const [title,info,label,fn]=listing[to];let cards='';
 if(to==='accounts'||to==='people'||to==='groups'){
  let rows=to==='groups'?db.chats.filter(c=>c.group):db.accounts.map(m=>direct(m.id));
  if(to==='accounts')cards='<div class="v4-account-list" role="list" aria-label="账号列表">'+rows.map(c=>v4AccountRow(c)).join('')+'</div>';
  else cards=rows.map(c=>`<div class="record flex">${av(c)}<div class="fill"><h3>${esc(nameOf(c))}</h3><small>${esc(c.group?stateOf(c):find(c.ids[0]).group+' · '+find(c.ids[0]).role)}</small></div><button class="border" data-go="${c.id}">${c.group?'打开群聊':'私聊'}</button>${c.group?'<button class="warn border" data-delgroup="'+c.id+'">'+icon('trash')+'删除群聊</button>':''}</div>`).join('');
 }
 panel(title,to==='accounts'?'<div class="v4-account-workspace">'+batchControls()+`<div class="flex v4-account-batch-actions">${btn('quota342Selected','刷新选中额度',null,'border')}${btn('quota342Stop','停止读取',null,'border')}${btn('addProvider','添加外部 AI 成员','plus','border')}</div>`+cards+`<div class="flex">${btn('newItem',label,'plus','primary')}</div></div>`:`<p class="hint">${info}</p>${cards}<div class="flex">${btn('newItem',label,'plus','primary')}${to==='files'?btn('docOpen','解析文档','book','border')+btn('openPacket','打开加密交接',null,'border')+btn('upload','添加本地附件','clip','border'):''}</div>`);
 if(to==='accounts'){bindBatchControls();act('quota342Selected',quota342RefreshSelected);act('quota342Stop',quota342StopSelected);quota342QueueDisplay();act('addProvider',()=>providerDialog())}
 $$('[data-delgroup]').forEach(b=>b.onclick=()=>deleteConversation(byId(b.dataset.delgroup)));
 $$('[data-delaccount]').forEach(b=>b.onclick=()=>deleteAccount(find(b.dataset.delaccount)));
 act('openPacket',importHandoff);act('docOpen',readDocument);act('newItem',fn);act('upload',async()=>{if(await pickLocal())navigate('files')});
 $$('[data-go]').forEach(b=>b.onclick=()=>{const c=byId(b.dataset.go);if(to==='accounts')manageAccount(find(c.ids[0]));else enter(c)});
 $$('[data-v4-main-chat]').forEach(b=>b.onclick=()=>{const c=byId(b.dataset.v4MainChat);if(c&&!c.group&&!c.privateSession)enter(c)});
 $$('[data-login]').forEach(b=>b.onclick=()=>official410Select(b.dataset.login));
}
function editAccount(prev){
 let i=db.accounts.length;while(db.accounts.some(a=>a.name===('Muse '+String(i+1).padStart(2,'0'))))i++;
 const a=prev?{...prev}:makeAccount(i);
 modal(prev?'编辑账号':'添加账号',`<div class="pills">${roles.map((_,n)=>`<button title="头像边框 · ${['紫色','绿色','橙色','蓝色','粉色','黄色'][n]||n+1}" data-color="${n}" class="${n===a.color?'pale':''}">${face({color:n})}</button>`).join('')}</div>
 <div class="split"><div><label>昵称</label><input id="nickname" value="${esc(a.name)}" maxlength="24"></div><div><label>分组</label><input id="category" value="${esc(a.group)}" maxlength="24"></div></div>
 <label>备注（不会发送给 Muse）</label><input id="noteText" maxlength="160" value="${esc(a.note)}">
 <label>默认角色预设</label><select id="preset">${opt('','自定义','')}${roles.map(([title],i)=>opt(i,title,-1)).join('')}</select>
 <label>角色</label><input id="role" maxlength="24" value="${esc(a.role)}">
 <label>职责</label><textarea id="brief" rows="3" maxlength="400">${esc(a.brief)}</textarea>
 <p class="hint">此处仅设置显示资料，原网页登录不变。不同群可以单独设置身份。</p>`,(prev?btn('removeContact','删除账号','trash','warn border'):'')+btn('keep','保存',null,'primary'));
 $$('[data-color]').forEach(b=>b.onclick=()=>{a.color=+b.dataset.color;$$('[data-color]').forEach(x=>x.classList.toggle('pale',x===b))});
 act('removeContact',()=>deleteAccount(prev));
 $('#preset').onchange=e=>{if(e.target.value!=='')[$('#role').value,$('#brief').value]=roles[+e.target.value]};
 act('keep',async()=>{
   a.name=$('#nickname').value.trim();a.group=$('#category').value.trim()||'默认分组';a.note=$('#noteText').value.trim();a.role=$('#role').value.trim()||'助手';a.brief=$('#brief').value.trim();
   if(!a.name||a.name.includes('@')||db.accounts.some(m=>m.id!==a.id&&m.name.toLowerCase()===a.name.toLowerCase()))return error('昵称不能为空、重复或包含 @。');
   if(prev)Object.assign(prev,a);else{db.accounts.push(a);ensureDirect(db)}
   await write();closePop();if(a.provider)enter(direct(a.id));else official410Select(a.id)
 })
}
function accountState(id){
 if([...jobs.values()].some(j=>j.plan[j.pos]===id&&!j.waiting&&!j.when))return '思考中';
 const all=[...slots.entries()].filter(([k,s])=>s.account===id);
 if(all.some(([k])=>linked.has(k)))return '已接入';
 return all.at(-1)?.[1].status||'尚未检查'
}
function manageAccount(a){
 if(a.provider)return providerPanel(a);
 if(typeof studioDrawerClose==='function')studioDrawerClose(false);else document.body.classList.remove('drawer');
 let all=[...slots.entries()].filter(([k,s])=>s.account===a.id&&opens.has(k));
 panel(a.name,`<div class="record"><div class="row">${face(a)}<b>${esc(a.name)}</b><span data-state="${a.id}">${stateBadge(a.id)}</span></div>
  <p>${esc(a.group)} · ${esc(a.role)}</p><p>${esc(a.note||'暂无备注')}</p></div>
  <div class="record"><h3>本地统计</h3><p>自动接收 ${db.stats[a.id]||0} 条回复 · 打开 ${all.length} 个网页 · 加入 ${db.chats.filter(c=>c.group&&c.ids.includes(a.id)).length} 个群</p>
  <small>这些数字是本机活动记录，不代表官方额度。</small></div>${quota341Summary(a)}
  <div class="flex">${btn('access','打开 Muse 官网','login','primary')}${btn('directCloseOfficial','关闭官网页','close','border')}${btn('change','编辑资料','edit','border')}${btn('sleep','休眠本地协作网页',null,'border')}${btn('goDm','本地记录','chat','border')}${btn('removeAccount','删除账号','trash','warn border')}</div>
  <p class="hint">${esc(slots.get(a.id)?.issue||'')} 休眠保留账号登录目录。网页未提交的内容可能丢失，请先保存。</p>`);
 act('quota341Edit',()=>quota341Form(a));
 act('quota342Read',()=>quota411ReadAccount(a));
 act('access',()=>official410Select(a.id));act('change',()=>editAccount(a));act('goDm',()=>enter(direct(a.id)));
 act('directCloseOfficial',async()=>{
  if(!confirm('关闭此账号的官网网页？登录状态保留；官网未提交的草稿可能丢失，请先保存。'))return;
  await call('directRelease',{id:a.id});notice('已关闭该账号的官网网页，登录配置保留。');
 });
 act('removeAccount',()=>deleteAccount(a));
 act('sleep',async()=>{
  if(batch||closingPages)return notice('请等待批量操作结束。');
  if(all.some(([k,t])=>jobs.has(t.chat)))return notice('有任务正在使用这个账号。');
  if(typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,null))return notice('该账号仍在结束上一轮发送，请稍后休眠。');
  if(!all.length)return notice('没有打开的网页。');
  if(!confirm('关闭此账号的网页并保留登录配置？请先保存网页草稿。'))return;
  for(const [k] of all){
    if(typeof dispatch31Holding==='function'&&dispatch31Holding(a.id,k))throw Error('该账号仍在结束上一轮发送，请稍后休眠。');
    await sleepSlot(k)
  }manageAccount(a);update()
 })
}
function wake(c){
 const ids=c.ids.filter(id=>{const key=slot(c,id);const s=slots.get(key);if(s)s.used=Date.now();return s?.status==='已休眠'});
 if(ids.length)openMember(c,ids[0]).catch(e=>error(e.message))
}
async function reclaim(){
 const ms=db.prefs.idle*60000;if(!ms)return;
 for(const [key,s] of slots){
   if(!safeToSleep(key,s)||batch||closingPages||!opens.has(key)||docked===key||jobs.has(s.chat)||current()?.id===s.chat||!linked.has(key)||Date.now()-s.used<ms)continue;
   try{await page(key,'check')}catch{continue}
   if(safeToSleep(key,s)&&docked!==key&&!jobs.has(s.chat)&&current()?.id!==s.chat&&linked.has(key))await sleepSlot(key)
 }
 update()
}
function startWatch(){
 if(quota343Enabled())quota343ScanLinked();
 if(mode)return;
 observeNetwork();
 setInterval(quota342Poll,12000);
 setInterval(async()=>{await reclaim();await trimPages()},60000);
 setInterval(async()=>{
   for(const key of [...linked]){
     const s=slots.get(key);if(!s||jobs.has(s.chat)||(typeof dispatch31Holding==='function'&&dispatch31Holding(null,key)))continue;
     try{await page(key,'check')}
     catch(e){if(/草稿/.test(e.message))continue;linked.delete(key);s.status=/登录|验证/.test(e.message)?'待登录或验证':'需重新接入';notice(find(s.account)?.name+' · '+s.status);renderBatch();update()}
   }
 },45000)
}
function otherList(to){if(to==='files')fileList();else settingsList()}
function guide(){
 modal('开始聊天',`<ol><li>启动后直接打开选定账号的 Muse 官网；左侧切换账号，官网自己的会话、新建按钮及输入框照常使用，不需接入。</li><li>「本地记录」保留旧版主聊天、独立对话及草稿。原来的手动接入和本地新建仅在这里使用；它们不会接管官网私聊。</li><li>进入「群聊」后，使用原有群聊输入框发送。发送群消息时会先检查本轮发言成员的群聊页。开启自动接入后会尝试为他们接入独立的新聊天。遇到登录、草稿或页面冲突时，按提示处理后再发送。</li><li>点击消息、账号或群聊页面的加号，选择「新建独立对话」「新建群聊」或「添加账号」。新建群聊先勾选至少两个 Muse，高级配置按需展开。用 @ 选人或在群设置里更换发言方式。未收到回复时先核对网页，再点原消息下方的「重试未回复成员」，勾选需要重试的人。</li><li>没有回复时先在消息下方点「找回已有回复」，或通过右上角「…」查看连接诊断。手动接力也在此处。</li><li>群聊输入框底部可选并行、交叉评审、指挥官。指挥官需要你核对分工再派发。消息列表底部可打开任务看板，项目与成果在「更多工作区」。Ctrl+K 快速搜索，Ctrl+Shift+N 打开新建菜单。</li><li>群顶部「…」中的「话题」可以切换讨论或维护群知识库；「详情」展开任务、资料和官网式额度，并保留查询入口。文件页可解析文档并保存选中文字。</li><li>点「… → 加密交接」分享当前话题节选，保管好口令。只在浏览器中打开可信来源的文件，其他文件请从「文件 → 打开加密交接」只读导入。</li><li>外部成员由你在账号页主动配置。请核对外发服务域名、资料和费用。</li></ol>`)
}
