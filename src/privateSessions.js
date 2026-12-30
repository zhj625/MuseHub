// One explicit creation uses a provisional slot; never replaces the main account slot.
let privateSessionPending=null;
function privateSessionBusy(){return privateSessionPending!==null}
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
 if(p.createEvidence==='verified-create')return '官网新对话已完成核验，但本地记录未保存。请在该账号官网核对这条对话，不要直接再次新建；临时网页可能已关闭。主聊天不变。';
 return '官网新对话操作可能已发生，结果尚未确认。请在该账号官网核对是否已新建，不要直接再次新建；临时网页可能已关闭。没有自动重试，主聊天不变。';
}
async function startPrivateSession(accountId){
 if(privateSessionBusy())return notice('已有新会话正在创建，请稍候或取消。');
 const origin=current(),account=find(accountId);
 if(screen!=='inbox'||!origin||origin.group||origin.ids.length!==1||origin.ids[0]!==accountId||!account||account.provider)
  return notice('请在目标 Muse 私聊中创建独立会话。');
 if(privateSessionOwnerBusy(accountId)||(typeof docked!=='undefined'&&docked))return notice('请先结束该账号的任务、网页接入或额度读取，并收起官网网页。原会话未改动。');
 let c;try{c=newPrivateSession(accountId)}catch(e){return notice(e.message)}
 const p={id:c.id,accountId,originChatId:origin.id,origin,account,phase:'preparing',cancelled:false,lease:null,persisted:false,createEvidence:'possible-create',beforeMessage:'',commitConfirmed:false};
 privateSessionPending=p;
 const state={chat:c.id,account:accountId,status:'正在新建独立会话',used:Date.now(),loading:true,pendingAuto:false};
 slots.set(c.id,state);privateSessionRefresh();
 let success=false,oldVersion=db.v;
 try{
  const result=await call('privateSessionPrepare',{id:c.id,profile:accountId,name:nameOf(c)});
  if(result?.phase==='before-create'){p.createEvidence='before-create';p.beforeMessage=typeof result.message==='string'?result.message:''}
  if(result?.status!=='ready'||typeof result.lease!=='string'||!result.lease.length||result.lease.length>256||typeof result.hasServerIdentity!=='boolean')
   throw Error(typeof result?.message==='string'?result.message:'未确认官网新对话，请手动核对。');
  p.createEvidence='verified-create';p.lease=result.lease;p.hasServerIdentity=result.hasServerIdentity;
  if(!privateSessionOriginValid(p))throw Error('已取消新会话创建，主聊天保持不变。');
  if(byId(c.id)||privateSessions(db,accountId).some(x=>x.title===c.title))
   throw Error('会话状态发生变化，请重新操作。');
  // New thread has no messages/draft/attachment or old context.
  p.phase='saving';c.when=Date.now();db.chats.push(c);db.v=4;privateSessionRefresh();
  try{await write();p.persisted=true}catch(e){
   const i=db.chats.indexOf(c);if(i>=0)db.chats.splice(i,1);
   if(db.v===4&&!db.chats.some(isPrivateSession)&&!db.removed.some(r=>r.privateSessions?.length))db.v=oldVersion;
   throw Error('新会话保存失败，已保留主聊天。')
  }
  if(!privateSessionOriginValid(p))throw Error('新会话已保存，自动接入已取消；可在消息列表重新手动接入。');
  p.phase='committing';privateSessionRefresh();
  const committed=await call('privateSessionCommit',{id:c.id,profile:accountId,lease:p.lease});
  if(committed?.status!=='bound'||!linked.has(c.id))throw Error(typeof committed?.message==='string'?committed.message:'新会话已保存，接入未确认；请手动核对，不会重试。');
  p.commitConfirmed=true;
  if(!privateSessionOriginValid(p))throw Error('新会话已保存，已取消自动切换。');
  success=true;state.loading=false;state.status='已接入';opens.add(c.id);
 }catch(e){
  if(!p.cancelled)notice(private401FailureNotice(p,c));
 }finally{
  if(!success){
   await privateSessionRelease(p);
   if(p.persisted){state.loading=false;state.status=linked.has(c.id)?'已接入':'需重新接入';state.pendingAuto=false;if(linked.has(c.id))opens.add(c.id)}
   else if(slots.get(c.id)===state)slots.delete(c.id);
  }
  if(privateSessionPending===p)privateSessionPending=null;
  privateSessionRefresh();
  if(p.cancelled)notice(private401FailureNotice(p,c));
 }
 if(success){
  // No navigation after another user selection, even if a late result arrived.
  if(screen==='inbox'&&current()===origin)enter(c);
  notice('新的独立对话已接入，主聊天保持不变。'+(p.hasServerIdentity?'':'官网尚未分配会话编号，待正常发言后分配。'));return c
 }
 return false
}
