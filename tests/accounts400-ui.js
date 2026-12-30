// Actual isolated 4.0 WebView fixture: 12 accounts / 20 conversations, no real accounts.
async function accounts400Checks(){
 await home();db.prefs.autoOpen=false;
 while(db.accounts.length<12)db.accounts.push(makeAccount(db.accounts.length));ensureDirect(db);
 const all=db.accounts.slice(0,12),[a,b,c,d]=all,provider=all[11];provider.provider=true;
 all.forEach((account,i)=>{account.name='合成账号 '+String(i+1).padStart(2,'0');account.note='';account.group='合成分组'});
 const mains=all.map(account=>direct(account.id));assert(mains.every(Boolean),'canonical mains');
 const children=[];
 for(let i=0;i<8;i++){const owner=all[i<2?0:i-1],child=newPrivateSession(owner.id,'独立对话 '+i);children.push(child);db.chats.push(child)}
 db.v=4;linked.clear();opens.clear();slots.clear();
 const bindFixture=(chat,k,id)=>{slots.set(k,{chat:chat.id,account:id,status:'已接入',used:Date.now()});linked.add(k);opens.add(k)};
 bindFixture(children[0],children[0].id,a.id);
 bindFixture(mains[1],b.id,b.id);bindFixture(children[2],children[2].id,b.id);
 slots.set(c.id,{chat:mains[2].id,account:c.id,status:'待登录或验证',used:Date.now()});opens.add(c.id);
 const before=JSON.stringify(db.chats.map(x=>({id:x.id,draft:x.draft,msgs:x.msgs,ids:x.ids,slots:x.slots})));
 const native=call,unexpected=[];
 const resize=async preset=>{await native('ui3416Resize',{preset});await sleep(200)};
 const shot=async screen=>{await sleep(100);await native('ui3416Capture',{screen})};
 const row=x=>$('[data-batch="'+x.id+'"]')?.closest('.record');
 const ids=()=>$$('.v4-account-row:not([hidden]) [data-batch]').map(x=>x.dataset.batch);
 const same=(x,y)=>JSON.stringify([...x].sort())===JSON.stringify([...y].sort());
 const select=async scope=>{const x=$('#scopeFilter');x.value=scope;x.dispatchEvent(new Event('change',{bubbles:true}));await sleep(50)};
 try{
  call=async(op,args={})=>{if(/^(open|prepare|autoBind|bind|privateSessionPrepare|privateSessionCommit|quota342Refresh|quota343Auto|quota342Read|page|send|providerChat|login)$/.test(op)){unexpected.push(op);throw Error('Actual external RPC forbidden: '+op)}return native(op,args)};
  await resize('review');navigate('accounts');await sleep(150);
  assert($$('.v4-account-row').length===12,'12 compact rows');assert(row(a).textContent.includes('聊天页可用')&&row(a).textContent.includes('主聊天 · 未接入')&&row(a).textContent.includes('独立对话 · 1/2'),'child-only attached split visible');
  assert(row(b).textContent.includes('主聊天 · 已接入')&&row(b).textContent.includes('独立对话 · 1/1'),'main and child independently verified');
  assert(row(c).textContent.includes('待登录/验证'),'explicit login challenge visible');
  assert(row(provider).querySelector('[data-batch]').hidden&&row(provider).querySelector('[data-batch]').disabled,'provider visible without batch controls');
  assert($('#counts').textContent.includes('主聊天已接入 1')&&$('#counts').textContent.includes('独立已接入 / 总数 2/8'),'overview counts independent private slots');
  const bounds=$('#main .cnt').getBoundingClientRect(),rs=$$('.v4-account-row').map(x=>x.getBoundingClientRect());
  const complete=rs.filter(r=>r.top>=bounds.top&&r.bottom<=bounds.bottom).length;
  assert(rs.every(r=>r.height<=86),'wide row dimensions compact '+rs.map(r=>r.height).join(','));
  assert(complete>=5,'five or more full accounts simultaneously visible '+JSON.stringify({complete,innerWidth,innerHeight,heights:rs.map(r=>r.height)}));
  await shot('accounts400-overview');
  row(d).querySelector('[data-batch]').click();await select('children');assert(same(ids(),[a.id,b.id]),'only accounts with independent linked slots');
  $('#pickAll').click();assert(same(accountBatchSelectedIds(),[a.id,b.id])&&row(d).querySelector('[data-batch]').checked,'hidden selection retained and excluded');
  await shot('accounts400-filtered');
  await select('login');assert(same(ids(),[c.id]),'login filter distinct from main status');
  await select('ready');assert(same(ids(),[b.id]),'main attached filter not broadened');
  await select('all');assert(same(ids(),all.map(x=>x.id)),'all restores every row');
  row(a).querySelector('[data-v4-main-chat]').click();await sleep(100);
  assert(current()===mains[0]&&!linked.has(a.id)&&linked.has(children[0].id),'merged contacts action navigates existing main without auto binding');
  navigate('accounts');await resize('390');await sleep(100);
  const narrow=$('.v4-account-row'),r=narrow.getBoundingClientRect(),area=$('#main .cnt').getBoundingClientRect();
  assert(r.left>=area.left-1&&r.right<=area.right+1&&narrow.scrollWidth<=narrow.clientWidth+1,'narrow account row no horizontal clipping');
  assert(narrow.querySelector('[data-v4-main-chat]')&&narrow.querySelector('[data-go]')&&narrow.querySelector('[data-delaccount]'),'narrow retains management controls');
  await shot('accounts400-narrow');
  assert(!unexpected.length&&before===JSON.stringify(db.chats.map(x=>({id:x.id,draft:x.draft,msgs:x.msgs,ids:x.ids,slots:x.slots}))),'all original synthetic history and drafts untouched; zero real request');
  // A genuinely empty account set shows one useful action, never a blocking guide.
  const previousAccounts=db.accounts,previousChats=db.chats,previousActive=activeId;
  try{db.accounts=[];db.chats=[];activeId='';navigate('accounts');assert($('.v4-empty-account')&&$('#newItem')?.textContent==='添加账号'&&!$('#scopeFilter')&&$('#addProvider'),'empty account surface honest and simple');navigate('inbox');assert($('.v4-empty-account')&&$('#newItem'),'empty inbox gives same primary action');}finally{db.accounts=previousAccounts;db.chats=previousChats;activeId=previousActive;}
  endTest('PASS 4.0 compact 12-account/20-conversation account workspace; '+complete+' full wide rows; truthful independent/main/login status; filters, hidden selection, main entry, narrow layout; zero network.');
 }finally{call=native}
}