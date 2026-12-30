// One explicit creation uses a provisional slot; never replaces the main account slot.
let privateSessionPending=null,private402Queued=null;
function privateSessionBusy(){return privateSessionPending!==null}
function private402Requested(){return privateSessionBusy()||private402Queued!==null||(typeof private404Beginning!=='undefined'&&private404Beginning)}
// The verified blank side-chat binding exists only in the current native controller.
// A server conversation identifier is allocated by the first actual user text, never a test send.
function private403PendingAllocation(c){return !!(c&&isPrivateSession(c)&&linked.has(c.id)&&slots.get(c.id)?.privateSideNew===true)}
function private402BusyReason(id){
 if(typeof batch!=='undefined'&&batch||typeof closingPages!=='undefined'&&closingPages||typeof freeing!=='undefined'&&freeing)return '等待当前批量或网页操作完成';
 if([...jobs.keys()].some(k=>byId(k)?.ids.includes(id))||typeof dispatch31Holding==='function'&&dispatch31Holding(id,null))return '等待该账号任务自然完成';
 if((typeof preparing!=='undefined'&&[...preparing].some(k=>byId(k)?.ids.includes(id)))||(typeof checking!=='undefined'&&[...checking].some(k=>byId(k)?.ids.includes(id)))||[...slots.values()].some(x=>x.account===id&&(x.loading||x.binding)))return '等待网页接入或检查完成';
 if(typeof quota342QueueRunning!=='undefined'&&quota342QueueRunning||typeof quota342Pending!=='undefined'&&quota342Pending||typeof quota343Running!=='undefined'&&quota343Running)return '等待后台额度查询完成';
 return '';
}
function private402QueueValid(q){
 return private402Queued===q&&!q.cancelled&&Date.now()<q.deadline&&screen==='inbox'&&current()===q.origin&&byId(q.originChatId)===q.origin&&find(q.accountId)===q.account&&!q.account.provider;
}
function private402Clear(q){
 if(private402Queued!==q)return;
 private402Queued=null;q.cancelled=true;privateSessionRefresh()
}
function private402ObserveDock(id){
 const q=private402Queued;if(!q)return;
 // Closing the originally observed pane through normal work completion is OK.
 // Any later open, including reopening the same slot, invalidates this intent.
 if(!id){q.expectedDock='';return}
 private402Clear(q)
}
function private402QueueMessage(q,reason){
 if(q.reason!==reason){q.reason=reason;privateSessionRefresh()}
}
async function private402Readiness(q){
 let timer;
 try{return await Promise.race([call('privateSessionReadiness',{profile:q.accountId,expectedDock:q.expectedDock}),
   new Promise(resolve=>{timer=setTimeout(()=>resolve({status:'timeout'}),Math.min(3000,Math.max(1,q.deadline-Date.now())))})])}
 catch{return {status:'unavailable'}}finally{clearTimeout(timer)}
}
async function private402Wait(q){
 while(private402QueueValid(q)){
  const reason=private402BusyReason(q.accountId)||((typeof $==='function'&&$('#popup')?.open)?'等待当前操作窗口关闭':'');
  if(reason){private402QueueMessage(q,reason);await sleep(250);continue}
  const observed=docked||'';
  if(observed!==q.expectedDock){
   if(!observed)q.expectedDock='';
   else return {status:'changed'};
  }
  const expected=q.expectedDock;
  const r=await private402Readiness(q);
  if(!private402QueueValid(q))break;
  if(expected!==q.expectedDock||(docked||'')!==q.expectedDock){await sleep(250);continue}
  if(r?.status==='busy'||private402BusyReason(q.accountId)||(typeof $==='function'&&$('#popup')?.open)){
   private402QueueMessage(q,private402BusyReason(q.accountId)||'等待后台操作自然完成');await sleep(250);continue
  }
  if(r?.status==='ready'&&typeof r.dockVersion==='string'&&/^\d{1,20}$/.test(r.dockVersion))return {status:'ready',expectedDock:expected,dockVersion:r.dockVersion};
  return {status:r?.status==='changed'?'changed':'unavailable'};
 }
 return {status:Date.now()>=q.deadline?'timeout':'cancelled'};
}
function privateSessionRefresh(){
 if(typeof update==='function')update();
 else if(typeof privateSessionRefreshUI==='function')privateSessionRefreshUI()
}
function privateSessionOwnerBusy(id){
 return !!((typeof batch!=='undefined'&&batch)||(typeof closingPages!=='undefined'&&closingPages)||(typeof freeing!=='undefined'&&freeing)||
   [...jobs.keys()].some(k=>byId(k)?.ids.includes(id))||
   (typeof preparing!=='undefined'&&[...preparing].some(k=>byId(k)?.ids.includes(id)))||
   (typeof checking!=='undefined'&&[...checking].some(k=>byId(k)?.ids.includes(id)))||
   (typeof dispatch31Holding==='function'&&dispatch31Holding(id,null))||
   [...slots.values()].some(x=>x.account===id&&(x.loading||x.binding))||
   (typeof quota342QueueRunning!=='undefined'&&quota342QueueRunning)||
   (typeof quota342Pending!=='undefined'&&quota342Pending)||
   (typeof quota343Running!=='undefined'&&quota343Running))
}
function privateSessionOriginValid(p){
 return privateSessionPending===p&&!p.cancelled&&screen==='inbox'&&current()===p.origin&&
   byId(p.originChatId)===p.origin&&find(p.accountId)===p.account&&!p.account.provider
}
async function privateSessionRelease(p){
 if(p.cancelPromise)return p.cancelPromise;
 const args={id:p.id,profile:p.accountId};
 if(p.lease)args.lease=p.lease;
 p.cancelPromise=call('privateSessionCancel',args).catch(()=>null);
 return p.cancelPromise
}
function cancelPrivateSessionCreate(){
 if(private402Queued){private402Clear(private402Queued);return Promise.resolve(true)}
 const p=privateSessionPending;if(!p)return Promise.resolve(false);
 p.cancelled=true;p.phase='cancelling';privateSessionRefresh();return privateSessionRelease(p)
}
// Distinguish the actual point of failure without suggesting a second create
// or promising that the provisional webpage survives native cleanup.
function private401FailureNotice(p,c){
 if(p.persisted){
  const label=typeof c?.title==='string'&&c.title?'「'+c.title+'」':'这条独立会话';
  if(p.commitConfirmed)return label+'已保存并接入，但未自动切换。请从消息列表打开它。主聊天不变。';
  return label+'已保存在消息列表，接入结果未确认。请打开这条现有记录手动核对并接入，不要再次新建。临时网页可能已关闭；主聊天不变。';
 }
 if(p.createEvidence==='before-create')return p.cancelled?'已取消，未执行官网新建对话；主聊天不变。':p.beforeMessage||'未执行官网新建对话；主聊天不变。';
 if(p.createEvidence==='verified-create'&&p.privateSideNew===true)return '官网独立侧聊的空白页面已核验，但本地记录未保存；尚未分配会话编号，也没有发送消息。临时网页可能已关闭，不会自动重试，主聊天不变。';
 if(p.createEvidence==='verified-create')return '官网新对话已完成核验，但本地记录未保存。请在该账号官网核对这条对话，不要直接再次新建；临时网页可能已关闭。主聊天不变。';
 if(p.directLoad||p.intent)return '官网独立侧聊页面可能已打开，结果尚未确认。没有发送消息，不会自动重试；主聊天不变。';
 return '官网新对话操作可能已发生，结果尚未确认。请在该账号官网核对是否已新建，不要直接再次新建；临时网页可能已关闭。没有自动重试，主聊天不变。';
}
async function startPrivateSession(accountId){
 if(private402Requested())return false;
 const origin=current(),account=find(accountId);
 if(screen!=='inbox'||!origin||origin.group||origin.ids.length!==1||origin.ids[0]!==accountId||!account||account.provider)
  return notice('请在目标 Muse 私聊中创建独立会话。');
 let intent='';
 const finishBefore=async(reason)=>{if(intent){await private404OutcomeStep(intent,'wait','before-action',reason);await private404OutcomeRefresh()}};
 if(typeof private404OutcomeEnabled==='function'&&private404OutcomeEnabled()){
  private404Beginning=true;const beginRequest={originChatId:origin.id,cancelled:false};private404BeginningRequest=beginRequest;privateSessionRefresh();
  try{
   intent=await private404OutcomeStart();
   if(!intent)return notice('未能保存本次新建结果记录，未打开官网页面。');
   if(beginRequest.cancelled||screen!=='inbox'||current()!==origin||find(accountId)!==account){await finishBefore('changed');return false}
   if(!await private404OutcomeStep(intent,'wait','pending','waiting')){await finishBefore('receipt-write-failed');return notice('未能保存新建结果记录，未打开官网页面。')}
   if(beginRequest.cancelled||screen!=='inbox'||current()!==origin||find(accountId)!==account){await finishBefore('changed');return false}
  }finally{private404Beginning=false;if(private404BeginningRequest===beginRequest)private404BeginningRequest=null;privateSessionRefresh()}
 }
 const q={accountId,origin,originChatId:origin.id,account,phase:'waiting',reason:'正在准备独立对话',expectedDock:docked||'',deadline:Date.now()+120000,cancelled:false,intent};
 private402Queued=q;privateSessionRefresh();
 let ready;
 try{ready=await private402Wait(q)}catch{ready={status:'unavailable'}}
 if(!private402QueueValid(q)||ready?.status!=='ready'){
  const own=private402Queued===q;private402Clear(q);
  if(own&&ready?.status==='timeout')notice('等待后台操作超时，未执行官网新建对话。原会话不变。');
  else if(own&&ready?.status==='changed')notice('网页状态已变化，已停止这次新建；原会话不变。');
  else if(own&&ready?.status==='unavailable')notice('未能确认网页状态，未执行官网新建对话；原会话不变。');
  await finishBefore(['timeout','changed','unavailable','cancelled'].includes(ready?.status)?ready.status:'cancelled');
  return false
 }
 if(privateSessionOwnerBusy(accountId)||privateSessionBusy()||(docked||'')!==ready.expectedDock||(typeof $==='function'&&$('#popup')?.open)){private402Clear(q);await finishBefore('changed');return false}
 let c;try{c=newPrivateSession(accountId)}catch(e){private402Clear(q);await finishBefore('invalid');return notice(e.message)}
 private402Queued=null;
 const p={id:c.id,accountId,originChatId:origin.id,origin,account,phase:'preparing',cancelled:false,lease:null,persisted:false,createEvidence:'possible-create',beforeMessage:'',commitConfirmed:false,intent,failureReason:'uncertain'};
 privateSessionPending=p;
 const state={chat:c.id,account:accountId,status:'正在新建独立会话',used:Date.now(),loading:true,pendingAuto:false};
 slots.set(c.id,state);privateSessionRefresh();
 let success=false,oldVersion=db.v;
 try{
  const result=await call('privateSessionPrepare',{id:c.id,profile:accountId,name:nameOf(c),expectedDock:ready.expectedDock,dockVersion:ready.dockVersion,...(intent?{intent}:{})});
  p.directLoad=result?.directLoad===true;p.directAttempted=result?.directAttempted===true;
  if(result?.phase==='before-create'){p.createEvidence='before-create';p.beforeMessage=typeof result.message==='string'?result.message:''}
  if(result?.status!=='ready'||typeof result.lease!=='string'||!result.lease.length||result.lease.length>256||typeof result.hasServerIdentity!=='boolean')
   throw Error(typeof result?.message==='string'?result.message:'未确认官网新对话，请手动核对。');
  p.lease=result.lease;p.hasServerIdentity=result.hasServerIdentity;
  if(result.privateSideNew===true&&result.hasServerIdentity!==false)throw Error('官网侧聊的分配状态不一致，停止接入。');
  if(intent&&(result.directLoad!==true||result.privateSideNew!==true||result.hasServerIdentity!==false))throw Error('官网独立侧聊直接页面回执未确认，停止接入。');
  p.privateSideNew=result.privateSideNew===true;p.createEvidence='verified-create';
  if(result.dockEmpty!==true||typeof result.dockVersion!=='string'||!/^\d{1,20}$/.test(result.dockVersion)||BigInt(result.dockVersion)!==BigInt(ready.dockVersion)+(ready.expectedDock?1n:0n)||docked!=='')throw Error('网页收起回执未确认，停止后续接入。');
  if(!privateSessionOriginValid(p))throw Error('已取消新会话创建，主聊天保持不变。');
  if(byId(c.id)||privateSessions(db,accountId).some(x=>x.title===c.title))
   throw Error('会话状态发生变化，请重新操作。');
  // New thread has no messages/draft/attachment or old context.
  if(intent&&!await private404OutcomeStep(intent,'save','open-possible','saving')){p.failureReason='receipt-write-failed';throw Error('未能记录保存阶段，停止接入。')}
  if(!privateSessionOriginValid(p)){p.failureReason='cancelled';throw Error('已取消，未保存新会话。')}
  p.failureReason='save-failed';
  p.phase='saving';c.when=Date.now();db.chats.push(c);db.v=4;privateSessionRefresh();
  try{await write();p.persisted=true}catch(e){
   const i=db.chats.indexOf(c);if(i>=0)db.chats.splice(i,1);
   if(db.v===4&&!db.chats.some(isPrivateSession)&&!db.removed.some(r=>r.privateSessions?.length))db.v=oldVersion;
   throw Error('新会话保存失败，已保留主聊天。')
  }
  if(intent&&!await private404OutcomeStep(intent,'save','created-local','saved')){p.failureReason='receipt-write-failed';throw Error('本地记录已保存，结果记录写入失败，停止自动接入。')}
  p.failureReason='cancelled';
  if(!privateSessionOriginValid(p))throw Error('新会话已保存，自动接入已取消；可在消息列表重新手动接入。');
  if(intent&&!await private404OutcomeStep(intent,'commit','created-local','committing')){p.failureReason='receipt-write-failed';throw Error('未能记录接入阶段，停止自动接入。')}
  if(!privateSessionOriginValid(p)){p.failureReason='cancelled';throw Error('新会话已保存，自动接入已取消。')}
  p.failureReason='commit-failed';p.phase='committing';privateSessionRefresh();
  const committed=await call('privateSessionCommit',{id:c.id,profile:accountId,lease:p.lease,...(intent?{intent}:{})});
  if(committed?.status!=='bound'||!linked.has(c.id))throw Error(typeof committed?.message==='string'?committed.message:'新会话已保存，接入未确认；请手动核对，不会重试。');
  p.commitConfirmed=true;
  if(!privateSessionOriginValid(p))throw Error('新会话已保存，已取消自动切换。');
  success=true;state.loading=false;if(p.privateSideNew)state.privateSideNew=true;state.status=p.privateSideNew?'独立侧聊已打开 · 首次发送后确认编号':'已接入';opens.add(c.id);
 }catch(e){
  if(!p.cancelled)notice(private401FailureNotice(p,c));
 }finally{
  if(!success){
   await privateSessionRelease(p);
   if(p.persisted){state.loading=false;if(linked.has(c.id)&&p.privateSideNew===true)state.privateSideNew=true;else if(state.privateSideNew===true)delete state.privateSideNew;state.status=state.privateSideNew?'独立侧聊已打开 · 首次发送后确认编号':linked.has(c.id)?'已接入':'需重新接入';state.pendingAuto=false;if(linked.has(c.id))opens.add(c.id)}
   else if(slots.get(c.id)===state)slots.delete(c.id);
  }
  if(intent){const outcome=p.commitConfirmed?'bound':p.persisted?'created-local':p.createEvidence==='before-create'?'before-action':'open-possible';await private404OutcomeStep(intent,'cleanup',outcome,p.commitConfirmed?'committed':p.cancelled?'cancelled':p.failureReason);await private404OutcomeRefresh()}
  if(privateSessionPending===p)privateSessionPending=null;
  privateSessionRefresh();
  if(p.cancelled)notice(private401FailureNotice(p,c));
 }
 if(success){
  // No navigation after another user selection, even if a late result arrived.
  if(screen==='inbox'&&current()===origin)enter(c);
  notice(p.privateSideNew?'已打开独立侧聊，主聊天不变。首次实际发送文字后确认官网会话编号。':'新的独立对话已接入，主聊天保持不变。'+(p.hasServerIdentity?'':'官网尚未分配会话编号，待正常发言后分配。'));return c
 }
 return false
}
