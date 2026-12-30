'use strict';
// Real modules, isolated in-memory fixtures. No host calls, official pages or user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const ctx=vm.createContext({crypto,structuredClone,assert,console,setTimeout,clearTimeout});
const run=s=>vm.runInContext(s,ctx);
run("const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(); function project32Migrate(){}; function update(){}; let failed=false,trace=[]; async function call(op,args){trace.push(op);if(op!=='save')throw Error('Unexpected RPC '+op);if(failed)throw Error('synthetic storage failure');return true}");
for(const f of ['messages','sessions40','backup'])run(fs.readFileSync('src/'+f+'.js','utf8'));
run(`
 notice=()=>{};
 const a=makeAccount(0),b=makeAccount(1);a.name=b.name='同名合成账号';a.group='Alpha Role';b.group='Beta Role';
 db=migrate({v:2,accounts:[a,b],chats:[]});assert.equal(db.v,2);assert.equal(db.prefs.sessionV4,undefined);
 const old=structuredClone(db),main=privateMain(db,a.id),peer=privateMain(db,b.id);
 const child=newPrivateSession(a.id,'独立合成对话'),sibling=newPrivateSession(a.id,'另一个合成对话');
 const group=thread(true,[a.id,b.id],'合成组');db.chats.push(child,sibling,group);db.v=4;
 main.draft='合成主草稿';main.msgs.push({id:uid(),author:'me',text:'原主历史',at:1,epoch:0});
 child.draft='合成独立草稿';child.quote='原引用';child.attachment={name:'合成附件'}; child.msgs.push({id:uid(),author:'me',text:'独特检索词 CHILD',at:2,epoch:0});child.when=2;
 peer.draft='同名账号独立草稿'; sibling.when=3;group.when=5;
 const fixed=JSON.stringify([main,child,sibling,peer,group]);
 const exactIds=()=>assert.equal(JSON.stringify([main,child,sibling,peer,group]),fixed);
 const sort=xs=>[...xs].sort();
 const visible=(q='',view='active')=>v4SessionVisibleRows(db.chats,q,db,view);
 function checkSearch(q,view,expected){assert.deepEqual(sort(visible(q,view).map(c=>c.id)),sort(expected.map(c=>c.id)))}
 const grouped=v4SessionGrouped(visible(),db);assert.equal(grouped.length,3);assert.equal(grouped.filter(g=>g.account).length,2);
 assert.deepEqual(grouped.find(g=>g.account?.id===a.id).rows,[main,sibling,child]);
 const key='account:'+a.id;assert.equal(v4SessionExpanded({key},''),true);v4SessionToggleFold(key);assert.equal(v4SessionExpanded({key},''),false);assert.equal(v4SessionExpanded({key},'query'),true);
 const namesafe=structuredClone(db);v4SessionPut(db,child,{alias:'  研究计划  ',archived:true});assert.equal(child.title,'独立合成对话');assert.equal(nameOf(child),'同名合成账号 · 研究计划');
 checkSearch('研究计划','archived',[child]);checkSearch('child','archived',[child]);checkSearch('独立合成对话','archived',[child]);
 checkSearch('研究计划','active',[]);checkSearch('alpha role','active',[main,sibling]);
 exactIds();assert.equal(privateSlot(main,a.id),a.id);assert.equal(privateSlot(child,a.id),child.id);
 v4SessionReveal(child);assert.equal(v4SessionView,'archived');assert(v4SessionExpanded({key},''));
 const restarted=migrate(JSON.parse(JSON.stringify(db)));assert(v4SessionArchived(restarted.chats.find(c=>c.id===child.id),restarted));
 assert.equal(v4SessionAlias(restarted.chats.find(c=>c.id===child.id),restarted),'研究计划');assert.equal(restarted.v,4);
 const fromOld=prepareBackupRestore(old,db);assert.equal(fromOld.v,4);
 const restoredChild=fromOld.chats.find(c=>c.id===child.id);
 assert.equal(JSON.stringify(restoredChild),JSON.stringify(child));assert(v4SessionArchived(restoredChild,fromOld));assert.equal(v4SessionAlias(restoredChild,fromOld),'研究计划');
 assert.throws(()=>migrate({...db,prefs:{...db.prefs,sessionV4:{version:2,entries:{}}}}),/不兼容/);
 const mismatch=structuredClone(db);mismatch.prefs.sessionV4.entries[child.id].owner=b.id;assert.throws(()=>migrate(mismatch),/归属异常/);
 const duplicate=structuredClone(db);duplicate.chats.push(structuredClone(duplicate.chats.find(c=>c.id===main.id)));migrate(duplicate);
 v4SessionPut(db,main,{alias:'本地名称'});const duplicateWithMeta=structuredClone(db);duplicateWithMeta.chats.push(structuredClone(duplicateWithMeta.chats.find(c=>c.id===main.id)));assert.throws(()=>migrate(duplicateWithMeta),/归属异常/);
 const duplicateLive=structuredClone(db),dupMain=duplicateLive.chats.find(c=>c.id===main.id);duplicateLive.chats.push(structuredClone(dupMain));assert.throws(()=>v4SessionPut(duplicateLive,dupMain,{alias:'collision'}),/会话已变更/);
 const former=structuredClone(db),restored=structuredClone(db);former.chats=former.chats.filter(c=>c.id!==group.id);former.prefs.sessionV4.entries[group.id]={kind:'group',owner:'',alias:'orphan',archived:true};v4SessionMerge(restored,former);assert(!v4SessionArchived(restored.chats.find(c=>c.id===group.id),restored));
 assert.throws(()=>v4SessionPut(db,child,{alias:'x'.repeat(49)}),/名称/);
 assert.throws(()=>v4SessionPut(db,child,{alias:'a\\nb'}),/名称/);
 assert.throws(()=>v4SessionPut(db,structuredClone(child),{alias:'wrong'}),/会话已变更/);
 const archivedSnapshot=structuredClone(db);
 v4SessionPut(db,child,{alias:'',archived:false});
 assert.equal(v4SessionDisplayName(child),'同名合成账号 · 独立合成对话');assert(!v4SessionArchived(child));
 const merge=prepareBackupRestore(archivedSnapshot,db);const mergedChild=merge.chats.find(c=>c.id===child.id);assert(!v4SessionArchived(mergedChild,merge));assert.equal(v4SessionAlias(mergedChild,merge),'');
 exactIds();
 // Legacy hidden/deleted local entries must not become recoverable through this new archive view.
 sibling.hidden=true;assert(!visible().includes(sibling));assert(!visible('','archived').includes(sibling));sibling.hidden=false;
 v4SessionPut(db,child,{alias:'保留子会话',archived:true});
 const binState=structuredClone(db);binState.chats=binState.chats.filter(c=>c!==null&&!(c.ids.length===1&&c.ids[0]===a.id));binState.chats=binState.chats.filter(c=>!c.group);binState.accounts=binState.accounts.filter(x=>x.id!==a.id);binState.removed=[{account:structuredClone(a),dm:structuredClone(main),privateSessions:[structuredClone(child),structuredClone(sibling)]}];
 const binMigrated=migrate(binState),binChild=binMigrated.removed[0].privateSessions[0];assert.equal(v4SessionAlias(binChild,binMigrated),'保留子会话');assert(v4SessionArchived(binChild,binMigrated));
`);
(async()=>{
 await run(`(async()=>{
  const saved=JSON.stringify(db),traceBefore=trace.length;failed=true;
  await assert.rejects(()=>v4SessionChange(child,{alias:'写入失败',archived:false,pinned:true}),/storage failure/);
  assert.equal(JSON.stringify(db),saved);assert.equal(trace.length,traceBefore+1);failed=false;
  jobs.set(child.id,{});await assert.rejects(()=>v4SessionChange(child,{archived:true}),/任务/);jobs.delete(child.id);
  assert.equal(await v4SessionChange(child,{alias:'新名称',archived:false,pinned:true}),true);
  assert.equal(child.title,'独立合成对话');assert.equal(child.draft,'合成独立草稿');assert.equal(child.msgs[0].text,'独特检索词 CHILD');
  assert.equal(v4SessionView,'active');assert.equal(v4SessionAlias(child),'新名称');assert(!v4SessionArchived(child));assert(child.pinned);
  assert.equal(v4SessionGrouped(visible())[0].account.id,a.id);
  assert(trace.every(op=>op==='save'));assert(!v4SessionEditBusy);
  const goodUpdate=update;update=()=>{throw Error('synthetic renderer failure')};
  await assert.rejects(()=>v4SessionChange(child,{alias:'已经保存'}),/renderer failure/);assert.equal(v4SessionAlias(child),'已经保存');assert(!v4SessionEditBusy);update=goodUpdate;
 })()`);
 console.log('PASS sessions40 local grouping, identical-account isolation, alias/search, reversible archive, fold/reveal, v2-v4 migration, old/current backup merge, removed-account preservation, save rollback and busy guard; zero external RPC')
})().catch(e=>{console.error(e);process.exitCode=1});
