// Pure synthetic compatibility checks. No account pages, host RPC or persistence.
async function product33CompatChecks(){
 await product32CompatChecks();
 const blocked=(fn,label)=>{let bad=false;try{fn()}catch{bad=true}assert(bad,label)};
 const counts={jobs:jobs.size,slots:slots.size,opens:opens.size};
 const liveDb=db,liveActive=activeId,liveScreen=screen,oldIdle=onDispatch31Idle,historyEnabled=history33Performance.enabled;
 const a=makeAccount(0),b=makeAccount(1),g=thread(true,[a.id,b.id],'合成历史');
 const data=migrate({v:2,accounts:[a,b],chats:[g]});
 try{
   db=data;activeId=g.id;screen='inbox';
   const c=db.chats.find(x=>x.id===g.id);
   const browser=adapter33Capabilities('browser-muse'),api=adapter33Capabilities('openai-compatible'),manual=adapter33Capabilities('manual');
   assert(browser.model==='unknown'&&browser.receipt==='turn-marker'&&browser.readBack==='verified-marker'&&browser.scheduled,'browser capability contract');
   assert(api.model==='configured-unverified'&&api.receipt==='response-body'&&api.readBack==='none'&&api.attachments==='none'&&!api.scheduled,'API capability contract');
   assert(manual.send==='manual'&&manual.receipt==='human-evidence'&&manual.readBack==='none'&&!manual.scheduled&&adapter33Capabilities('nonexistent').send==='none','manual and unsupported capability contract');
   let refused=false;
   try{await adapter33Transmit({},a.id,'synthetic',uid(),()=>{})}catch(e){refused=String(e.message).startsWith('[DISPATCH_NOT_SENT]')}
   assert(refused,'transport without scheduler grant fails closed');

   // Explicit structural export/import only, preserving local settings.
   const local={mode:'review',rounds:1,host:a.id,members:[a.id,b.id],assignments:[{accountId:a.id,role:'本机角色',brief:'SYNTH_LOCAL_PRIVATE'},{accountId:b.id,role:'成员角色',brief:''}]};
   const terms=[a.id,b.id,a.name,b.name];
   const portable=template33Export(local,[],terms),raw=JSON.stringify(portable);
   assert(portable.members.every(x=>!Object.keys(x).length)&&!raw.includes(a.id)&&!raw.includes(b.id)&&!raw.includes('SYNTH_LOCAL_PRIVATE'),'default portable structural allowlist');
   assert(JSON.stringify(template33Parse(raw,terms))===raw,'strict portable round trip');
   blocked(()=>template33Parse(JSON.stringify({...portable,credentials:'fake'}),terms),'unknown field refused');
   blocked(()=>template33Parse(raw.replace('"version":1','"version":1,"version":1'),terms),'duplicate field refused');
   blocked(()=>template33Parse(JSON.stringify({...portable,members:[{role:'合成',brief:'token: FAKE_TOKEN_FOR_TEST_ONLY'},{}]}),terms),'credential marker refused');
   blocked(()=>template33Parse(JSON.stringify({...portable,members:[{role:'合成',brief:'C:\\Synthetic\\private.txt'},{}]}),terms),'private path refused');
   blocked(()=>template33Parse(JSON.stringify({...portable,members:[{role:'合成\u200b隐藏'},{}]}),terms),'hidden control characters refused');
   blocked(()=>template33Export(local,[{includeRole:true,role:a.name}],terms),'known local account name refused in opted-in role');
   const withRole=template33Export(local,[{includeRole:true,role:'复核员'}],terms);
   c.roles[b.id]={role:'不变',brief:'不变职责'};c.shared='合成资料';
   const pre=JSON.stringify(c);
   blocked(()=>template33Plan(c,withRole,[a.id,b.id],false,[a.id,b.id],terms),'mapping requires confirmation');
   blocked(()=>template33Plan(c,withRole,[b.id,a.id],true,[a.id,b.id],terms),'mapping refuses reordered identity');
   blocked(()=>template33Plan(c,withRole,[a.id,a.id],true,[a.id,b.id],terms),'mapping refuses duplicate identity');
   const mapped=template33Plan(c,withRole,[a.id,b.id],true,[a.id,b.id],terms);
   assert(JSON.stringify(c)===pre&&mapped.kind==='review'&&mapped.roles[a.id].role==='复核员'&&mapped.roles[b.id].role==='不变','mapping plan pure and preserves unspecified role');

   // The same actual prompt implementation, with and without the local
   // render/prompt acceleration, must produce byte-identical output.
   const scopedOrigin={id:uid(),at:1,epoch:0,author:'me',text:'SYNTH_PRIVACY_HISTORY',project32HistoryRecipients:[a.id],targets:[a.id]};
   const scopedReply={id:uid(),at:2,epoch:0,author:a.id,name:a.name,text:'SYNTH_RESTRICTED_REPLY',batch:scopedOrigin.id,project32Audience:[a.id]};
   c.msgs=[scopedOrigin,scopedReply];
   for(let i=0;i<600;i++){
    const id=uid(),q={id,at:(i%20),epoch:i%19?0:1,author:'me',text:'合成提问'+i,targets:[a.id]};
    c.msgs.push(q,{id:uid(),at:i,epoch:q.epoch,author:a.id,name:a.name,text:'合成回答'+i,batch:id,replaced:i%23===0});
   }
   // Put protected history near the end so the ordinary 9k budget cannot
   // accidentally hide it from both implementations.
   c.msgs.splice(0,2);c.msgs.push(scopedOrigin,scopedReply);
   const promptOrigin={id:uid(),text:'合成精确比对',epoch:c.epoch},promptCode=uid();
   for(const [id,allowed] of [[a.id,[a.id]],[b.id,[b.id]],[a.id,[a.id,b.id]]]){
     const j={plan:[id],allowed,pos:0,kind:'only',origin:promptOrigin};
     history33Performance.enabled=false;const old=promptFor(c,j,promptCode);
     history33Performance.enabled=true;const next=promptFor(c,j,promptCode);
     assert(old===next,'optimized synthetic prompt equals legacy output exactly');
     assert(next.includes('SYNTH_PRIVACY_HISTORY')===(id===a.id&&allowed.length===1),'restricted history audience preserved');
   }
   const first={id:uid(),epoch:0,author:'me',text:'first'},duplicate={...first,text:'second'};
   c.msgs.unshift(first,duplicate);
   const ctx=history33Begin(c),lookup={batch:first.id,epoch:0};
   for(let i=0;i<4;i++)assert(history33FindOrigin(c,lookup,ctx)===null,'cold lookup uses legacy find');
   assert(history33FindOrigin(c,lookup,ctx)===first,'indexed lookup preserves first exact hit');
   c.msgs.push({id:uid(),epoch:0,text:'length changed'});
   assert(history33FindOrigin(c,lookup,ctx)===null,'stale index falls back');history33End(ctx);
   assert(history33FindOrigin(c,lookup,ctx)===null,'closed index falls back');
   const mockJobs=new Map([[c.id,{origin:scopedOrigin}]]),rows=[];
   for(const chat of [c])for(const m of chat.msgs)if(m.author==='me'&&m.targets?.length&&m.epoch===chat.epoch){const j=mockJobs.get(chat.id);rows.push({c:chat,p:m,j:j?.origin===m?j:null})}
   rows.sort((x,y)=>Number(!!y.j)-Number(!!x.j)||y.p.at-x.p.at);
   const optimized=history33TopTasks([c],mockJobs,50);
   // The original near-ordered fixture stays intact: the baseline heap must
   // match its full stable ordering, while the new natural-run detector must
   // defer to that exact legacy sort (actual taskBoard equivalence is tested separately).
   if(typeof history33NaturalOrder==='function')assert(optimized===null,'near ordered board uses legacy stable sort');
   else assert(optimized?.length===50&&optimized.every((v,i)=>v.c===rows[i].c&&v.p===rows[i].p&&v.j===rows[i].j),'top50 identical order, active and ties stable');
   // Keep the heap equality assertion on a genuinely shuffled data shape
   // with stable ties and a real active item; do not mutate original history.
   const randomChat={...c,msgs:c.msgs.map((m,i)=>({...m,at:i%8===0?42:(i*617)%997}))};
   const randomJobs=new Map([[randomChat.id,{origin:randomChat.msgs[c.msgs.indexOf(scopedOrigin)]}]]),randomRows=[];
   for(const m of randomChat.msgs)if(m.author==='me'&&m.targets?.length&&m.epoch===randomChat.epoch){const j=randomJobs.get(randomChat.id);randomRows.push({c:randomChat,p:m,j:j?.origin===m?j:null})}
   randomRows.sort((x,y)=>Number(!!y.j)-Number(!!x.j)||y.p.at-x.p.at);
   const randomOptimized=history33TopTasks([randomChat],randomJobs,50);
   assert(randomOptimized?.length===50&&randomOptimized.every((v,i)=>v.c===randomRows[i].c&&v.p===randomRows[i].p&&v.j===randomRows[i].j),'shuffled top50 identical order, active and ties stable');
   history33Performance.enabled=false;assert(history33TopTasks([c],mockJobs,50)===null&&history33TopTasks([randomChat],randomJobs,50)===null,'disabled board uses legacy sort');history33Performance.enabled=true;

   // 16/32 synthetic local scheduler actions (not pages and not network).
   // Suppress only the normal idle Host notification during this pure model
   // check; restore it before any actual fixture use.
   onDispatch31Idle=()=>{};
   for(const n of [16,32]){
     const start=dispatch33Stats();let active=0,max=0,done=0;
     const work=[];
     for(let i=0;i<n;i++){
       work.push(dispatch31('synthetic-account-'+i,'synthetic-slot-'+i,{},()=>true,async()=>{
         active++;max=Math.max(max,active);await sleep(5);active--;done++
       }))
     }
     const queued=dispatch33Stats();
     assert(queued.active===4&&queued.queued===n-4&&queued.waiting.capacity===n-4,'synthetic '+n+' load queue and capacity');
     await Promise.all(work);
     const end=dispatch33Stats();
     assert(done===n&&max===4&&end.active===0&&end.queued===0&&end.started-start.started===n&&end.settledOk-start.settledOk===n,'synthetic '+n+' all actions settle under cap');
     assert(end.timing.queue.samples>=n&&end.timing.total.samples>=n&&Number.isFinite(end.timing.queue.p95Ms)&&end.timing.active.p95Ms>=0,'synthetic '+n+' bounded local timing');
   }
   const host=resource33HostView({processCoverage:'host-only',webviews:4,hostWorkingSetBytes:123,browserWorkingSetBytes:99999,browserProcesses:5,account:'private'});
   assert(host.browserWorkingSetBytes===null&&host.hostWorkingSetBytes===123&&!Object.prototype.hasOwnProperty.call(host,'account'),'unknown browser resource is not estimated, identifiers removed');
 }finally{onDispatch31Idle=oldIdle;history33Performance.enabled=historyEnabled;db=liveDb;activeId=liveActive;screen=liveScreen}
 assert(jobs.size===counts.jobs&&slots.size===counts.slots&&opens.size===counts.opens&&!dispatch31Busy(),'pure checks did not create account pages or live tasks');
}
