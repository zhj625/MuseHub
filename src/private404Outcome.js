// One bounded anonymous latest outcome, separate from chat/account/database state.
// The opaque intent generation is process-local; it is never written to chat data.
let private404Latest=null,private404Beginning=false,private404BeginningRequest=null,private404OutcomeUnavailable=false;
function private404OutcomeEnabled(){return typeof mode==='string'&&(mode===''||mode==='--direct404')}
const private404Reasons={
 requested:'正在准备独立侧聊',waiting:'等待后台操作自然完成',busy:'后台操作仍在进行',cancelled:'已取消',timeout:'等待超时',unavailable:'未能确认本地或网页状态',
 changed:'网页或会话状态发生变化',blocked:'安全检查未通过',invalid:'会话状态异常',auth:'官网要求登录或验证','open-failed':'无法打开独立网页',
 'route-failed':'官网侧聊地址未确认','blank-unverified':'未确认官网空白独立侧聊',verified:'已确认官网空白侧聊',saving:'正在保存本地会话',
 'history-present':'官网页面出现已有消息记录','draft-or-attachment':'官网页面含草稿或附件','modal-visible':'官网存在弹窗','page-busy':'官网页面尚有加载或生成操作','editor-missing':'未找到唯一的官网输入框','editor-ambiguous':'官网输入框不唯一','editor-unrecognized':'官网输入框身份未确认','document-loading':'官网页面尚未完成加载','view-changed':'官网页面或会话发生变化','lease-busy':'官网页面正在由其他操作使用','login-visible':'官网要求登录','verification-visible':'官网要求验证',
 'save-failed':'本地会话保存失败',saved:'本地会话已保存',committing:'正在确认接入','commit-failed':'接入未确认',
 committed:'已保存并接入',cleanup:'本次操作已结束',uncertain:'结果未确认','receipt-write-failed':'本地结果记录写入失败',interrupted:'上次操作尚未确认'
};
const private404Phases=new Set(['none','intent','wait','open','direct-nav-attempt','verified-blank','save','commit','cleanup']);
const private404Outcomes=new Set(['none','pending','before-action','open-possible','created-local','bound']);
function private404ValidateOutcome(x){
 return !!(x&&x.schema===1&&private404Phases.has(x.phase)&&private404Outcomes.has(x.outcome)&&
   (x.reason==='none'||Object.prototype.hasOwnProperty.call(private404Reasons,x.reason))&&typeof x.terminal==='boolean'&&
   typeof x.dismissed==='boolean'&&Number.isSafeInteger(x.at)&&x.at>=0);
}
async function private404OutcomeRefresh(){
 if(!private404OutcomeEnabled())return;
 try{const r=await call('private404OutcomeLatest');if(!private404ValidateOutcome(r))throw Error('unavailable');private404Latest=r;private404OutcomeUnavailable=r.outcome==='none'&&['invalid','unavailable'].includes(r.reason)}
 catch{private404OutcomeUnavailable=true}
 if(typeof privateSessionRefreshUI==='function')privateSessionRefreshUI()
}
async function private404OutcomeStart(){
 if(!private404OutcomeEnabled())return '';
 let r;try{r=await call('private404OutcomeBegin')}catch{}
 if(r?.status!=='ready'||typeof r.intent!=='string'||!(/^[a-f0-9]{32}$/).test(r.intent)){private404OutcomeUnavailable=true;return null}
 private404Latest=null;private404OutcomeUnavailable=false;return r.intent
}
async function private404OutcomeStep(intent,phase,status,reason){
 if(!intent)return !private404OutcomeEnabled();
 try{const r=await call('private404OutcomeStep',{intent,phase,status,reason});if(r?.status==='ok'||r?.status==='ready')return true}catch{}
 private404OutcomeUnavailable=true;return false
}
async function private404OutcomeDismiss(){
 if(!private404OutcomeEnabled())return;
 try{await call('private404OutcomeDismiss')}catch{}
 await private404OutcomeRefresh()
}
function private404OutcomeMessage(){
 if(!private404OutcomeEnabled())return '';
 if(private404OutcomeUnavailable)return '最近一次新建：本地结果记录暂不可用，请先核对现有会话；不会自动重试。';
 const r=private404Latest;if(!r||r.dismissed||r.outcome==='none')return '';
 const reason=private404Reasons[r.reason]||'结果待核对';
 if(r.outcome==='bound')return '最近一次新建：已打开并保存独立侧聊。首次实际发送文字后确认官网会话编号；此次没有发送消息。';
 if(r.outcome==='created-local')return '最近一次新建：'+reason+'。本地独立会话已经保存，请从现有记录核对，不要直接再次新建。';
 if(r.outcome==='open-possible')return '最近一次新建：'+reason+'；官网独立页面可能已打开，结果尚未确认。没有发送消息，也不会自动重试。';
 if(r.outcome==='before-action')return '最近一次新建：'+reason+'；未执行官网独立页面打开操作，主聊天不变。';
 return '最近一次新建：'+reason+'；尚未完成，不会自动重复打开。';
}
