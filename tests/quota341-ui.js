// Standalone real Windows WebView2 quota view/storage fixture, no real account or external service.
async function quota341UiChecks(){
 const v=await call('init');assert(mode==='--quota341'&&v.version==='3.4.13','isolated quota GUI fixture/version');
 await home();await call('ui340Resize',{preset:'wide'});
 const [a,b]=db.accounts.map(x=>x.id),dm=direct(a);
 assert(a&&b&&dm,'synthetic users only');
 const shot=async screen=>{await sleep(230);await call('quota341Capture',{screen})};
 const native=call,forbidden=[];
 call=async(op,args={})=>{if(['providerChat','page','open','bind','login','checkReply','testTab'].includes(op))forbidden.push(op);return native(op,args)};
 try{
  navigate('accounts');const key='[data-quota341-key="'+a+'"]';
  assert($('#left '+key)?.dataset.quotaState==='unknown'&&$('#main '+key)?.dataset.quotaState==='unknown','old account unknown on both views');
  assert(!/%|记录 \d/.test($('#main '+key).textContent),'no invented amount or date');
  await shot('unknown');
  $('[data-go="'+dm.id+'"]').click();assert($('#quota341Panel')&&$('#quota341Edit'),'existing manage path exposes honest quota panel');
  assert($('#quota341Panel').textContent.includes('Usage'),'public official page guidance');
  await shot('detail');
  $('#quota341Edit').click();assert($('#popup').open&&!find(a).quota341,'opening editor does not create record');
  await shot('editor');
  $('#quota341Kind').value='remainingPct';$('#quota341Kind').dispatchEvent(new Event('change',{bubbles:true}));
  $('#quota341Period').value='week';
  await $('#quota341Save').onclick();assert($('#popup').open&&!find(a).quota341,'blank manual number rejects');
  $('#quota341Value').value='101';await $('#quota341Save').onclick();assert($('#popup').open&&!find(a).quota341,'invalid manual percent rejects');
  $('#quota341Value').value='25';await $('#quota341Save').onclick();
  const q=find(a).quota341;assert(!$('#popup').open&&q?.source==='manual'&&q.kind==='remainingPct'&&q.value===25&&q.period==='week','explicit manual record saved exactly');
  assert(!find(b).quota341,'independent account stays unknown');
  const saved=JSON.parse(await call('load'));
  assert(saved.accounts.find(x=>x.id===a)?.quota341?.value===25&&!saved.accounts.find(x=>x.id===b)?.quota341,'actual synthetic storage round trip exact selected ID');
  navigate('accounts');
  for(const prefix of ['#left ','#main ']){const n=$(prefix+key);assert(n?.dataset.quotaState==='manual'&&n.textContent.includes('25%')&&n.textContent.includes('手记')&&n.textContent.includes('记录 ')&&n.title.includes('非实时'),'visible manual amount/source/time on '+prefix)}
  await shot('manual');
  find(a).quota341={...q,resetAt:Date.now()-1};
  navigate('accounts');assert($('#main '+key).dataset.quotaState==='stale'&&!$('#main '+key).textContent.includes('100%')&&!$('#main '+key).textContent.includes('25%'),'expired quota shows only stale status instead of numeric balance');
  find(a).quota341={...q,at:Date.now()-86400001,resetAt:null};navigate('accounts');
  assert($('#left '+key).dataset.quotaState==='stale'&&$('#main '+key).dataset.quotaState==='stale','unreset 24h manual note expires');
  await shot('stale');
  find(a).quota341=q;
  const p={...makeAccount(db.accounts.length),name:'隔离外部接口',provider:true,quota341:q};db.accounts.push(p);ensureDirect(db);
  navigate('accounts');const ext=$('#main [data-quota341-key="'+p.id+'"]');
  assert(ext?.dataset.quotaState==='unknown'&&ext.textContent.includes('接口额度未知'),'external provider not conflated with Muse record');
  await shot('provider');
  await call('ui340Resize',{preset:'narrow'});await sleep(160);
  assert(document.documentElement.scrollWidth<=innerWidth+1,'narrow account workspace no horizontal overflow');
  const card=$('#main '+key);assert(card&&card.getBoundingClientRect().width>0&&card.scrollWidth<=card.clientWidth+3,'visible narrow quota text wraps');
  card.scrollIntoView({block:'center'});await sleep(100);
  const box=card.getBoundingClientRect();assert(box.top>=0&&box.bottom<=innerHeight,'narrow actual quota card scrolled visibly into viewport');
  await shot('narrow');
  $('[data-go="'+dm.id+'"]').click();$('#quota341Edit').click();
  const hit=el=>{const r=el.getBoundingClientRect(),target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&!!target&&(target===el||el.contains(target))};
  await sleep(240);
  assert($('#popup').open&&hit($('#quota341Save'))&&hit($('#dismiss')),'narrow actual quota editor save/cancel fully reachable');
  await shot('narrow-editor');
  const old=window.confirm;try{window.confirm=()=>true;await $('#quota341Clear').onclick()}finally{window.confirm=old}
  assert(!find(a).quota341&&!find(b).quota341,'clear removes only selected local manual note');
  assert(forbidden.length===0,'zero web/provider/send/bind calls in actual quota flow: '+forbidden.join(','));
 }finally{call=native}
 endTest('PASS quota341 local Windows WebView2: unknown on both views, visible manual value/source/record time, actual storage isolated by account, blank/invalid rejection, reset and 24h cache stale, provider distinct, narrow visible card and editor hit-tests, explicit clear, zero web/API/send calls; synthetic only');
}