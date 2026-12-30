const ids=['A00000000001','B00000000002','C00000000003'];
function assert(ok,msg){if(!ok)throw Error(msg)}
async function verify(which){
  if(which==='--upgrade')return upgradeChecks();
  if(which==='--batch')return testBatch();
  if(which==='--recovery'){
    for(const id of ids.slice(0,2)){
      await call('open',{id,name:id});
      assert(await call('recovered',{id}),'did not recover');
    }
    return endTest('PASS controlled interruption and blank document recovered without input');
  }
  if(which==='--login'){
    const people=[...ids,'D00000000004'];
    db=migrate({accounts:people.map((id,i)=>({...makeAccount(i),id})),history:[],library:[]});
    activeId=db.chats[0].id;navigate('inbox');
    const prepared=await startupPages();
    assert(prepared.peak<=3&&prepared.done===4&&!prepared.failed,'background open '+prepared.failed+' failures');
    assert(!docked&&!linked.size,'background must not take focus or bind a login page');
    const actual=[];
    for(const id of people.slice().reverse()){
      await call('open',{id,name:id});
      const r=await call('checkLogin',{id});
      assert(r.visible&&r.profile,'login page unavailable on '+id[0]+': '+JSON.stringify(r));
      actual.push(id[0]+' '+r.width+'x'+r.height);
    }
    return endTest('PASS official sign-in visible after background startup, four empty test profiles: '+actual.join(', '));
  }
  if(which==='--probe'){
    await call('open',{id:ids[0]});
    const info=await call('testTab',{id:ids[0]});
    return endTest((info.ready==='true'?'PASS ':'FAIL ')+JSON.stringify(info));
  }
  if(which==='--isolation'){
    for(const id of ids){
      await call('open',{id,name:id});
      await call('testTab',{id,write:'1'});
    }
    for(const id of ids){
      const answer=await call('testTab',{id});
      assert(answer.stored===id&&answer.cookie==='id='+id&&answer.chat,'isolation '+JSON.stringify(answer));
    }
    await call('release',{id:ids[0]});
    const check=await call('testTab',{id:ids[0]});
    assert(check.stored===ids[0]&&check.cookie==='id='+ids[0],'profile reopen with session');
    return endTest('PASS three independent profiles using the same test origin; storage + cookies + reopen');
  }
  await checkFeatures(which);
}
async function checkFeatures(which){
  if(which==='--ui'){
    await sleep(150);
    const art=el=>getComputedStyle(el).backgroundImage;
    const brand=art($('nav .logo'));
    assert(brand.includes('data:image/webp;base64,')&&!$('#i-logo'),'Muse branding');
    const mascot=new Image();
    mascot.src=brand.slice(5,-2);
    await mascot.decode();
    assert(mascot.naturalWidth===1600&&mascot.naturalHeight===1600,'full Muse source');
    const hasMuse=selector=>{
      const all=$$(selector);
      assert(all.length>0&&all.every(el=>art(el)===brand&&getComputedStyle(el).backgroundSize==='contain'),'full picture '+selector)
    };
    hasMuse('.face');
    await call('capture');
    assert(document.querySelectorAll('[data-nav]').length===6,'six destinations');
    assert(document.querySelectorAll('[data-thread]').length===3,'contacts');
    assert(document.documentElement.scrollWidth<=innerWidth,'width');
    const area=$('#draft');area.value='draft';area.oninput();
    enter(db.chats[1]);assert($('#draft').value==='','separate draft');
    enter(db.chats[0]);assert($('#draft').value==='draft','restore');
    const [a,b]=db.accounts;
    const group=thread(true,[a.id,b.id],'产品讨论群');
    db.chats.unshift(group);enter(group);
    message(group,'me','我们只有一周时间，先做哪一步？',{status:'2 条回复'});
    message(group,a.id,'先约 5 位潜在用户，把他们现在解决问题的过程记下来。',{name:a.name,role:a.role});
    message(group,b.id,'我建议再问一句，上一次遇到这个问题是什么时候？这样能判断需求有多频繁。',{name:b.name,role:b.role});
    group.unread=0;draw(group);await sleep(250);
    hasMuse('.groupFace');hasMuse('.self');hasMuse('.post .face');
    await call('capture',{screen:'chat'});
    assert($$('.bubble').length===3&&document.documentElement.scrollWidth<=innerWidth&&$('#list').scrollWidth<=$('#list').clientWidth,'group view');
    navigate('accounts');await sleep(200);await call('capture',{screen:'accounts'});
    hasMuse('.face');
    $('[data-delaccount]').click();await sleep(150);await call('capture',{screen:'remove'});
    assert(document.activeElement===$('#dismiss')&&$('#popup').textContent.includes('产品讨论群'),'focus on cancel and show impact');
    return endTest('PASS full Muse artwork, inbox, six destinations, switching private drafts and group view');
  }
  await home();await conversationTests();
}
async function idle(c){
 for(let i=0;i<240&&jobs.has(c.id);i++){let j=jobs.get(c.id);if(j.waiting)throw Error(j.error);await sleep(60)}
 assert(!jobs.has(c.id),'not finished');await sleep(50)
}
async function linkFixture(c,id){
 const k=slot(c,id);
 await openMember(c,id);
 await call('testTab',{id:k,write:'1'});
 await call('bind',{id:k});
 await call('hide');assert(linked.has(k),'link');
}
async function conversationTests(){
 const [a,b,d]=db.accounts.map(m=>m.id),one=direct(a),two=direct(b);
 await linkFixture(one,a);enter(one);
 $('#draft').value='private secret 1';$('#draft').oninput();await sendDraft(one);
 enter(two);await idle(one);
 assert(one.msgs.length===2&&two.msgs.length===0&&one.msgs[1].author===a,'private response isolation');
 assert(!promptFor(two,{plan:[b],pos:0,origin:{text:'2'}},uid()).includes('private secret'),'private context');
 if(typeof testGroups==='function')return testGroups(a,b,d);
 endTest('PASS native private send, reply after switching, no cross-conversation leakage');
}
async function testGroups(a,b,d){
  groupEditor();$('#gname').value='产品组';
  const rows=$$('[data-invite]');rows[0].click();rows[1].click();$('[data-name="'+a+'"]').value='群内产品经理';
  await $('#saveGroup').onclick();
  const g=current();assert(g.group&&g.ids.join()===a+','+b&&find(a).role!==member(g,a).role,'group membership and roles');
  const k=slot(g,a);
  await openMember(g,a);let check=await call('testTab',{id:k});
  assert(check.stored===a,'same account, separate view');
  let denied=false;try{await call('bind',{id:k})}catch(e){denied=e.message.includes('另一个会话')}
  assert(denied,'same page not re-used');
  await call('testTab',{id:k,path:'1'});await call('bind',{id:k});await call('hide');
  assert(linked.has(a)&&linked.has(k)&&k!==a,'separate bindings');
  if(typeof testRouting==='function')return testRouting(g,a,b,d);
  endTest('PASS DM, group creation, role independence, profile sharing, duplicate page blocked');
}
async function testRouting(g,a,b,d){
 await linkFixture(g,b);
 for(const k of ['smart','all','free','round']){
  g.kind=k;assert(route(g,'产品怎么推广').length===2,k)
 }
 g.kind='only';assert(route(g,'hello @Muse 02').join()===b,'exact @');
 g.kind='round';g.rounds=1;await sendText(g,'项目讨论');await idle(g);
 assert(g.msgs.at(-1).author===b&&g.msgs.at(-2).author===a,'A B');
 const asB=promptFor(g,{origin:g.msgs[0],plan:[b],pos:0},uid());
 assert(!asB.includes('private secret')&&asB.includes(g.msgs.at(-2).text),'group routing');
 const total=g.msgs.length;
 await sendText(g,'@Muse 02 你好');await idle(g);assert(g.msgs.length===total+2&&g.msgs.at(-1).author===b,'mention send');
 await sendText(g,'should stop');await endRun(g,'已停止');await sleep(250);assert(g.msgs.at(-1).author==='me','stop');
 if(typeof testActions==='function')return testActions(g,a,b,d);
 endTest('PASS private, group round, @, five modes, stop and thread history separation');
}
async function testActions(g,a,b,d){
 const one=direct(a);enter(one);
 const p=one.msgs[0],bot=one.msgs[1];
 messageOptions(one,p);$('#edit').click();$('#replacement').value='changed';await $('#applyEdit').onclick();assert(p.edited&&p.text==='changed','edited');
 messageOptions(one,bot);$('#quote').click();assert(one.quote.includes(bot.text),'quote');
 messageOptions(one,bot);await $('#redo').onclick();await idle(one);assert(bot.replaced,'regenerate');
 messageOptions(one,p);$('#forward').click();$('[data-to="'+direct(d).id+'"]').click();$('#forwardNote').value='note';await $('#forwardSend').onclick();
 const f=direct(d).msgs[0];assert(f.pending&&f.text.includes('changed')&&f.text.includes('note'),'defer');
 enter(direct(d));messageOptions(direct(d),f);$('#drop').click();await $('#yesDrop').onclick();assert(!direct(d).msgs.length,'remove');
 if(typeof testHistory==='function')return testHistory(g,a,b,d);
 endTest('PASS direct, group, edit, quote, regenerate, deferred forward, delete');
}
async function testHistory(g,a,b,d){
 const one=direct(a);enter(one);chatOptions(one);$('#pinChat').click();
 assert($('[data-thread]').dataset.thread===one.id,'pin');
 message(g,b,'background #282',{name:'Muse B'});update();assert(g.unread>0&&$('.badge'),'unread');
 $('#query').value='#282';$('#query').dispatchEvent(new Event('input'));assert($$('[data-thread]').length===1,'search');$('[data-thread]').click();assert(current()===g&&!g.unread,'mark read');
 assert(transcript(g).includes('#282')&&!transcript(g).includes('private secret'),'export scope');
 db.history.push({topic:'legacy',members:[find(a),find(b)],posts:[{id:a,text:'hello',name:'A'}]});
 archive();$('[data-arch]').click();await $('#resumeOld').onclick();
 assert(current().msgs.at(-1).text==='hello'&&db.history.length===1&&!jobs.size,'old chat');
 if(typeof testAdvanced==='function')return testAdvanced(g,a,b,d);
 endTest('PASS through history, pin, search, unread, read, transcript and preserve old discussion');
}
async function testAdvanced(g,a,b,d){
 enter(g);g.host=b;g.kind='lead';assert(route(g,'go').join() === [b,a,b].join(),'lead order');
 const j={origin:{id:'demo'},pos:0,kind:'lead',plan:[b,a,b],allowed:[a,b]};
 advance(g,j,{author:b,text:'结论\nDONE'});assert(j.plan.length===1,'done');
 await summarize(g);await idle(g);assert(g.msgs.at(-1).summary&&g.msgs.at(-1).author===b,'summary');
 g.kind='vote';await sendText(g,'投票');await idle(g);
 assert(g.msgs.at(-1).text.includes('投票结果'),'tally');
 g.kind='debate';assert(extraInstruction(g,{kind:g.kind,pos:0,plan:g.ids},{id:b}).includes('反方'),'debate');
 const t=direct(b);await sendText(t,'过期',{when:Date.now()-70000});await sleep(100);assert(t.msgs.at(-1).status.includes('过期'),'expired');
 const audio=await call('voiceTest');assert(audio.length>1000,'speech');
 if(typeof testFiles==='function')return testFiles(g,a,b,d);
 endTest('PASS messages and host, end condition, summary, vote, debate, expiry, offline speech');
}
async function testFiles(g,a,b,d){
 const f=await call('fixtureFile');
 assert(f.name==='unit-test.txt','attachment storage');
 const k=slot(g,b);await page(k,'check');const result=await call('attach',{id:k,...f});
 assert(result.attached&&(await page(k,'fileReady','',f.name)).ready,'file selected');
 enter(g);editMaterial();$('#libTitle').value='资料';$('#libText').value='测试引用';await $('#saveText').onclick();
 chooseMaterial(g);$('[data-text]').click();assert(g.draft.includes('测试引用'),'library');
 if(typeof testAccounts==='function')return testAccounts(g,a,b,d);
 endTest('PASS regression plus encrypted file, fixture upload field, text library into draft');
}
async function testAccounts(g,a,b,d){
 const id=direct(a).id;editAccount(find(a));$('#noteText').value='local only';$('#category').value='团队';await $('#keep').onclick();
 assert(find(a).note==='local only'&&direct(a).id===id&&find(a).group==='团队','preserve');
 enter(g);slots.get(a).used=0;await reclaim();
 assert(oneDraftGuard(),'quoted DM stays awake');
 function oneDraftGuard(){return direct(a).quote&&opens.has(a)}
 delete direct(a).quote;await reclaim();
 assert(!opens.has(a)&&opens.has(slot(g,a)),'idle account only');
 await openMember(direct(a),a);assert((await call('testTab',{id:a})).stored===a,'login data survived sleep');await call('hide');
 assert(db.stats[a]>=1,'stats');
 for(const n of ['accounts','people','groups','files']){navigate(n);assert($('.cnt'),'page '+n)}
 if(typeof testBackup==='function')return testBackup(g,a,b,d);
 endTest('PASS chat suite, notes, idle sleep and retained session storage, navigation, counts');
}
async function testBackup(g,a,b,d){
 navigate('settings');$('#enterMode').value='0';$('#enterMode').onchange({target:$('#enterMode')});
 const key=await makeBackup(),name=g.title;g.title='changed';
 const addition=makeAccount(17);db.accounts.push(addition);ensureDirect(db);direct(addition.id).draft='new draft';
 await previewBackup(key);
 assert($('#restoreNow')&&g.title==='changed','preview');await $('#restoreNow').onclick();
 assert(byId(g.id).title===name&&direct(addition.id).draft==='new draft'&&!linked.size,'restore');
 assert(!db.prefs.enter&&(await call('backupList')).length===2,'rollback');
 assert((await call('testTab',{id:a})).stored===a,'preserve browser');
 let blocked=false;try{await call('backupRead',{key:'../invalid'})}catch{blocked=true}assert(blocked,'invalid backup name');
 await testIsolation(byId(g.id),a,b,d);
 await testDeleteAccount(a,b);
 endTest('PASS integrated chat, multi-group, schedule, delete + restore account, preserved login, group guard, local chat removal, history and material removal');
}
async function testIsolation(g,a,b,d){
 enter(g);const one=direct(a);
 const h=thread(true,[a,d],'第二群');db.chats.unshift(h);
 assert(slot(h,a)!==slot(g,a)&&slot(h,a)!==a,'three distinct pages');
 for(const c of [one,g,h]){
   await openMember(c,a);await call('testTab',{id:slot(c,a),path:'1'});
   await call('bind',{id:slot(c,a)});await call('hide')
 }
 assert(linked.size===3,'same account in 3 chats');
 const lengths=[one.msgs.length,g.msgs.length,h.msgs.length];
 const actions=[sendText(one,'fixture DM'),sendText(g,'@Muse 01 fixture group 1'),sendText(h,'@Muse 01 fixture group 2')];
 assert((await Promise.all(actions)).every(Boolean),'accepted');
 await Promise.all([one,g,h].map(idle));
 for(const [i,c] of [one,g,h].entries()){
   assert(c.msgs.length===lengths[i]+2&&c.msgs.at(-1).author===a,'exact destination '+i)
 }
 const sample=promptFor(h,{plan:[a],pos:0,origin:{text:'test'}},uid());
 assert(!sample.includes('fixture DM')&&!sample.includes('fixture group 1')&&sample.includes('fixture group 2'),'no shared context');
 db.draft={topic:'old topic',shared:'old docs',tasks:{[a]:'old task'}};
 archive();$('#oldDraft').click();assert($('#popup').textContent.includes('old task')&&$('#popup').textContent.includes('old topic'),'legacy draft');closePop();
 assert(!route(h,'@Muse 02 是谁').length&&!route(h,'@Muse 012').length,'unknown user');
 h.kind='only';
 enter(one);forwardDialog(one,one.msgs.at(-1));$('[data-to="'+h.id+'"]').click();await $('#forwardSend').onclick();
 const pending=h.msgs.at(-1);
 assert(pending.pending&&!pending.targets.length&&!jobs.size,'no broadcast');
 enter(h);messageOptions(h,pending);await $('#resend').onclick();await $('#confirmRecipients').onclick();assert(!jobs.size,'empty recipients blocked');
 $('[data-pick="'+a+'"]').click();await $('#confirmRecipients').onclick();await idle(h);assert(pending.targets.join()===a&&h.msgs.at(-1).author===a,'forward one');
 h.mentions=[d];const opts={ignoreChips:true,when:Date.now()+260};
 const plan=route(h,'@Muse 01 ping',opts);assert(plan.join()===a,'scheduled target');
 await sendText(h,'@Muse 01 ping',{...opts,plan});assert(jobs.get(h.id).when,'timer');await idle(h);
 assert(h.msgs.at(-1).author===a,'timer delivered');
 enter(h);h.kind='round';h.mentions=[];h.manual=true;
 await sendText(h,'手动补充回归');
 const run=jobs.get(h.id);assert(run.waiting,'manual pause setup');
 run.paused=true;run.waiting=false;runPanel(h);
 $('#draft').value='补充一条约束';$('#draft').oninput();await $('#send').onclick();
 assert(h.msgs.at(-1).text==='补充一条约束'&&promptFor(h,run,uid()).includes('群主最新补充'),'interjection');
 await $('#pause').onclick();assert(run.waiting&&!run.paused,'continue');
 await endRun(h,'已停止');h.manual=false;
 const prev=slot(h,a);groupEditor(h);$('#gname').value='已经改名';
 $('[data-invite="'+d+'"]').click();$('[data-invite="'+b+'"]').click();
 await $('#saveGroup').onclick();
 assert(h.epoch===1&&h.ids.join()===a+','+b&&h.title==='已经改名','replace member');
 assert(!linked.has(prev)&&linked.has(slot(g,a))&&linked.has(a),'detach only changed group');
 assert(!promptFor(h,{plan:[a],pos:0,origin:{text:'test'}},uid()).includes('fixture group 2'),'new members see new segment');
 await write();const stored=migrate(JSON.parse(await call('load')));
 assert(stored.chats.find(c=>c.id===h.id).title===h.title&&stored.accounts.length===4,'persist');
}
async function testDeleteAccount(a,b){
 const m=find(a),other=direct(b),dm=direct(a),group=db.chats.find(c=>c.group&&c.ids.includes(a)&&c.ids.includes(b));
 const oldLength=dm.msgs.length;
 const before=await call('testTab',{id:a});
 assert(before.stored===a&&before.cookie==='id='+a,'before account removal: storage='+String(before.stored===a)+' cookie='+String(before.cookie==='id='+a));
 navigate('accounts');$('[data-delaccount="'+a+'"]').click();
 assert($('#confirmRemove')&&$('#popup').textContent.includes(group.title),'impact preview');
 $('#dismiss').click();assert(find(a)===m&&direct(a)===dm,'cancelled');
 manageAccount(m);$('#removeAccount').click();await $('#confirmRemove').onclick();
 assert(!find(a)&&!direct(a)&&!linked.has(a)&&direct(b)===other,'deleted scope');
 const state=migrate(JSON.parse(await call('load')));
 assert(state.removed.some(x=>x.account.id===a)&&!state.chats.some(c=>c.ids.includes(a)),'deleted persisted');
 const limited=byId(group.id);enter(limited);
 assert(lockedGroup(limited)&&$('#send').disabled&&!await sendText(limited,'blocked'),'small group blocked');
 navigate('accounts');$('#removed').click();await $('#restore'+a).onclick();
 assert(find(a)&&direct(a).id===dm.id&&direct(a).msgs.length===oldLength&&!limited.ids.includes(a),'restore original');
 await openMember(direct(a),a);
 const test=await call('testTab',{id:a});assert(test.stored===a&&test.cookie==='id='+a,'restore same profile: storage='+String(test.stored===a)+' cookie='+String(test.cookie==='id='+a));
 await call('hide');editAccount(find(a));assert($('#removeContact'),'editor remove');closePop();
 if(typeof testDeleteChats==='function')await testDeleteChats(a,b)
}
async function testDeleteChats(a,b){
 const dm=direct(a);enter(dm);
 const old=dm.msgs.length;
 $('[data-thread="'+dm.id+'"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 $('#quickDelete').click();$('#dismiss').click();assert(dm.msgs.length===old,'cancel private');
 jobs.set(dm.id,{phase:'test'});deleteConversation(dm);deleteAccount(find(a));assert(!$('#popup').open&&find(a),'busy guard');jobs.delete(dm.id);
 chatOptions(dm);$('#clearChat').click();await $('#confirmRemove').onclick();
 assert(!direct(a).msgs.length&&current()===direct(a)&&!direct(a).hidden,'clear only');
 const m=message(direct(a),'me','dummy');draw(direct(a));$('[data-msg="'+m.id+'"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 $('#drop').click();await $('#yesDrop').onclick();assert(!direct(a).msgs.length,'single right click delete');
 message(direct(a),'me','dummy2');chatOptions(direct(a));$('#deleteChat').click();await $('#confirmRemove').onclick();
 assert(!direct(a).msgs.length&&direct(a).hidden&&!$('[data-thread="'+dm.id+'"]')&&find(a),'remove DM not contact');
 navigate('people');assert(screen==='accounts','legacy Contacts redirects to unified accounts');$('[data-v4-main-chat="'+dm.id+'"]').click();assert(current().id===dm.id&&!direct(a).hidden,'new DM');
 const g=db.chats.find(c=>c.group);navigate('groups');
 $('[data-delgroup="'+g.id+'"]').click();await $('#confirmRemove').onclick();
 assert(!byId(g.id)&&find(a)&&find(b)&&!JSON.parse(await call('load')).chats.some(c=>c.id===g.id),'group gone');
 await openMember(direct(a),a);const state=await call('testTab',{id:a});
 assert(state.stored===a&&state.cookie==='id='+a,'login after chat delete');await call('hide');
 if(typeof testDeleteMaterial==='function')await testDeleteMaterial(a,b)
}
async function testDeleteMaterial(a,b){
 const history=db.history.length,groups=db.chats.filter(c=>c.group).length;
 archive();$('[data-arch]').click();$('#oldDelete').click();$('#dismiss').click();
 assert(db.history.length===history,'keep old if cancelled');
 archive();$('[data-arch]').click();$('#oldDelete').click();await $('#confirmRemove').onclick();
 assert(db.history.length===history-1&&groups===db.chats.filter(c=>c.group).length,'history scope');closePop();
 const savedFile=await call('fixtureFile');db.files.unshift(savedFile);
 const n=db.library.length;navigate('files');$('[data-note]').click();$('#fileDelete').click();await $('#confirmRemove').onclick();
 assert(n>0&&db.library.length===n-1,'delete note');
 direct(b).attachment=savedFile;$('[data-fid]').click();$('#fileDelete').click();await $('#confirmRemove').onclick();
 assert(!db.files.some(f=>f.key===savedFile.key)&&direct(b).attachment.key===savedFile.key,'file entry removed, references kept');
 const backup=await makeBackup();
 deleteAccount(find(a));await $('#confirmRemove').onclick();assert(!find(a),'removed again');
 await previewBackup(backup);await $('#restoreNow').onclick();
 assert(find(a)&&!db.removed.some(x=>x.account.id===a),'restored older backup no duplicate');
 const loaded=migrate(JSON.parse(await call('load')));assert(loaded.accounts.length===4,'valid after reload')
}
async function waitBatch(){
 for(let i=0;i<700&&batch;i++)await sleep(50);
 assert(!batch,'queue did not drain');return lastBatch
}
async function testBatch(){
 const initial=migrate(null);
 initial.accounts.push(makeAccount(4),makeAccount(5));ensureDirect(initial);initial.prefs.parallel=2;
 initial.last=initial.chats[3].id;initial.prefs.autoLink=false;
 await call('save',{json:JSON.stringify(initial)});await home();
 assert(batch&&batch.first===current().ids[0],'active first');
 pauseBatch();await sleep(500);assert(batch&&batch.paused&&batch.done<=2,'pause');
 pauseBatch();let b=await waitBatch();
 const info=await call('batchInfo');
 assert(b.peak===2&&b.done===5&&!b.failed&&info.count===5&&!info.visible&&!info.selected,'background '+JSON.stringify(info)+' failed '+b.failed);
 const probeId=db.accounts[0].id;
 const cold=await call('visibilityProbe',{id:probeId});
 await call('visibilityProbe',{id:probeId,scene:'fail'});
 await openMember(direct(probeId),probeId);await sleep(550);
 const hot=await call('visibilityProbe',{id:probeId});
 assert(directState(probeId)==='待接入'&&!failedPages().length,'manual recovery clears error');
 assert(cold.page.painted&&hot.page.shown&&hot.area==='editor','Cold='+JSON.stringify(cold)+' after manual='+JSON.stringify(hot));
 await call('hide');
 const all=batchTargets(db.accounts.map(a=>a.id));
 b=await startBatch(all);assert(b.skipped===5,'skip duplicates');
 const [a,u]=db.accounts.map(m=>m.id);
 await openMember(direct(a),a);
 for(const {k} of all.slice(1))await sleepSlot(k);
 db.prefs.parallel=1;
 const run=startBatch(all.slice(1));cancelBatch();await run;
 assert(lastBatch.done===1&&(await call('batchInfo')).selected===a,'cancel preserves foreground');
 db.prefs.autoOpen=false;lastBatch=null;startupPages();assert(!batch&&!lastBatch,'startup disabled');
 if(typeof batchExtras==='function')return batchExtras(all,a,u);
 endTest('PASS automatic startup, visible page priority, concurrency, pause, resume, skip, cancel and opt out')
}
async function batchExtras(all,a,u){
 await call('hide');await releaseAll(false);db.prefs.parallel=3;db.prefs.autoOpen=true;db.prefs.autoLink=true;
 await startupPages();
 assert(opens.size===5&&!linked.size,'startup opens five main pages without automatically binding');
 for(const {k} of all)await call('testFixtureBind',{id:k});
 assert(linked.size===5,'five main pages explicitly fixture-bound for legacy group tests');
 const g=thread(true,[a,u],'批量组');db.chats.push(g);
 const targets=batchTargets(g.ids,g);await startBatch(targets,{auto:true});
 assert(!linked.has(slot(g,a))&&linked.has(a),'blocked duplicate DM and group');
 const k=slot(g,a);await call('testTab',{id:k,path:'1'});
 await startBatch([targets[0]],{auto:true});
 assert(linked.has(k)&&linked.has(a),'bind unique group');
 await sleepSlot(u);await startBatch([all[1]]);
 const simulate=scene=>call('batchFixture',{id:u,scene});
 const rejectLegacyFixture=async(label)=>{let rejected=false;try{await call('testFixtureBind',{id:u,automatic:'1'})}catch{rejected=true}assert(rejected&&!linked.has(u),label)};
 await simulate('form');await startBatch([all[1]],{auto:true});
 await rejectLegacyFixture('login form cannot be bound');
 await simulate('clear');await simulate('draft');await startBatch([all[1]],{auto:true});
 await rejectLegacyFixture('website draft prevents fixture automatic proof');
 await simulate('fail');await retryFailures();
 await rejectLegacyFixture('retry still preserves website draft and main remains unbound');
 await simulate('clear');await simulate('fail');
 assert(failedPages().length===1,'failure detected');await retryFailures();
 assert(!linked.has(u)&&!failedPages().length&&lastBatch.total===1,'retry only failed main page; no implicit binding');
 await call('testFixtureBind',{id:u});assert(linked.has(u),'explicit manual main binding after retry');
 for(const t of all)assert(await call('batchFixture',{id:t.k,scene:'check'})==='"0"','no sends');
 await releaseAll(false);assert(!opens.size&&!linked.size&&db.accounts.length===5,'close all');
 await groupSendChecks(a,u);
 if(typeof testBatchUI==='function')return testBatchUI();
 endTest('PASS startup, queue, auto attach, login and draft guard, group isolation, retry, no sends and close all')
}
async function groupSendChecks(a,b){
 const g=thread(true,[a,b],'双人送达验证');db.chats.push(g);enter(g);
 const dm=batchTargets(g.ids),t=batchTargets(g.ids,g);
 const scene=(id,scene)=>call('batchFixture',{id,scene});
 const homeTabs=async list=>{
   await startBatch(list);
   for(const x of list)await scene(x.k,'home')
 };
 await homeTabs(dm);await startBatch(dm,{auto:true});
 assert(dm.every(x=>!linked.has(x.k)),'main pages stay unbound despite auto option');
 for(const x of dm)await call('testFixtureBind',{id:x.k});
 await homeTabs(t);
 assert(dm.every(x=>linked.has(x.k))&&t.every(x=>!linked.has(x.k)),'DM ready, group not ready');
 await scene(t[1].k,'form');
 g.mentions=[a,b];g.draft='测试两位成员';$('#draft').value=g.draft;
 await sendDraft(g);
 assert(!g.msgs.length&&g.draft&&g.mentions.length===2&&$('#popup').open&&$('#popup').textContent.includes('登录或验证'),'no partial dispatch when login required');
 assert(lastBatch.groupLinked===1&&progressLabel(lastBatch).includes('1/2'),'count attached members only');
 assert(await scene(t[0].k,'check')==='"0"','first member untouched');closePop();
 await scene(t[1].k,'clear');await scene(t[1].k,'draft');
 await sendDraft(g);assert(!g.msgs.length&&g.draft&&$('#popup').textContent.includes('草稿'),'draft blocked: '+connectionNote(g,b));closePop();
 await scene(t[1].k,'clear');await scene(t[1].k,'history');
 await sendDraft(g);assert(!g.msgs.length&&g.draft&&!linked.has(t[1].k),'existing conversation protected');closePop();
 await sleepSlot(t[1].k);await homeTabs([t[1]]);
 await sleepSlot(t[0].k);await homeTabs([t[0]]);
 for(const x of t)await call('testTab',{id:x.k,write:'1'});
 const sending=sendDraft(g);assert(!await sendText(g,'duplicate'),'blocked second click');await sending;
 assert(g.msgs.length>0,'dispatch failed: '+t.map(x=>connectionNote(g,x.id)).join('/'));
 await idle(g);
 assert(!g.draft&&g.msgs.length===3&&g.msgs[1].author===a&&g.msgs[2].author===b&&g.msgs[0].status==='2 条回复','two real fixture replies');
 for(const x of dm)assert(await scene(x.k,'check')==='"0"','DM never received group content');
 for(const x of t)assert(await scene(x.k,'check')==='"1"','one send per group member');
 await sendText(g,'后续消息',{plan:[b],kind:'only'});await idle(g);
 assert(g.msgs.length===5&&g.msgs.at(-1).author===b,'marked reply follows room assignment');
 if(typeof retryChecks==='function')await retryChecks(g,a,b,scene);
 await releaseAll(false);db.chats=db.chats.filter(c=>c!==g);activeId=direct(a).id;navigate('inbox')
}
async function testBatchUI(){
 navigate('settings');
 $('#autoOpen').click();$('#autoLink').click();$('#parallel').value='2';await $('#parallel').onchange({target:$('#parallel')});
 const prefs=JSON.parse(await call('load')).prefs;
 assert(!prefs.autoOpen&&!prefs.autoLink&&prefs.parallel===2,'persist startup prefs');
 navigate('inbox');$('#quickBatch').click();
 assert($$('[data-batch]').length===5&&$('#openPicks').disabled,'account management');
 $$('[data-batch]')[1].click();$$('[data-batch]')[3].click();await $('#openPicks').onclick();
 assert(opens.size===2&&!linked.size&&lastBatch.done===2,'selected open only');
 assert($('#linkDirect').textContent.includes('手动接入'),'main batch entry accurately says manual binding');
 await $('#linkDirect').onclick();assert(opens.size===5&&!linked.size&&statsNow().linked===0,'batch main entry opens without binding');
 for(const x of allDirect())await call('testFixtureBind',{id:x.k});
 assert(linked.size===5&&statsNow().linked===5,'legacy count uses explicit manually fixture-bound main pages');
 const u=db.accounts[2].id;
 await sleepSlot(u);await startBatch(batchTargets([u]));
 await call('batchFixture',{id:u,scene:'form'});await startBatch(batchTargets([u]),{auto:true});
 let rejected=false;try{await call('testFixtureBind',{id:u,automatic:'1'})}catch{rejected=true}
 assert(rejected&&!linked.has(u)&&statsNow().linked===4,'form cannot be attached, other four remain bound');
 await sleep(180);await call('capture',{screen:'batch'});
 assert(document.documentElement.scrollWidth<=innerWidth&&$('.cnt').scrollWidth<=$('.cnt').clientWidth+1,'fit');
 const g=db.chats.find(c=>c.group);enter(g);connectGroup(g);await $('#connectAllGroup').onclick();
 assert(lastBatch.total===2&&lastBatch.name==='群成员接入','group batch');closePop();
 await releaseAll(false);
 endTest('PASS DM isolation, clean tabs, history/login/draft guards, two group replies, identical answers, cancel, partial retry, zero replies, startup')
}
async function retryChecks(g,a,b,scene){
 const ka=slot(g,a),kb=slot(g,b);
 const times=async k=>Number(JSON.parse(await scene(k,'check')));
 const paused=sendText(g,'取消检查',{plan:[a,b]});await $('#cancelPrepare').onclick();
 assert(!await paused&&!jobs.size,'cancel preflight');
 await scene(ka,'same');await scene(kb,'same');
 await sendText(g,'两位同意吗',{kind:'only',plan:[a,b]});await idle(g);
 assert(g.msgs.at(-1).author===b&&g.msgs.at(-2).author===a&&g.msgs.at(-1).text===g.msgs.at(-2).text,'each matching reply has its own round code');
 const x=await times(ka),y=await times(kb);
 const original=message(g,'me','旧版未回复消息',{addressed:[find(a).name,find(b).name],targets:[a,b],status:'0 条回复'});
 g.draft='保留的新草稿';refresh(g);
 assert(!$('#timeline').textContent.includes('0 条回复')&&$('[data-retry]'),'old message has action');
 await call('capture',{screen:'chat'});
 $('[data-retry]').click();assert($$('[data-retry-id]').length===2,'both missing');
 $('#dismiss').click();assert(await times(ka)===x&&await times(kb)===y,'cancel never sends');
 $('[data-retry]').click();$('[data-retry-id="'+b+'"]').click();
 await $('#confirmRetry').onclick();await idle(g);
 assert(await times(ka)===x+1&&await times(kb)===y&&original.partial&&g.draft==='保留的新草稿','selected member only');
 assert(absentReplies(g,original).join()===b&&original.targets.length===2,'retain original targets');
 $('[data-retry]').click();assert($$('[data-retry-id]').length===1&&$('[data-retry-id]').dataset.retryId===b,'omit answered');
 await $('#confirmRetry').onclick();await idle(g);
 assert(await times(ka)===x+1&&await times(kb)===y+1&&original.status==='2 条回复'&&!$('[data-retry]')&&g.msgs.filter(m=>m.text===original.text).length===1,'no duplicates after retry');
 g.manual=true;await sendText(g,'手动跳过',{kind:'only',plan:[a,b]});await sleep(120);
 assert(!!$('#skip'),'manual wait');await $('#skip').onclick();await $('#skip').onclick();
 const zero=g.msgs.at(-1);
 assert(zero.failed&&zero.status==='未收到回复'&&absentReplies(g,zero).length===2&&$('#timeline').textContent.includes('跳过'),'all skipped fails');
 g.manual=false;g.epoch++;refresh(g);
 assert(!absentReplies(g,zero).length&&!$('[data-retry]'),'do not retry to new roster');g.epoch--;
 const pending=message(g,'me','不重发',{targets:[a,b],status:'等待回复'});
 const saved=migrate(db).chats.find(t=>t.id===g.id).msgs.at(-1);
 assert(saved.failed&&saved.status.includes('未重发')&&await times(ka)===x+1&&await times(kb)===y+1,'restart is silent')
}
