// This function executes only in the chosen Muse page. It cannot call the desktop host.
function musePage(action, arg) {
  if (!['https://muse.ai','https://www.muse.ai','https://app.muse.ai'].includes(location.origin))
    return {error:'请回到 Muse 聊天页。'};
  const visible = (el,nearby=false) => {
    const box=el.getBoundingClientRect(), cs=getComputedStyle(el);
    return box.width>20 && box.height>10 && cs.visibility!=='hidden' && cs.display!=='none' &&
      box.top<innerHeight+(nearby===true?150:0) && box.bottom>0 && box.left<innerWidth && box.right>0;
  };
  const label = el => ['aria-label','title','placeholder','data-placeholder','data-testid','name']
    .map(k=>el.getAttribute(k)||'').join(' ').trim();
  const danger = /登录|注册|邮箱|手机|密码|验证码|搜索|search|password|email|phone|sign.?in|log.?in|one.time.code|verification|feedback|反馈/i;
  const editable = el => el && el.isConnected && visible(el) && !el.disabled && !el.readOnly &&
    !el.closest('[aria-disabled=true],nav,aside,[role=search]') &&
    (el.isContentEditable || el.tagName==='TEXTAREA') && !danger.test(label(el));
  const key='__roundtableSelectedInput';
  const bound=window[key];
  // Quota preflight runs before any history, empty/draft, read, or send path.
  // It proves this exact already-bound editor is still live, without reading input values or messages.
  if(action==='quotaProof'){
    if(document.readyState==='loading'||innerWidth<=0||innerHeight<=0)return {ok:false,reason:'proof-not-ready'};
    if([...document.querySelectorAll('input[type=password],input[type=email],input[type=tel],input[autocomplete~="username"],input[aria-label="Mobile number or email" i],input[placeholder="Mobile number or email" i],input[autocomplete=one-time-code],iframe[src*="challenge"],iframe[src*="captcha"]')].some(x=>visible(x)))return {ok:false,reason:'login-visible'};
    if(!bound||!arg?.token||bound.token!==arg.token)return {ok:false,reason:'marker-missing'};
    if(bound.href!==location.href)return {ok:false,reason:'source-changed'};
    if(!bound.target||!bound.target.isConnected)return {ok:false,reason:'editor-not-ready'};
    const modalShown=[...document.querySelectorAll('[role=dialog],dialog[open],[aria-modal=true]')].some(x=>visible(x));
    if(modalShown&&!arg.boundQuota)return {ok:false,reason:'proof-not-ready'};
    // Only the same-view lease may inspect a known modal passively. The bound marker,
    // token/href and connected exact editor are still mandatory; no editor value is read.
    const structural=!!arg.boundQuota&&modalShown&&!bound.target.disabled&&!bound.target.readOnly&&!bound.target.closest('[aria-disabled=true],nav,aside,[role=search]')&&(bound.target.isContentEditable||bound.target.tagName==='TEXTAREA')&&!danger.test(label(bound.target));
    if(!editable(bound.target)&&!structural)return {ok:false,reason:'proof-not-ready'};
    return {ok:true,reason:'verified'};
  }


  // 4.0.3 provider side-chat path. Kept separate from main/manual and legacy
  // private3415. Only an explicit native new-session transaction can click the
  // normal exact documented controls; no URL is synthesized or navigated here.
  const side403Route=()=>location.search||location.hash?'other':/^\/thread\/new\/?$/.test(location.pathname)?'side-new':/^\/thread\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(location.pathname)?'side-id':/^\/(?:chat\/?)?$/.test(location.pathname)?'root':'other';
  const side403Marker='__musehubPrivate403SideLease';
  const side403Events=['pointerdown','keydown','beforeinput','input','compositionstart','wheel','touchstart'];
  const side403Cap=128;
  const side403Nodes=s=>{const list=document.querySelectorAll(s);return list.length>side403Cap?null:[...list];};
  const side403Excluded='article,[data-message-id],[data-message-author-role],[role=log],form,dialog,[aria-modal=true],li,[role=list],[role=listitem],[role=treeitem],[role=row],[data-conversation-id],[data-chat-id],[data-testid*=conversation-row],[data-testid*=conversation-item],[data-testid*=chat-item],[data-testid*=history-item],textarea,input,select,[contenteditable],[role=textbox],[role=searchbox],[data-testid*=account i],[data-testid*=avatar i],[data-testid*=profile i],[data-testid*=history i],[class*=account i],[class*=avatar i],[class*=profile i],[id*=account i],[id*=avatar i],[id*=profile i]';
  const side403PrivateAncestor='[aria-label*=account i],[aria-label*=avatar i],[aria-label*=profile i],[aria-label*=账号],[aria-label*=头像],[title*=account i],[title*=avatar i],[title*=profile i]';
  const side403History='[data-message-id],[data-message-author-role],[data-role="user"],[data-role="assistant"],[data-testid="user-message"],[data-testid="assistant-message"],[data-testid*=message-row],[data-testid*=conversation-turn],[role=log] > *,main [class*=message-row]';
  const side403Norm=s=>String(s??'').replace(/[\u200B\uFEFF\r\s]/gu,'');
  const side403Label=s=>typeof s==='string'&&s.length<=64?s.trim().replace(/\s+/g,' ').toLowerCase():'';
  const side403Code=s=>typeof s==='string'&&/^[A-F0-9]{12}$/.test(s);
  const side403Token=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
  const side403Scope=node=>{
    let n=node,depth=0,hidden=false,excluded=false,disabled=false,busy=false;
    for(;n&&depth<side403Cap;n=n.parentElement,depth++){
      const s=getComputedStyle(n);
      if(s.display==='none'||Number(s.opacity)===0||(n===node&&(s.visibility==='hidden'||s.visibility==='collapse')))hidden=true;
      if(n.matches(side403Excluded)||n!==node&&n.matches(side403PrivateAncestor))excluded=true;
      if(n.getAttribute('aria-disabled')==='true')disabled=true;
      if(n.getAttribute('aria-busy')==='true')busy=true;
    }
    return {complete:!n,hidden,excluded,disabled,busy};
  };
  const side403Rendered=node=>{if(!node?.isConnected||!visible(node))return false;const s=side403Scope(node);return s.complete&&!s.hidden&&!s.disabled;};
  const side403Editor=()=>{
    const all=side403Nodes('textarea,[contenteditable=true],[contenteditable=plaintext-only],[contenteditable=""]');
    if(!all)return null;
    const boxes=all.filter(el=>editable(el)&&!el.parentElement?.isContentEditable&&side403Rendered(el));
    const strong=boxes.filter(x=>/muse|message|prompt|chat|composer|ask|消息|询问|发言|输入|聊天|提问/i.test(label(x)));
    return boxes.length===1&&strong.length===1?strong[0]:null;
  };
  const side403Rows=()=>side403Nodes(side403History);
  const side403Files=()=>{const all=side403Nodes('input[type=file]');return !all||all.some(x=>!!x.files?.length);};
  const side403Value=el=>el?(el.isContentEditable?el.innerText:el.value).replace(/[\u200B\uFEFF\r]/g,'').trim():'';
  const side403Guard=(settled=true)=>{
    const auth=side403Nodes('input[type=password],input[type=email],input[type=tel],input[autocomplete~="username"],input[aria-label="Mobile number or email" i],input[placeholder="Mobile number or email" i]');
    const verify=side403Nodes('input[autocomplete=one-time-code],iframe[src*="challenge"],iframe[src*="captcha"]');
    const modal=side403Nodes('[role=dialog],dialog[open],[aria-modal=true]');
    if(!auth||!verify||!modal)return 'page-busy';
    if(verify.some(x=>visible(x)))return 'verification-visible';
    if(auth.some(x=>visible(x)))return 'login-visible';
    if(modal.some(x=>visible(x)))return 'modal-visible';
    if(document.readyState!=='complete'||innerWidth<320||innerHeight<200)return 'document-loading';
    if(!settled)return '';
    const progress=side403Nodes('[aria-busy=true],[role=progressbar],progress');
    const controls=side403Nodes('button,[role=button],[data-is-generating="true"],[data-generation-state="streaming"],[data-testid="stop-generating"],[data-testid="stop-generation"],[data-testid="stop-response"]');
    if(!progress||!controls||progress.some(x=>visible(x)))return 'page-busy';
    const stopNames=['stop','stop generating','stop generation','stop response','stop responding','stop answer','停止','停止生成','停止回答','停止回复'];
    const stopTests=['stop-generating','stop-generation','stop-response','stop-button','stop-answer'];
    const active=controls.some(n=>{
      const r=n.getBoundingClientRect(),s=getComputedStyle(n);
      return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&
        (n.getAttribute('data-is-generating')==='true'||n.getAttribute('data-generation-state')==='streaming'||stopTests.includes(side403Label(n.getAttribute('data-testid')))||['aria-label','title'].some(k=>stopNames.includes(side403Label(n.getAttribute(k)))));
    });
    return active?'page-busy':'';
  };
  const side403Blank=(el,settled=true)=>{const rows=side403Rows();return !!(el&&!side403Scope(el).busy&&side403Route()==='side-new'&&!side403Guard(settled)&&rows&&rows.length===0&&!side403Value(el)&&!side403Files());};
  const side403Control=(node,kind,editor,afterVerifiedSwitcher=false)=>{
    if(!node?.isConnected||!side403Rendered(node))return false;
    const a=side403Scope(node),r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(!a.complete||a.excluded||a.disabled||a.busy||node.disabled||node===editor||node.contains(editor)||editor?.contains(node)||node.matches('[target],[formaction],[download],[type=submit]'))return false;
    const hit=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,x)),Math.min(innerHeight-1,Math.max(0,y)));
    if(!hit||!(hit===node||node.contains(hit)))return false;
    const button=node.matches('button,[role=button]'),anchor=node.matches('a,[role=link]'),href=node.hasAttribute('href');
    const declared=[node.getAttribute('aria-label'),node.getAttribute('title')].filter(a=>typeof a==='string'&&a.trim());
    // Exact provider marker is the switcher identity. A selected chat title may
    // be arbitrary and private: never read its child text or require generic
    // labels/nav/aria-expanded. Only a fixed explicit dangerous/close declaration denies.
    const denyLabels=['close menu','hide menu','close sidebar','hide sidebar','collapse sidebar','close chat switcher','hide chat switcher','delete','delete chat','delete conversation','remove chat','remove conversation','sign out','log out','account','profile','settings','more options','关闭菜单','隐藏菜单','关闭侧边栏','收起侧边栏','关闭聊天切换器','删除','删除聊天','删除对话','退出登录','账号','个人资料','设置','更多选项'];
    if(declared.some(v=>denyLabels.includes(side403Label(v))))return false;
    if(kind==='switcher')return node.getAttribute('data-testid')==='hatch-chat-switcher-trigger'&&button&&!anchor&&!href&&!node.matches('[data-url],[data-href],[data-route],[data-path]')&&x>=0&&y>=0&&x<=Math.min(180,innerWidth*.3)&&y<=Math.min(140,innerHeight*.25)&&node.getAttribute('aria-expanded')!=='true'&&node.getAttribute('data-state')!=='open';
    // Bounded exact visible text of the proven compose control; never history.
    const smallText=()=>{let count=0,text='',ok=true;const visit=(el,depth)=>{const children=el.childNodes;if(!children)return;if(children.length>12){ok=false;return;}for(const c of children){if(++count>12){ok=false;return;}if(c.nodeType===3){if(typeof c.data!=='string'||c.data.length>64||text.length+c.data.length>64){ok=false;return;}text+=c.data;}else if(c.nodeType===1){if(c.tagName.toLowerCase()==='svg')continue;if(depth>=3||!['SPAN','DIV','B','STRONG','EM','SMALL','I'].includes(c.tagName)){ok=false;return;}visit(c,depth+1);if(!ok)return;}}};visit(node,0);return {ok,value:side403Label(text)};};
    if(node.getAttribute('data-testid')!=='hatch-chat-compose'||!(button||anchor||node.matches('[role=menuitem]')))return false;
    const conflict=['menu','open menu','chat menu','chat switcher','switch chat','main chat','chat history','history','send','stop','stop generating','cancel','new main chat','主聊天','聊天菜单','聊天历史','发送','停止','取消','新建主聊天'];
    if(declared.some(v=>conflict.includes(side403Label(v))))return false;
    if(anchor&&!href)return false;
    const sideNewHint=raw=>{try{if(typeof raw!=='string'||raw.length>512||(!raw.startsWith('/')&&!/^https:\/\//i.test(raw)))return false;const u=new URL(raw,location.origin);return u.origin===location.origin&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/thread\/new\/?$/.test(u.pathname);}catch(_){return false;}};
    // A contradictory explicit route hint is never overridden merely by the exact testid.
    for(const k of ['data-url','data-href','data-route','data-path'])if(node.hasAttribute(k)&&!sideNewHint(node.getAttribute(k)))return false;
    const safeHref=href&&sideNewHint(node.getAttribute('href'));if(href&&!safeHref)return false;
    // A compose marker newly revealed by the one exact, verified switcher
    // transaction is itself positive identity; never inspect arbitrary localized
    // child text after that action. Direct compose needs public scope plus
    // exact known label or actual same-origin side-new anchor.
    if(afterVerifiedSwitcher)return true;
    const directScope=!!node.closest('nav,header,aside,[role=navigation],[role=banner],[role=complementary],[role=menu]')||x>=0&&y>=0&&x<=Math.min(360,innerWidth*.4)&&y<=Math.min(240,innerHeight*.35);
    if(!directScope)return false;
    if(anchor&&safeHref)return true; // exact documented normal anchor, never synthesized.
    const txt=smallText(),names=['new side chat','新旁聊'];
    return txt.ok&&declared.every(v=>names.includes(side403Label(v)))&&(!txt.value||names.includes(txt.value))&&(declared.some(v=>names.includes(side403Label(v)))||names.includes(txt.value));
  };
  const side403CreateProbe=(menuOnly=false)=>{
    const reason=side403Guard(true);
    if(reason)return {status:reason==='document-loading'||reason==='page-busy'?'waiting':'blocked',reason};
    if(side403Route()!=='root')return {status:'blocked',reason:'view-changed'};
    const editor=side403Editor();
    if(!editor)return {status:'waiting',reason:'editor-missing'};
    if(side403Scope(editor).busy)return {status:'waiting',reason:'page-busy'};
    if(side403Value(editor)||side403Files())return {status:'blocked',reason:'draft-or-attachment'};
    const switches=side403Nodes('[data-testid="hatch-chat-switcher-trigger"]'),composes=side403Nodes('[data-testid="hatch-chat-compose"]');
    if(!switches||!composes)return {status:'blocked',reason:'page-busy'};
    if(switches.length>1||composes.length>1)return {status:'ambiguous',reason:'new-control-ambiguous'};
    if(composes.length===1){if(!side403Control(composes[0],'compose',editor,menuOnly))return {status:'blocked',reason:'new-control-missing'};return {status:'ready',reason:'direct-ready',editor,target:composes[0]};}
    if(menuOnly)return {status:'waiting',reason:'new-control-missing'};
    if(switches.length===1&&side403Control(switches[0],'switcher',editor))return {status:'ready',reason:'menu-ready',editor,target:switches[0]};
    return {status:'waiting',reason:'new-control-missing'};
  };
  const side403Cleanup=l=>{if(!l)return;for(const event of side403Events)document.removeEventListener(event,l.onInput,true);if(window[side403Marker]===l)delete window[side403Marker];};
  const side403Lease=(nonce,editor,source)=>{const l={nonce,oldEditor:editor,source,menu:false,clicked:false,interrupted:false,until:Date.now()+28000,readyTarget:null,readyHref:null};l.onInput=e=>{if(e.isTrusted)l.interrupted=true;};for(const event of side403Events)document.addEventListener(event,l.onInput,true);window[side403Marker]=l;return l;};
  const side403LeaseOK=(l,nonce)=>!!(l&&l.nonce===nonce&&!l.interrupted&&Date.now()<=l.until);
  const side403BaseProof=(token)=>!!(bound?.side403&&bound.token===token&&bound.href===location.href&&side403Token(token)&&side403Editor()===bound.target&&!side403Scope(bound.target).busy&&!side403Guard(true));
  const side403Proof=(phase,a)=>{
    if(!side403BaseProof(a?.token))return false;
    if(!bound.sideNew)return side403Route()==='side-id';
    const rows=side403Rows();
    if(side403Route()!=='side-new'||bound.sideAttempt||!rows||rows.length||side403Files())return false;
    if(phase==='check')return !side403Value(bound.target);
    if(!side403Code(a.code)||typeof a.prompt!=='string'||!a.prompt.trim()||a.prompt.length>35000||!a.prompt.includes('RT'+a.code)||!a.prompt.includes('END'+a.code))return false;
    if(phase==='fill')return !side403Value(bound.target);
    if(phase==='send')return side403Norm(side403Value(bound.target))===side403Norm(a.prompt);
    return false;
  };
  const side403AuthorRole=row=>{const a=row.getAttribute('data-message-author-role'),b=row.getAttribute('data-role'),t=row.getAttribute('data-testid');const roles=[a,b,t==='user-message'?'user':t==='assistant-message'?'assistant':''].filter(x=>x==='user'||x==='assistant');return roles.length&&roles.every(x=>x===roles[0])?roles[0]:'';};
  const side403RowText=row=>{const parts=row.querySelectorAll('[data-testid="message-content"],[data-message-content]');if(parts.length>1)return null;return (parts.length===1?parts[0]:row).innerText?.trim()||'';};
  const side403Reply=code=>{
    const rows=side403Rows();if(!rows)return {blocked:true};
    const a='RT'+code,b='END'+code,capture=new RegExp('(?:^|\\n)'+a+'\\s+([\\s\\S]{1,6200}?)\\s+'+b+'(?=\\n|$)','g');
    const found=[];let invalid=false;
    for(const row of rows){
      if(side403AuthorRole(row)!=='assistant')continue;
      const text=side403RowText(row);if(text===null)continue;
      const parts=[...text.replace(/[\u200B\uFEFF]/g,'').matchAll(capture)];
      if(parts.length>1){invalid=true;continue;}
      if(parts.length===1){const answer=parts[0][1].trim();if(!answer||answer.length>6000||answer.includes(code)){invalid=true;continue;}found.push({row,text:answer});}
    }
    if(invalid||found.length>1)return {blocked:true};
    return found.length===1?found[0]:{waiting:true};
  };
  const side403Outgoing=(attempt)=>{
    const rows=side403Rows();if(!rows)return {blocked:true};
    const matched=[];
    for(const row of rows){
      if(side403AuthorRole(row)!=='user')continue;
      const text=side403RowText(row);
      if(text===null||side403Norm(text)!==attempt.prompt)return {blocked:true};
      const id=row.getAttribute('data-message-id');
      if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id)||rows.filter(x=>x.getAttribute('data-message-id')===id).length!==1)return {blocked:true};
      matched.push({row,id});
    }
    if(matched.length>1)return {blocked:true};
    return matched.length===1?matched[0]:{waiting:true};
  };
  // Before the one intentional first send, observe the exact outgoing row
  // while the original /thread/new document is still current. A row first
  // appearing only AFTER route allocation is not evidence of this send.
  const side403StopWitness=(attempt,invalid=false)=>{
    if(!attempt)return;if(invalid)attempt.invalid=true;
    if(attempt.closed)return;attempt.closed=true;
    try{attempt.observer?.disconnect();}catch(_){}
    try{if(attempt.timer!==undefined)clearTimeout(attempt.timer);}catch(_){}
    attempt.observer=null;attempt.timer=undefined;
  };
  const side403SampleWitness=attempt=>{
    if(!attempt||attempt.closed)return;
    const marker=window[key];
    if(Date.now()>attempt.until||++attempt.samples>64||!marker?.side403||!marker.sideNew||marker.sideAttempt!==attempt||marker.token!==attempt.token||marker.turn!==attempt.code){side403StopWitness(attempt,true);return;}
    if(location.href!==attempt.source||side403Route()!=='side-new'){
      side403StopWitness(attempt,side403Route()!=='side-id'||!attempt.witness);return;
    }
    if(side403Guard(false)){side403StopWitness(attempt,true);return;}
    const rows=side403Rows();
    if(!rows){side403StopWitness(attempt,true);return;}
    const users=rows.filter(row=>side403AuthorRole(row)==='user');
    if(users.length>1){side403StopWitness(attempt,true);return;}
    if(!users.length)return;
    const row=users[0],text=side403RowText(row);
    if(text===null){side403StopWitness(attempt,true);return;}
    const content=side403Norm(text);
    // A transient incomplete own row while rendering is not a witness. A
    // different prompt, multiple rows or duplicate identity is a hard stop.
    if(content!==attempt.prompt){if(!attempt.prompt.startsWith(content))side403StopWitness(attempt,true);return;}
    const id=row.getAttribute('data-message-id');
    if(id===null||id==='')return; // wait for normal provider row identity.
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(id)||rows.filter(x=>x.getAttribute('data-message-id')===id).length!==1){side403StopWitness(attempt,true);return;}
    const prior=attempt.witness;
    if(prior&&(prior.row!==row&&prior.row.isConnected||prior.id!==id&&attempt.swaps>=1)){side403StopWitness(attempt,true);return;}
    if(prior&&prior.id!==id)++attempt.swaps; // at most temporary -> final while still side-new.
    attempt.witness={id,row};
  };
  const side403ArmFirstSend=(marker,a)=>{
    if(!marker?.side403||!marker.sideNew)return true;
    if(marker.sideAttempt||typeof MutationObserver!=='function'||typeof setTimeout!=='function'||typeof clearTimeout!=='function')return false;
    const attempt={code:a.code,token:marker.token,prompt:side403Norm(a.prompt),source:marker.href,proof:null,witness:null,swaps:0,samples:0,invalid:false,closed:false,until:Date.now()+15000};
    marker.sideAttempt=attempt;
    try{
      attempt.observer=new MutationObserver(()=>{try{side403SampleWitness(attempt);}catch(_){side403StopWitness(attempt,true);}});
      attempt.observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-message-id','data-message-author-role','data-role','data-testid']});
      attempt.timer=setTimeout(()=>side403StopWitness(attempt,true),15000);
      // No row should exist before the single click; a surprise row invalidates
      // the attempt before any dispatch.
      if(side403Rows()?.length!==0){side403StopWitness(attempt,true);return false;}
      return true;
    }catch(_){side403StopWitness(attempt,true);return false;}
  };
  const side403AfterSend=marker=>{if(marker?.side403&&marker.sideNew&&marker.sideAttempt)try{side403SampleWitness(marker.sideAttempt);}catch(_){side403StopWitness(marker.sideAttempt,true);}};
  const side403WitnessMatches=(attempt,outgoing)=>!!(!attempt.invalid&&attempt.witness&&outgoing?.row&&attempt.witness.id===outgoing.id&&(attempt.witness.row===outgoing.row||!attempt.witness.row?.isConnected));
  // 4.0.4 direct public side landing. Native owns the normal same-origin
  // navigation in a separate provisional controller; this page action never
  // clicks, navigates, fills, sends or claims a compose click. Binding happens
  // only after the separately authorized stable native commit.
  if(action.startsWith('private404Direct')){
    const directKey='__musehubPrivate404DirectLease',nonce=String(arg?.lease||''),l=window[directKey];
    const result=(status,reason)=>({status,reason});
    const exactLanding=()=>location.pathname==='/thread/new'&&!location.search&&!location.hash&&side403Route()==='side-new';
    const resetStable=x=>{x.editor=null;x.samples=0;x.stableSince=0;x.lastSample=0;x.ready=false;};
    const stopInput=x=>{if(!x||!x.onInput)return;for(const event of side403Events)document.removeEventListener(event,x.onInput,true);x.onInput=null;};
    const invalidate=(x,reason)=>{if(x){x.invalidReason=reason;resetStable(x);stopInput(x);}return result('blocked',reason);};
    const remove=x=>{if(!x)return;stopInput(x);if(window[directKey]===x)delete window[directKey];};
    const probe=()=>{
      // Redirects never inspect main/old side conversation contents.
      if(!exactLanding())return result('blocked','view-changed');
      const guard=side403Guard(true);
      if(['login-visible','verification-visible','modal-visible'].includes(guard))return result('blocked',guard);
      if(guard==='document-loading')return result('waiting',guard);
      const rows=side403Rows();
      if(!rows||rows.length)return result('blocked','history-present');
      if(side403Files())return result('blocked','draft-or-attachment');
      const editor=side403Editor();
      if(editor&&side403Value(editor))return result('blocked','draft-or-attachment');
      if(guard==='page-busy'||editor&&side403Scope(editor).busy)return result('waiting','page-busy');
      if(!editor)return result('waiting','editor-missing');
      if(!side403Blank(editor))return result('blocked','view-changed');
      return {status:'ready',reason:'direct-ready',editor};
    };
    if(!side403Token(nonce))return {status:'invalid'};
    if(action==='private404DirectRelease'){if(l?.nonce===nonce)remove(l);return {status:'released'};}
    if(!['private404DirectPreflight','private404DirectCheck','private404DirectBind'].includes(action))return {status:'invalid'};
    if(bound||window[side403Marker]||window.__musehubPrivateSession3415||l&&l.nonce!==nonce)return result('busy','lease-busy');
    if(l?.invalidReason)return result('blocked',l.invalidReason);
    if(l?.interrupted){invalidate(l,'view-changed');return result('cancelled','view-changed');}
    const now=Date.now();
    if(l&&(l.doc!==document||l.source!==location.href||now<l.firstSeen||now>l.until))return invalidate(l,'view-changed');
    if(action==='private404DirectPreflight'){const p=probe();return result(p.status,p.reason);}
    if(action==='private404DirectCheck'){
      if(!exactLanding())return invalidate(l,'view-changed');
      let state=l;
      if(!state){
        state={nonce,doc:document,source:location.href,firstSeen:now,until:now+45000,editor:null,samples:0,stableSince:0,lastSample:0,ready:false,interrupted:false,invalidReason:''};
        state.onInput=e=>{if(e.isTrusted)state.interrupted=true;};
        for(const event of side403Events)document.addEventListener(event,state.onInput,true);
        window[directKey]=state;
      }
      const p=probe();
      if(p.status==='blocked')return invalidate(state,p.reason);
      if(p.status!=='ready'){resetStable(state);return result(p.status,p.reason);}
      // Count positive observations only AFTER hydration time, not the initial
      // empty shell. The same actual editor must persist across spaced samples.
      if(now-state.firstSeen<18000){resetStable(state);return result('waiting','document-loading');}
      if(state.editor!==p.editor||!state.samples){state.editor=p.editor;state.samples=1;state.stableSince=now;state.lastSample=now;state.ready=false;return result('waiting','document-loading');}
      if(now-state.lastSample>=250){state.samples=Math.min(state.samples+1,2);state.lastSample=now;}
      if(state.samples<2||state.lastSample-state.stableSince<250)return result('waiting','document-loading');
      state.ready=true;
      return {status:'ready',reason:'direct-ready',hasServerIdentity:false,sideNew:true,directLoad:true};
    }
    // Only the native commit invokes this, after its independent monotonic
    // route/owner/controller and peer checks. The page repeats every blank gate.
    if(!l||!l.ready||l.samples<2||l.lastSample-l.stableSince<250||now-l.firstSeen<18000||!side403Token(arg.token))return {status:'changed'};
    const p=probe();
    if(p.status!=='ready'||p.editor!==l.editor){invalidate(l,p.status==='blocked'?p.reason:'view-changed');return {status:'changed'};}
    window[key]={target:l.editor,href:location.href,token:arg.token,fresh:true,side403:true,sideNew:true,sideAttempt:null,direct404:true};
    remove(l);return {status:'bound',hasServerIdentity:false,sideNew:true,directLoad:true};
  }
  if(action.startsWith('private403Side')){
    const nonce=String(arg?.lease||''),l=window[side403Marker],res=(status,reason)=>({status,reason});
    if(action==='private403SidePeer')return {ok:!!(bound?.side403&&bound.sideNew&&!bound.sideAttempt&&!bound.turn&&bound.token===arg.token&&side403BaseProof(arg.token)&&side403Blank(bound.target))};
    if(action==='private403SideProof')return {ok:side403Proof(arg?.phase,arg),sideNew:!!bound?.sideNew};
    if(action==='private403SideAck'){
      if(bound?.side403&&!bound.sideNew)return {cleared:!!(bound.token===arg.token&&bound.turn===arg.code&&bound.sideAllocatedCode===arg.code&&bound.sideAllocatedRowId&&bound.href===location.href&&side403Route()==='side-id'&&!side403Guard(false))};
      const attempt=bound?.sideAttempt;
      if(!bound?.side403||!bound.sideNew||bound.token!==arg.token||bound.turn!==arg.code||!attempt||attempt.code!==arg.code||side403Guard(false))return {cleared:false};
      side403SampleWitness(attempt);
      if(attempt.invalid||!attempt.witness||!(side403Route()==='side-new'&&location.href===attempt.source||side403Route()==='side-id'&&location.href!==attempt.source))return {cleared:false};
      return {cleared:side403WitnessMatches(attempt,side403Outgoing(attempt))};
    }
    if(action==='private403SideAllocation'){
      const blocked=()=>({status:'blocked',hasServerIdentity:false}),waiting=()=>({status:'waiting',hasServerIdentity:false}),ready=()=>({status:'ready',hasServerIdentity:true});
      if(!bound?.side403||bound.token!==arg.token||!side403Code(arg.code)||!['proof','commit'].includes(arg.phase))return blocked();
      if(!bound.sideNew)return arg.phase==='proof'&&bound.sideAllocatedCode===arg.code&&bound.href===location.href&&side403Route()==='side-id'?ready():blocked();
      const attempt=bound.sideAttempt;
      if(!attempt||attempt.code!==arg.code||bound.turn!==arg.code||attempt.source!==bound.href)return blocked();
      side403SampleWitness(attempt);
      if(attempt.invalid||side403Guard(false)){side403StopWitness(attempt,true);return blocked();}
      if(side403Route()==='side-new'&&location.href===attempt.source)return waiting();
      if(side403Route()!=='side-id'||location.href===attempt.source||!attempt.witness){side403StopWitness(attempt,true);return blocked();}
      // ACK is separate: never adopt using a stale previous editor when
      // current route has no unique strict editable composer yet.
      const editor=side403Editor();
      if(!editor||side403Scope(editor).busy||side403Value(editor)||side403Files())return waiting();
      const outgoing=side403Outgoing(attempt);if(outgoing.blocked)return blocked();if(outgoing.waiting)return waiting();
      if(!side403WitnessMatches(attempt,outgoing))return blocked();
      // The first side was proven empty. Adopt before the assistant response
      // when only the exact witnessed outgoing row exists. A single disjoint
      // new assistant placeholder/own marked stream is also allowed; any
      // independent old transcript or other user row is not this destination.
      const rows=side403Rows(),related=(x,y)=>x===y||x.contains(y)||y.contains(x);
      if(!rows)return blocked();
      const independent=rows.filter(x=>!related(x,outgoing.row));
      if(independent.length){
        const assistants=independent.filter(x=>side403AuthorRole(x)==='assistant');
        if(assistants.length!==1||independent.some(x=>!related(x,assistants[0])))return blocked();
        const assistantText=side403RowText(assistants[0]);if(assistantText===null)return blocked();
        const mark=side403Reply(arg.code);if(mark.blocked)return blocked();
        if(assistantText&&!assistantText.startsWith('RT'+arg.code+'\n')&&!assistantText.startsWith('RT'+arg.code+' ')&&!mark.text)return waiting();
      }
      if(arg.phase==='proof'){attempt.proof={href:location.href,editor,userRow:outgoing.row,userId:outgoing.id};return ready();}
      const proof=attempt.proof;
      if(!proof||proof.href!==location.href||proof.editor!==editor||proof.userRow!==outgoing.row||proof.userId!==outgoing.id)return blocked();
      bound.target=editor;bound.href=location.href;bound.sideNew=false;bound.fresh=false;bound.sideAllocatedCode=arg.code;bound.sideAllocatedRowId=outgoing.id;bound.sideAttempt=null;bound.owned=arg.code;return ready();
    }
    if(!side403Token(nonce))return {status:'invalid'};
    if(action==='private403SideRelease'){if(l?.nonce===nonce)side403Cleanup(l);return {status:'released'};}
    if(action==='private403SidePreflight'){
      if(l||bound)return res('busy','lease-busy');const p=side403CreateProbe();return res(p.status,p.reason);
    }
    if(action==='private403SideBegin'){
      if(l||bound)return res('busy','lease-busy');
      const p=side403CreateProbe();if(p.status!=='ready')return res(p.status,p.reason);
      const next=side403Lease(nonce,p.editor,location.href);
      if(p.reason==='menu-ready'){next.menu=true;next.switcher=p.target;next.composeAbsent=true;p.target.click();return {status:'menu'};}
      next.clicked=true;p.target.click();return {status:'clicked'};
    }
    if(action==='private403SideNewDocument'){
      const editor=side403Editor();if(l||bound||!side403Blank(editor))return {status:'blocked'};
      const next=side403Lease(nonce,null,'');next.clicked=true;next.readyTarget=editor;next.readyHref=location.href;
      return {status:'ready',hasServerIdentity:false,sideNew:true};
    }
    if(!side403LeaseOK(l,nonce))return res(l?.interrupted?'cancelled':'missing','view-changed');
    if(action==='private403SideMenuPreflight'||action==='private403SideChoose'){
      const switches=side403Nodes('[data-testid="hatch-chat-switcher-trigger"]');
      if(!l.menu||l.clicked||!l.composeAbsent||!switches||switches.length!==1||switches[0]!==l.switcher||!l.switcher?.isConnected||location.href!==l.source||side403Editor()!==l.oldEditor)return res('blocked','view-changed');
      const p=side403CreateProbe(true);if(action==='private403SideMenuPreflight'||p.status!=='ready')return res(p.status,p.reason);
      l.clicked=true;p.target.click();return {status:'clicked'};
    }
    if(action==='private403SideCheck'){
      if(!l.clicked)return {status:'waiting'};
      if(side403Route()!=='side-new')return side403Route()==='root'?{status:'waiting'}:{status:'changed'};
      const editor=side403Editor();
      if(!side403Blank(editor))return {status:'waiting'};
      if(editor===l.oldEditor||l.oldEditor?.isConnected||location.href===l.source)return {status:'changed'};
      if(l.readyTarget&&(l.readyTarget!==editor||l.readyHref!==location.href))return {status:'changed'};
      l.readyTarget=editor;l.readyHref=location.href;return {status:'ready',hasServerIdentity:false,sideNew:true};
    }
    if(action==='private403SideBind'){
      if(!l.clicked||!l.readyTarget||l.readyTarget!==side403Editor()||l.readyHref!==location.href||!side403Blank(l.readyTarget)||!side403Token(arg.token))return {status:'changed'};
      window[key]={target:l.readyTarget,href:location.href,token:arg.token,fresh:true,side403:true,sideNew:true,sideAttempt:null};side403Cleanup(l);
      return {status:'bound',hasServerIdentity:false,sideNew:true};
    }
    return {status:'invalid'};
  }
  if(bound?.side403){
    // Side sessions never use legacy arbitrary href acknowledgement or auto
    // attribution. A new document loses the binding; native must fail uncertain.
    if(action==='read'){
      if(bound.token!==arg.token||bound.turn!==arg.code||!side403Code(arg.code)||side403Guard(false))return {error:'独立侧聊会话已变化，请手动核对。'};
      if(bound.sideNew){side403SampleWitness(bound.sideAttempt);return !bound.sideAttempt?.invalid&&(side403Route()==='side-new'&&bound.href===location.href||side403Route()==='side-id')?{waiting:true}:{error:'独立侧聊会话已变化，请手动核对。'};}
      if(side403Route()!=='side-id'||bound.href!==location.href)return {error:'独立侧聊会话已变化，请手动核对。'};
      const reply=side403Reply(arg.code);if(reply.blocked)return {error:'出现多份回复，请手动核对正文。'};return reply.waiting?{waiting:true}:{text:reply.text};
    }
    if(action==='ack'&&bound.sideNew)return {cleared:false}; // native must use the dedicated witnessed SideAck; no generic URL shortcut.
    if(action==='ack'&&bound.sideAllocatedCode===arg.code&&bound.turn===arg.code)return {cleared:!!(bound.token===arg.token&&bound.href===location.href&&side403Route()==='side-id'&&!side403Guard(false))}; // first turn already has the committed witness; never clear a draft.
    if(action==='fresh'&&bound.sideNew){
      const rows=side403Rows();return {ok:!!(side403BaseProof(arg.token)&&!bound.sideAttempt&&side403Route()==='side-new'&&rows&&rows.length===0&&!side403Files()&&(arg.sending||!side403Value(bound.target)))};
    }
    if(bound.sideNew&&['file','fileReady'].includes(action))return {error:'首次侧聊需先完成一条纯文本发言并核对会话归属，再使用附件。'};
    if(['check','fill','send'].includes(action)&&!side403Proof(action,arg))return {error:'独立侧聊会话或草稿已变化，未继续发送。'};
  }
  // Independent private-session action. Only the new controller is inspected or clicked.
  // No history text, credentials, URL, editor content or action identifiers leave the page.
  if(action.startsWith('private3415')){
    const leaseKey='__musehubPrivateSession3415';
    const oldLease=window[leaseKey];
    const strictBoxes=()=>[...document.querySelectorAll('textarea,[contenteditable=true],[contenteditable=plaintext-only],[contenteditable=""]')].filter(el=>editable(el)&&!el.parentElement?.isContentEditable);
    const uniqueEditor=()=>{const b=strictBoxes(),s=b.filter(x=>/muse|message|prompt|chat|composer|ask|消息|询问|发言|输入|聊天|提问/i.test(label(x)));return b.length===1&&s.length===1?s[0]:null};
    const historyPresent=()=>!!document.querySelector('article,[data-message-id],[data-message-author-role],[role=log] > *,[data-testid*=message-row],[data-testid*=conversation-turn],main [class*=message-row],main > p');
    const visibleAny=selector=>[...document.querySelectorAll(selector)].some(x=>visible(x));
    const loginVisible=()=>visibleAny('input[type=password],input[type=email],input[type=tel],input[autocomplete~="username"],input[aria-label="Mobile number or email" i],input[placeholder="Mobile number or email" i]');
    const verificationVisible=()=>visibleAny('input[autocomplete=one-time-code],iframe[src*="challenge"],iframe[src*="captcha"]');
    const modalVisible=()=>visibleAny('[role=dialog],dialog[open],[aria-modal=true]');
    const progressVisible=()=>visibleAny('[aria-busy=true],[role=progressbar],progress');
    // Same original exact selector union: readiness never weakens the click guard.
    const blocked=()=>loginVisible()||verificationVisible()||modalVisible()||progressVisible();
    const noDraft=el=>!!el&&!(el.isContentEditable?el.innerText:el.value).trim()&&![...document.querySelectorAll('input[type=file]')].some(x=>x.files?.length);
    const rootPath=()=>/^\/(?:chat\/?|new\/?|chat\/new\/?)?$/.test(location.pathname)&&!location.search&&!location.hash;
    const permanentPath=()=>/^\/chat\/[A-Za-z0-9_-]{1,128}\/?$/.test(location.pathname)&&!rootPath()&&!location.search&&!location.hash;
    const fresh=()=>{const e=uniqueEditor();return !!(e&&noDraft(e)&&!historyPresent()&&!blocked()&&(rootPath()||permanentPath())&&document.readyState!=='loading')};
    const nonce=String(arg?.lease||'');
    const validNonce=/^[a-f0-9]{32}$/.test(nonce);
    const cleanup=l=>{if(!l)return;for(const event of ['pointerdown','keydown','beforeinput','input','compositionstart','wheel','touchstart'])document.removeEventListener(event,l.onInput,true);if(window[leaseKey]===l)delete window[leaseKey];};
    const createLease=(oldEditor,source)=>{
      const l={nonce,oldEditor,source,clicked:false,menu:false,interrupted:false,until:Date.now()+28000,readyTarget:null,readyHref:null};
      l.onInput=e=>{if(e.isTrusted)l.interrupted=true};
      for(const event of ['pointerdown','keydown','beforeinput','input','compositionstart','wheel','touchstart'])document.addEventListener(event,l.onInput,true);
      window[leaseKey]=l;return l;
    };
    const current=l=>!!(l&&l.nonce===nonce&&!l.interrupted&&Date.now()<=l.until);
    const named=(node,names)=>{
      const declared=[node.getAttribute('aria-label'),node.getAttribute('title')].filter(Boolean).map(x=>x.trim().replace(/\s+/g,' ').toLowerCase());
      const visibleText=(node.textContent||'').trim().replace(/\s+/g,' ').toLowerCase();
      return declared.length>0&&declared.every(x=>names.includes(x))&&(!visibleText||names.includes(visibleText));
    };
    const controls=names=>[...document.querySelectorAll('button,[role=button]')].filter(el=>{
      if(!visible(el)||el.disabled||el.getAttribute('aria-disabled')==='true'||el.closest('article,[data-message-id],[data-message-author-role],[role=log],form,dialog,[aria-modal=true],li,[role=listitem],[role=treeitem],[data-conversation-id],[data-chat-id],[data-testid*=conversation-row],[data-testid*=conversation-item],[data-testid*=chat-item],[data-testid*=history-item]'))return false;
      if(!el.closest('nav,aside,header,[role=navigation],[role=menu]'))return false;
      if(el.matches('a,[href],[target],[formaction],[type=submit],[data-url],[data-href],[data-route],[data-path]')||!named(el,names))return false;
      for(let n=el;n&&n!==document.body;n=n.parentElement){const st=getComputedStyle(n);if(st.visibility==='hidden'||st.display==='none'||Number(st.opacity)===0)return false;}
      const r=el.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)),hit=document.elementFromPoint(x,y);
      return !!(hit&&(hit===el||el.contains(hit)));
    });
    const newNames=['new chat','new conversation','new side chat','start a new chat','新建对话','新建聊天','新对话','新开对话','新建侧边对话','新建侧聊','新聊天'];
    const menuNames=['menu','conversation menu','chat menu','chat history','菜单','聊天菜单','对话菜单','聊天历史','对话历史'];
    const eligibleMenus=()=>controls(menuNames).filter(x=>x.getAttribute('aria-expanded')==='false'||(x.getAttribute('aria-haspopup')==='menu'&&x.getAttribute('aria-expanded')!=='true'));
    // Read-only categorical preflight; no account identifiers, raw selector labels,
    // editor contents, page paths, tokens, or control references are returned.
    // Hard stops take precedence over transient loading; only safe absence/busy settles.
    const result=(status,reason)=>({status,reason});
    const preflight=(menuOnly=false)=>{
      if(verificationVisible())return result('blocked','verification-visible');
      if(loginVisible())return result('blocked','login-visible');
      if(modalVisible())return result('blocked','modal-visible');
      const boxes=strictBoxes(),editor=uniqueEditor();
      if([...document.querySelectorAll('input[type=file]')].some(x=>x.files?.length)||editor&&!noDraft(editor))return result('blocked','draft-or-attachment');
      if(boxes.length>1)return result('ambiguous','editor-ambiguous');
      const direct=controls(newNames);
      if(direct.length>1)return result('ambiguous','new-control-ambiguous');
      const menus=direct.length||menuOnly?[]:eligibleMenus();
      if(!direct.length&&!menuOnly&&menus.length>1)return result('ambiguous','menu-ambiguous');
      if(document.readyState==='loading')return result('waiting','document-loading');
      if(progressVisible())return result('waiting','page-busy');
      if(!editor)return result('waiting',boxes.length?'editor-unrecognized':'editor-missing');
      if(direct.length===1||!menuOnly&&menus.length===1)return result('ready',direct.length?'direct-ready':'menu-ready');
      return result('waiting','new-control-missing');
    };
    const clickNew=l=>{
      if(!current(l)||l.clicked)return result('blocked','view-changed');
      const probe=preflight(true);
      if(probe.status!=='ready'||blocked()||!noDraft(uniqueEditor()))return probe.status!=='ready'?probe:result('blocked','view-changed');
      const controlsFound=controls(newNames);
      if(controlsFound.length!==1)return result(controlsFound.length?'ambiguous':'missing',controlsFound.length?'new-control-ambiguous':'new-control-missing');
      l.clicked=true;controlsFound[0].click();return {status:'clicked'};
    };
    if(action==='private3415Peer'){
      // Same URL peers are safe only when the existing independently bound landing
      // is still fresh and never used for a send. Do not read peer input values.
      return {ok:!!(bound&&arg.token&&bound.token===arg.token&&bound.href===location.href&&bound.target===uniqueEditor()&&bound.fresh&&!bound.turn&&!bound.owned&&rootPath()&&!historyPresent()&&!blocked())};
    }
    if(!validNonce)return {status:'invalid'};
    if(action==='private3415Release'){
      if(oldLease&&oldLease.nonce===nonce)cleanup(oldLease);
      return {status:'released'};
    }
    if(action==='private3415Preflight'){
      if(oldLease)return result('busy','lease-busy');
      return preflight(false);
    }
    if(action==='private3415Begin'){
      if(oldLease)return result('busy','lease-busy');
      const probe=preflight(false);
      if(probe.status!=='ready')return probe;
      // Re-check the original strict conditions before an actual action. Polling
      // and Begin are deliberately separate; never rely on a stale probe.
      const editor=uniqueEditor();
      if(!editor||blocked()||!noDraft(editor)||document.readyState==='loading')return result('blocked','view-changed');
      const direct=controls(newNames);
      if(direct.length>1)return result('ambiguous','new-control-ambiguous');
      const l=createLease(editor,location.href);
      if(direct.length===1)return clickNew(l);
      const menus=eligibleMenus();
      if(menus.length!==1){cleanup(l);return result(menus.length?'ambiguous':'missing',menus.length?'menu-ambiguous':'new-control-missing');}
      l.menu=true;menus[0].click();return {status:'menu'};
    }
    if(action==='private3415NewDocument'){
      // Native alone admits this path after an acknowledged click, distinct
      // NavigationId/source, and complete document in the isolated controller.
      if(oldLease||!fresh())return {status:'blocked'};
      const l=createLease(null,'');l.clicked=true;l.readyTarget=uniqueEditor();l.readyHref=location.href;
      return {status:'ready',hasServerIdentity:permanentPath()};
    }
    if(!current(oldLease))return result(oldLease&&oldLease.interrupted?'cancelled':'missing','view-changed');
    if(action==='private3415MenuPreflight'||action==='private3415Choose'){
      if(!oldLease.menu||oldLease.clicked||location.href!==oldLease.source||uniqueEditor()!==oldLease.oldEditor)return result('blocked','view-changed');
      if(action==='private3415MenuPreflight')return preflight(true);
      return clickNew(oldLease);
    }
    if(action==='private3415Check'){
      if(!oldLease.clicked)return {status:'waiting'};
      if(blocked())return {status:'blocked'};
      const e=uniqueEditor();
      if(e&&e!==oldLease.oldEditor&&!oldLease.oldEditor?.isConnected&&location.href!==oldLease.source&&fresh()){
        if(oldLease.readyTarget&&(oldLease.readyTarget!==e||oldLease.readyHref!==location.href))return {status:'changed'};
        oldLease.readyTarget=e;oldLease.readyHref=location.href;
        return {status:'ready',hasServerIdentity:permanentPath()};
      }
      if(oldLease.readyTarget&&oldLease.readyTarget===e&&oldLease.readyHref===location.href&&fresh())return {status:'ready',hasServerIdentity:permanentPath()};
      return {status:'waiting'};
    }
    if(action==='private3415Bind'){
      if(!oldLease.clicked||!oldLease.readyTarget||oldLease.readyTarget!==uniqueEditor()||oldLease.readyHref!==location.href||!fresh()||!arg.token)return {status:'changed'};
      window[key]={target:oldLease.readyTarget,href:location.href,token:arg.token,fresh:rootPath()};
      cleanup(oldLease);return {status:'bound',hasServerIdentity:permanentPath()};
    }
    return {status:'invalid'};
  }
  if (action==='read') {
    if(!/^[A-F0-9]{12}$/.test(arg.code))return {error:'回合标记无效。'};
    // No untagged discussion, previous chat or surrounding page text is returned.
    const lines=document.body.innerText.replace(/[\u200B\uFEFF]/g,'').split(/\r?\n/).map(s=>s.trim());
    const a='RT'+arg.code, b='END'+arg.code;
    // Markdown sometimes renders a soft line break as a space.
    const whole=lines.join('\n');
    const capture=new RegExp('(?:^|\\n)'+a+'\\s+([\\s\\S]{1,6200}?)\\s+'+b+'(?=\\n|$)','g');
    const spans=[...whole.matchAll(capture)];
    if(spans.length===0){
      // Preview just the marked assistant block, never a slice of surrounding page text.
      if(bound?.turn===arg.code&&bound.token===arg.token){
        const blocks=[...document.querySelectorAll('[data-message-author-role="assistant"],[data-role="assistant"],[data-testid="assistant-message"],main article,main > p')]
          .map(el=>el.innerText?.trim()||'').filter(t=>t.startsWith(a+'\n')||t.startsWith(a+' '));
        if(blocks.length===1){
          const v=blocks[0].slice(a.length).trim().replace(/\s*END[A-F0-9]{0,12}$/,'').trim();
          if(v&&v.length<=6000&&!v.includes(arg.code))return {waiting:true,preview:v}
        }
      }
      return {waiting:true}
    }
    if(spans.length!==1)return {error:'出现多份回复，请手动核对正文。'};
    const body=spans[0][1].trim();
    if (!body || body.length>6000 || body.includes(arg.code))return {error:'标记之间的内容不完整，请核对本次发言。'};
    // An SPA may assign a permanent URL to the new conversation after send.
    // Follow only this exact marked answer in the originating document.
    if(bound&&bound.token===arg.token&&bound.turn===arg.code&&bound.fresh){
      bound.owned=arg.code;
      if(bound.href!==location.href&&editable(bound.target)&&!visibleLogin())bound.href=location.href;
    }
    return {text:body};
  }
  if(visibleLogin())return {error:'请在官网完成登录或验证，进入聊天后再接入。'};
  function visibleLogin(){
    return [...document.querySelectorAll('input[type=password],input[type=email],input[autocomplete=one-time-code]')].some(visible);
  }
  const boxes=[...document.querySelectorAll('textarea,[contenteditable=true],[contenteditable=plaintext-only],[contenteditable=""]')]
    .filter(el=>editable(el)&& !el.parentElement?.isContentEditable);
  const strong=boxes.filter(el=>/muse|message|prompt|chat|composer|ask|消息|询问|发言|输入|聊天|提问/i.test(label(el)));
  const pick=strong.length===1 ? strong[0] : boxes.length===1?boxes[0]:null;
  const start=/^\/(?:chat\/?|new\/?|chat\/new\/?)?$/.test(location.pathname)&&!location.search&&!location.hash;
  const history=!!document.querySelector('article,[data-message-id],[data-message-author-role],[role=log] > *,[data-testid*=message-row],[data-testid*=conversation-turn],main [class*=message-row],main > p');
  const blocked=()=>[...document.querySelectorAll('input[type=tel],input[autocomplete=username],iframe[src*="challenge"],iframe[src*="captcha"],[role=dialog]')].some(x=>visible(x));
  const unique=pick&&strong.length===1&&boxes.length===1;
  const empty=()=>!(pick.isContentEditable?pick.innerText:pick.value).trim()&&![...document.querySelectorAll('input[type=file]')].some(x=>x.files.length);
  const fresh=!!(start&&unique&&!history&&!blocked()&&empty());
  if(action==='fresh'){
    // A duplicate URL is safe only for separate, verified new-chat editors.
    // A prepared editor is also checked against the full prompt before dispatch.
    if(unique&&!arg.sending&&!empty())return {error:'该账号网页有草稿或附件，已保留，请先核对。'};
    const ours=!!(bound&&bound.token===arg.token&&bound.fresh&&bound.href===location.href&&bound.target===pick);
    const owned=ours&&bound.owned&&document.body.innerText.includes('END'+bound.owned);
    return {ok:!!(fresh||!arg.joining&&start&&ours&&unique&&!blocked()&&(!history||owned)&&(arg.sending||empty()))};
  }
  if(action==='auto'){
    if(!pick||boxes.length!==1||strong.length!==1) return {error:'无法唯一识别聊天输入框。'};
    if(blocked())
      return {error:'请先在网页完成验证或关闭弹窗。'};
    if(!empty())
      return {error:'已保留网页草稿，请手动核对。'};
    if(location.origin!=='https://fixture.example'&&!fresh)
      return {error:'请核对聊天归属后手动接入。'};
    window[key]={target:pick,href:location.href,token:arg.token,fresh};
    return {ready:true};
  }
  if(action==='bind'){
    let target=boxes.find(el=>el===document.activeElement||el.contains(document.activeElement))||pick;
    if(!target) return {error:'点一下 Muse 的聊天输入框，再点「接入对话」。也可以使用手动模式。'};
    window[key]={target, href:location.href, token:arg.token,fresh};
    return {ready:true};
  }
  if(action==='ack'&&bound?.turn===arg.code&&bound.token===arg.token&&bound.href!==location.href)return {cleared:true};
  if(!bound||bound.token!==arg.token||bound.href!==location.href || !editable(bound.target))
    return {error:'聊天页发生变化，请打开此账号，点击输入框后重新接入。'};
  const el=bound.target;
  const value=()=> (el.isContentEditable ? el.innerText:el.value).replace(/[\u200B\uFEFF\r]/g,'').trim();
  if(action==='file'){
    if(value())return {error:'检测到网页草稿，未添加附件。'};
    const ext=arg.name.split('.').pop().toLowerCase();
    const mime=({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',txt:'text/plain',md:'text/markdown',csv:'text/csv'})[ext];
    const area=el.closest('form')||el.closest('main')||document;
    const inputs=[...area.querySelectorAll('input[type=file]')].filter(q=>!q.disabled&&!q.files.length&&!q.closest('nav,aside')&&!/avatar|profile|头像|封面/i.test(label(q))&&
      (!q.accept||q.accept.split(',').some(k=>[mime,mime.split('/')[0]+'/*','*/*','.'+ext].includes(k.trim().toLowerCase()))));
    if(!mime||inputs.length!==1)return {error:'未找到唯一可用的附件控件，请在官网手动上传并核对。'};
    const tray=new DataTransfer();
    tray.items.add(new File([Uint8Array.from(atob(arg.bytes),x=>x.charCodeAt(0))],arg.name,{type:mime}));
    inputs[0].files=tray.files;
    for(const evt of ['input','change'])inputs[0].dispatchEvent(new Event(evt,{bubbles:true}));
    return {attached:true};
  }
  if(action==='fileReady'){
    const found=document.body.innerText.includes(arg.prompt);
    const busy=[...document.querySelectorAll('[role=progressbar],progress,[aria-busy=true]')].some(x=>visible(x));
    return {ready:found&&!busy};
  }
  if(action==='check'||action==='fill'){
    if(value())return {error:'输入框有草稿，请先自行保存或清空。'};
    if(action==='check')return {ready:true};
    el.focus();
    if(el.tagName==='TEXTAREA'){
      const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
      set.call(el,arg.prompt);
      el.dispatchEvent(new InputEvent('input',{inputType:'insertText',data:arg.prompt,bubbles:true}));
    } else {
      if(!document.execCommand('insertText',false,arg.prompt))
        return {error:'网页没有接受文字，请切换手动接力。'};
    }
    return {filled:true};
  }
  if(action==='send'){
    const normalize=s=>s.replace(/\s+/gu,'');
    if(normalize(value())!==normalize(arg.prompt))return {error:'输入内容有变化，未点发送。请查看网页。'};
    bound.turn=arg.code;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const rect=el.getBoundingClientRect();
    const candidates=[...document.querySelectorAll('button,[role=button]')].filter(btn=>{
      if(!visible(btn,true)||btn.disabled||btn.getAttribute('aria-disabled')==='true')return false;
      const name=label(btn)+' '+btn.innerText.trim(), b=btn.getBoundingClientRect();
      return /(^|[\s_-])send($|[\s_-])|发送|送出|傳送|提交消息/i.test(name) &&
        !/email|mail|feedback|invite|code|voice|audio|邀请|邮件|验证码|语音|反馈/i.test(name) &&
        b.top<rect.bottom+145 && b.bottom>rect.top-60 && b.left>=rect.left-60 && b.left<=rect.right+190;
    });
    if(candidates.length===1){if(!side403ArmFirstSend(bound,arg))return {error:'无法安全捕获侧聊首次发言，未点击发送。'};candidates[0].click();side403AfterSend(bound);return {attempted:true};}
    if(candidates.length>1)return {error:'发送按钮不唯一，请在网页确认。'};
    el.focus();
    // One editor action only. Never retry if dispatch or acknowledgement is uncertain.
    if(!side403ArmFirstSend(bound,arg))return {error:'无法安全捕获侧聊首次发言，未点击发送。'};
    for(const t of ['keydown','keyup'])el.dispatchEvent(new KeyboardEvent(t,{bubbles:true,cancelable:true,key:'Enter',code:'Enter',keyCode:13,which:13}));
    side403AfterSend(bound);
    return {attempted:true};
  }
  if(action==='ack')return {cleared:!value()};
  return {error:'不支持的操作'};
}
