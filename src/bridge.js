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
    if(candidates.length===1){candidates[0].click();return {attempted:true};}
    if(candidates.length>1)return {error:'发送按钮不唯一，请在网页确认。'};
    el.focus();
    // One editor action only. Never retry if dispatch or acknowledgement is uncertain.
    for(const t of ['keydown','keyup'])el.dispatchEvent(new KeyboardEvent(t,{bubbles:true,cancelable:true,key:'Enter',code:'Enter',keyCode:13,which:13}));
    return {attempted:true};
  }
  if(action==='ack')return {cleared:!value()};
  return {error:'不支持的操作'};
}
