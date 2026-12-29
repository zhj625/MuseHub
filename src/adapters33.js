// 3.3 transport contracts. These describe the existing routes, not a service health probe.
const adapter33Contracts=Object.freeze({
 'browser-muse':Object.freeze({kind:'browser-muse',label:'Muse 网页',send:'automatic',receipt:'turn-marker',readBack:'verified-marker',attachments:'existing-web-upload',scheduled:true,preview:'marked-local-preview',model:'unknown',identity:'not-independently-verified'}),
 'openai-compatible':Object.freeze({kind:'openai-compatible',label:'OpenAI 兼容文字接口',send:'automatic',receipt:'response-body',readBack:'none',attachments:'none',scheduled:false,preview:'none',model:'configured-unverified',identity:'not-applicable'}),
 'manual':Object.freeze({kind:'manual',label:'手动接力',send:'manual',receipt:'human-evidence',readBack:'none',attachments:'none',scheduled:false,preview:'none',model:'unknown',identity:'not-independently-verified'}),
 'unsupported':Object.freeze({kind:'unsupported',label:'不可用',send:'none',receipt:'none',readBack:'none',attachments:'none',scheduled:false,preview:'none',model:'unknown',identity:'unknown'})
});
const adapter33Grants=new WeakMap();
function adapter33Capabilities(kind){return adapter33Contracts[kind]||adapter33Contracts.unsupported}
function adapter33Describe(accountId,slotKey=accountId,manual=false){
 const account=find(accountId);
 if(!account)return {...adapter33Capabilities('unsupported'),status:'账号不存在',configured:false,connected:false};
 if(manual)return {...adapter33Capabilities('manual'),status:'用户自行发送并录入回复；不能视为机器回执',configured:false,connected:false};
 if(account.provider){
  const meta=configured.get(accountId);
  return {...adapter33Capabilities('openai-compatible'),configured:!!meta,connected:false,configuredModel:meta?.model||null,
   status:meta?'本机已配置，实际模型/剩余额度/接口可用性未验证':'尚未配置；不能自动发送'};
 }
 const bound=!!(linked.has(slotKey)&&!apiSlots.has(slotKey));
 return {...adapter33Capabilities('browser-muse'),configured:false,connected:bound,status:bound?'已识别聊天输入框；真实身份与模型未验证':'聊天输入框尚未接入'};
}
function adapter33NoSend(message){return Error('[DISPATCH_NOT_SENT] '+message)}
function adapter33FindGrant(run,key){
 const g=adapter33Grants.get(run)?.get(key);
 if(!g||!g.valid())throw adapter33NoSend('缺少有效账号/网页许可，尚未发送。');
 return g;
}
function adapter33Route(run,key,grant){
 if(run.manual)throw adapter33NoSend('手动接力不会自动发送。');
 if(grant.run!==run||grant.key!==key)throw adapter33NoSend('传输许可不匹配。');
 const account=find(grant.account);
 if(!account)throw adapter33NoSend('本次账号已不存在。');
 if(account.provider){
  if(apiSlots.get(key)!==grant.account||!configured.has(grant.account))throw adapter33NoSend('外部接口配置或账号关联已变化。');
  return 'openai-compatible';
 }
 const state=typeof slots!=='undefined'?slots.get(key):null;
 if(apiSlots.has(key)||(state&&state.account!==grant.account))throw adapter33NoSend('网页与获准账号不匹配。');
 return 'browser-muse';
}
// Register only inside the existing dispatch31 grant (never from a menu or a read-only probe).
async function adapter33WithGrant(c,run,account,key,valid,action){
 if(!valid())throw adapter33NoSend('会话已停止、暂停或未接入。');
 let held=adapter33Grants.get(run);
 if(!held){held=new Map();adapter33Grants.set(run,held)}
 if(held.has(key))throw adapter33NoSend('本轮网页已有传输许可。');
 const grant={run,account,key,valid,used:false,kind:null};held.set(key,grant);
 try{return await action(valid)}finally{held.delete(key);if(!held.size)adapter33Grants.delete(run)}
}
async function adapter33Transmit(run,key,prompt,code,phase){
 const grant=adapter33FindGrant(run,key),kind=adapter33Route(run,key,grant);
 if(grant.used)throw Error('本次传输许可已使用，原发送结果需核对，不会自动重发。');
 grant.used=true;grant.kind=kind;
 const guard=()=>{
  const active=adapter33FindGrant(run,key);
  if(active!==grant||adapter33Route(run,key,active)!==kind)throw adapter33NoSend('传输目标已变化，尚未发送。');
 };
 // No catch/fallback here. Provider cancellation and uncertain delivery stay on the original error path.
 if(kind==='openai-compatible')return transmitProvider33Core(run,key,prompt,code,phase,guard);
 return transmitBrowser33Core(run,key,prompt,code,phase,guard);
}
// Read-back is a separate, exact, read-only browser operation. No provider probing and no send fallback.
async function adapter33ReadBack(c,p,account,q){
 if(!c||!p||!q||byId(c.id)!==c||!c.msgs.includes(p)||p.receipts?.[account]!==q||!canRead(c,p,account))throw Error('原会话或回执已变化，未读取。');
 if(!/^[A-F0-9]{12}$/.test(account)||!/^[A-F0-9]{12}$/.test(q.code))throw Error('原账号或回合标记无效。');
 const key=q.slot,state=typeof slots!=='undefined'?slots.get(key):null;
 if(!find(account)||find(account).provider||apiSlots.has(key)||slot(c,account)!==key||(state&&state.account!==account))throw Error('原网页与账号不匹配，未读取。');
 return call('checkReply',{id:key,profile:account,code:q.code});
}
function adapter33Summary(accountId,slotKey=accountId,manual=false){
 const d=adapter33Describe(accountId,slotKey,manual);
 const read=d.readBack==='verified-marker'?'可找回原网页中本轮完整标记的回复':d.readBack==='none'?'不支持自动找回旧回复':'未知';
 return d.label+' · '+d.status+'。'+read+'。';
}
