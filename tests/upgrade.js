async function upgradeChecks(){
 await home();
 const [a,b,d]=db.accounts.map(x=>x.id),c=direct(a);
 enter(c);await linkFixture(c,a);
 const p=message(c,'me','样例',{targets:[a],failed:true,status:'已中断，未重发',receipts:{[a]:{slot:a,code:'ABC000111222'}}});
 await call('batchFixture',{id:a,scene:'partial'});
 assert(!await findReplies(c,p)&&c.msgs.length===1,'no partial stored');
 await call('batchFixture',{id:a,scene:'late'});
 assert(await findReplies(c,p)===1&&c.msgs[1].text==='测试前半段'&&!await findReplies(c,p),'late read once');
 assert(await call('batchFixture',{id:a,scene:'check'})==='"0"','read cannot resend');
 diagnostics(c);await $('#recheck').onclick();assert(!JSON.stringify(diagnoseData(c)).includes(a)&&$('#exportDiag'),'report privacy');closePop();
 await sendText(c,'私聊验证');await idle(c);assert(c.msgs.at(-2).receipts[a].done,'receipt saved');
 await checkResources(a,b,d);
 await checkTransfer();
 endTest('PASS 2.2-3.0.0 encrypted handoff + mixed group + provider isolation, isolated delivery, loading, collaboration, topics, reading and PDF, DOCX, XLSX, TXT')
}
async function checkResources(a,b,d){
 const one=direct(a);
 await call('batchFixture',{id:a,scene:'live'});await sendText(one,'实时预览');
 for(let i=0;i<25&&!previews.size;i++)await sleep(45);
 assert(previews.size===1&&$('.liveText')?.textContent==='正在生成','marked live preview');await idle(one);assert(!previews.size,'preview cleared');
 db.prefs.light=true;db.prefs.pageCap=2;assert(favoriteIds().length===2&&favoriteIds()[0]===a,'priority load');
 await linkFixture(direct(b),b);direct(b).draft='留下';await trimPages(true);
 assert(opens.has(a)&&opens.has(b),'protect active and draft');
 direct(b).draft='';await trimPages(true);assert(!opens.has(b)&&linked.has(a),'trim');
 navigate('accounts');$('#scopeFilter').value='ready';filterResources();
 assert($$('[data-batch]').filter(x=>!x.closest('.record').hidden).length===1,'status filter');
 db.prefs.light=false;db.prefs.pageCap=0;
 await checkParallel(a,b,d)
}
async function checkParallel(a,b,d){
 const g=thread(true,[a,b],'协作样例');db.chats.unshift(g);enter(g);
 for(const id of g.ids){
  const k=slot(g,id);await openMember(g,id);await call('testTab',{id:k,path:'1',write:'1'});await call('bind',{id:k});await call('hide');
  await call('batchFixture',{id:k,scene:'live'})
 }
 g.kind='parallel';await sendText(g,'分支测试');
 for(let i=0;i<30&&previews.size<2;i++)await sleep(40);
 assert(previews.size===2,'two overlapping streams');await idle(g);
 assert(g.msgs.length===3&&g.msgs[0].status==='2 条回复','parallel done');
 await call('batchFixture',{id:slot(g,b),scene:'draft'});
 await sendText(g,'测试部分回复');await idle(g);
 assert(g.msgs.at(-2).partial&&g.msgs.at(-1).author===a,'other member can finish');
 await call('batchFixture',{id:slot(g,b),scene:'clear'});await call('bind',{id:slot(g,b)});
 g.kind='review';await sendText(g,'提案');await idle(g);
 assert(g.msgs.slice(-3).map(p=>p.stage).join()==='初稿,交叉评审,定稿','review stages');
 const fake={kind:'free',plan:[a,b,a],pos:1};
 advance(g,fake,{author:b,text:'好的',batch:'test'});
 assert(shortAck('收到！')&&!shortAck('收到，方案为 A'),'loop detection');
 await checkBoard(g,a,b,d)
}
async function checkBoard(g,a,b,d){
 g.kind='command';g.host=a;
 const ts=suggestTasks(g,'2|查证数字\n9|越界\n1|自己');assert(Object.keys(ts).join()===b,'roster guard');
 const n=g.msgs.length;
 await sendText(g,'主持分工');
 for(let i=0;i<140&&!$('#goPlan');i++)await sleep(50);
 assert($('#goPlan')&&g.msgs.length===n+2&&jobs.get(g.id).approval,'wait for user approval');
 $('[data-task-id]').value='给出反例';await $('#goPlan').onclick();await idle(g);
 assert(g.msgs.length===n+4&&g.msgs.at(-1).summary&&g.msgs.at(-2).author===b,'coordinator summary');
 taskBoard();assert($('.taskCard').textContent.includes('给出反例'),'board details');$('[data-return]').click();
 assert(current()===g,'return to conversation');
 await checkTopics(g,a,b,d)
}
async function checkTopics(g,a,b,d){
 const last=g.msgs.at(-1);messageOptions(g,last);$('#remember').click();
 $('#memoryBody').value='原群事实';await $('#saveMemory').onclick();g.draft='仅限原话题';g.quote='原引用';
 assert(memoryText(g).includes('原群事实')&&memoryText(direct(a))==='','local memory');
 topicsMenu(g);$('#topicTitle').value='新方向';await $('#createTopic').onclick();
 assert(!g.msgs.length&&!g.draft&&!g.quote&&!memoryText(g)&&g.ids.every(id=>g.slots[id]!==g.topics[0].slots[id]&&!linked.has(g.slots[id])),'empty topic');
 await switchTopic(g,g.topics[0]);assert(g.draft==='仅限原话题'&&g.quote&&memoryText(g)&&g.msgs.at(-1)===last,'topic return');
 assert(newTopic(g,'继续',true).knowledge!==g.knowledge,'independent memory');
 await checkReading(g,a,b,d)
}
async function checkReading(g,a,b,d){
 const html=richText('**粗体**\n<img onerror=alert(0)>\n|甲|乙|\n|---|---|\n|示例|3|\n\x60\x60\x60js\n1 < 2\n\x60\x60\x60');
 assert(html.includes('<table>')&&html.includes('<pre>')&&!html.includes('<img'),'safe markdown');
 db.prefs.dark=true;appearance();assert(db.prefs.dark===true&&!document.body.classList.contains('night'),'3.4 light display preserves old dark preference');
 for(const [ext,str] of [['txt','SampleText'],['docx','SampleWord'],['xlsx','B3=584'],['pdf','SamplePDF']]){
  const got=await call('docTest',{file:'sample.'+ext});assert(got.includes(str),'extract '+ext+' '+got.slice(0,60))
 }
 assert(isSecureContext&&crypto.subtle,'secure context for encrypted exchange');
 await checkProviders(g,a,b,d)
}
async function checkProviders(g,a,b,d){
 const id=uid();let refused=false;
 try{await call('providerChat',{id,prompt:'模拟'})}catch{refused=true}
 assert(refused,'unconfigured blocked');refused=false;
 try{await call('providerSave',{id,url:'http://example.invalid/v1/chat/completions',token:'dummy',model:'mock'})}catch{refused=true}
 assert(refused,'unencrypted blocked');
 navigate('accounts');$('#addProvider').click();
 $('#apiName').value='测试成员';$('#apiModel').value='fixture';$('#apiURL').value='https://example.invalid/v1/chat/completions';
 $('#apiKey').value='FAKE_TOKEN_FOR_OFFLINE_ONLY';await $('#apiSave').onclick();
 const m=db.accounts.at(-1);assert(m.provider&&!JSON.stringify(db).includes('FAKE_TOKEN_FOR_OFFLINE_ONLY'),'config separation');
 await loadProviders();assert(linked.has(m.id)&&batchTargets([m.id]).length===0,'isolated provider');
 const dm=direct(m.id);await sendText(dm,'接口测试');await idle(dm);
 assert(dm.msgs.at(-1).text==='模拟接口回复','external private text');
 const mixed=thread(true,[d,m.id],'混合群聊');mixed.kind='parallel';db.chats.unshift(mixed);enter(mixed);
 const k=slot(mixed,d);await openMember(mixed,d);await call('testTab',{id:k,path:'1',write:'1'});await call('bind',{id:k});await call('hide');
 await sendText(mixed,'独立答复');await idle(mixed);
 assert(mixed.msgs.length===3&&mixed.msgs.some(p=>p.author===m.id&&p.text==='模拟接口回复')&&mixed.msgs.some(p=>p.author===d),'mixed group');
 // Same isolated provider gate: cancellation and uncertain delivery must never
 // silently trigger another simulated submission.
 const before=await call('providerFixture',{decision:'cancel'});
 await sendText(mixed,'合成审批取消',{plan:[m.id,d],kind:'parallel'});await idle(mixed);
 const cancelled=mixed.msgs.findLast(p=>p.author==='me');
 const after=await call('providerFixture',{});
 assert(after.approvals===before.approvals+1&&after.submits===before.submits&&after.exact,'exact preview, cancel zero provider submissions');
 assert(cancelled.receipts[m.id].outcome==='not_sent'&&!deliveryUnknown(cancelled,m.id),'cancel explicitly not sent');
 await call('providerFixture',{decision:'unknown'});
 await sendText(mixed,'合成接口送达未知',{plan:[m.id,d],kind:'parallel'});await idle(mixed);
 const uncertain=mixed.msgs.findLast(p=>p.author==='me'),unknown=await call('providerFixture',{});
 assert(unknown.submits===after.submits+1&&unknown.exact&&uncertain.receipts[m.id].outcome==='unknown'&&deliveryUnknown(uncertain,m.id),'unknown receipt preserved; exactly one attempted submit');
 retryMissing(mixed,uncertain);
 assert(!$('[data-retry-id="'+m.id+'"]').checked&&!!$('#retryUnknownAck'),'unknown unchecked');
 $('[data-retry-id="'+m.id+'"]').click();await $('#confirmRetry').onclick();
 assert($('#err').textContent.includes('核对')&&(await call('providerFixture',{})).submits===unknown.submits,'unchecked acknowledgement prevents duplicate');
 closePop();
 const receiptCode=uncertain.receipts[m.id].code;
 retryMissing(mixed,uncertain);$('[data-retry-id="'+m.id+'"]').click();$('#retryUnknownAck').click();
 await $('#confirmRetry').onclick();await idle(mixed);
 assert(uncertain.receiptHistory[m.id].some(q=>q.code===receiptCode&&q.outcome==='unknown')&&uncertain.receipts[m.id].outcome==='received','explicit retry retains previous unknown receipt');

}
async function checkTransfer(){
 const c=current(),n=db.library.length;
 assert(db.prefs.dark===true&&!document.body.classList.contains('night')&&ui340LightSurface($('main')),'stored dark preference retains actual light chat surface');
 await sleep(120);await call('capture',{screen:'light-pref'});
 c.draft='PRIVATE_DRAFT';c.topics=[{msgs:[{text:'PRIVATE_ARCHIVE'}]}];
 const src=handoffText(c);assert(src.includes('独立答复')&&!src.includes('PRIVATE')&&!src.includes('接口测试')&&!src.includes('FAKE_TOKEN')&&!src.includes(c.ids[0]),'no extra transfer data');
 const pw='Testing-Handoff-2026';
 chatOptions(c);$('#handoff').click();$('#pass1').value=$('#pass2').value=pw;
 await $('#savePacket').onclick();const packet=await call('openTransfer');
 assert(packet.startsWith('MH01.')&&!packet.includes('独立答复'),'file envelope');
 assert(await call('testReader'),'standalone reader on local file');
 let rejected=false;
 try{await unpackText(packet.slice(0,60)+(packet[60]==='X'?'A':'X')+packet.slice(61),pw)}catch{rejected=true}
 assert(rejected,'corrupt file');
 await importHandoff();$('#readPass').value='wrong';await $('#unlockPacket').onclick();
 assert($('#err').textContent&&db.library.length===n,'wrong password blocked');
 $('#readPass').value=pw;await $('#unlockPacket').onclick();
 assert($('#docPreview').value===src,'same selected text');closePop();assert(db.library.length===n,'cancel import unchanged');
 await importHandoff();$('#readPass').value=pw;await $('#unlockPacket').onclick();await $('#keepDoc').onclick();
 assert(db.library.length===n+1&&db.library[0].text===src&&c.draft==='PRIVATE_DRAFT','explicit import only')
}
