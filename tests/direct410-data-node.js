'use strict';
// Synthetic fixture only: no native browser, user account, network or filesystem writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const harnessPath=path.join(__dirname,'lean33-contracts-node.js');
const harnessText=fs.readFileSync(harnessPath,'utf8'),entry=harnessText.lastIndexOf('\n(async()=>{');
assert.ok(entry>0);
const isolated=new Module(harnessPath,module);isolated.filename=harnessPath;isolated.paths=module.paths;
isolated._compile(harnessText.slice(0,entry)+'\nmodule.exports={fixture,constants,plain,same};',harnessPath);
const {fixture,constants,plain,same}=isolated.exports;
const {A,B,C,G,G2}=constants;
const C1='C10000000001';
const src=path.join(__dirname,'..','src');
function setup(){
 const f=fixture(src);Object.assign(f.context,{C1});
 f.init({groupMembers:[A,B]});
 f.run("globalThis.main=direct(A);main.draft='fixture main draft';message(main,'me','fixture main local history');db.v=4;globalThis.child={...thread(false,[A],'Synthetic child'),id:C1,privateSession:true,draft:'fixture child draft'};message(child,'me','fixture child local history');db.chats.push(child);slots.set(C1,{chat:C1,account:A,status:'已接入',used:Date.now()});linked.add(C1);opens.add(C1);byId(G).draft='fixture group draft'");
 f.tabs.set(C1,A);f.directViews.set(A,'official synthetic A');f.directViews.set(B,'official synthetic B');f.trace.length=0;
 return f
}
(async()=>{
 let f=setup(),r=f.run;
 const original=plain(r('db')),profiles=[...f.profiles];
 // Merely round-tripping 4.1 persisted data does not change its version or legacy contents.
 r("globalThis.roundTrip=migrate(JSON.parse(JSON.stringify(db)))");
 same(r('roundTrip.chats'),original.chats);same(r('roundTrip.accounts'),original.accounts);assert.equal(r('roundTrip.v'),4);
 same(r('db'),original);
 assert.equal(f.trace.length,0);
 // Group/legacy child deletion must not touch direct view or official records/profiles.
 r("deleteConversation(child)");await f.click('confirmRemove');
 assert.equal(f.trace.filter(x=>x.op==='directRelease').length,0);
 assert.equal(f.directViews.has(A),true);assert.equal(f.directViews.has(B),true);
 same([...f.profiles],profiles);
 assert.equal(r("byId(C1).hidden"),true);
 same(r("direct(A)"),original.chats.find(c=>!c.group&&c.ids[0]===A&&c.privateSession!==true));
 // Explicit account deletion closes exactly its official view and no other account's.
 f=setup();r=f.run;
 const saved=[plain(r('main')),plain(r('child'))],otherGroup=plain(r('byId(G2)'));
 r("deleteAccount(find(A))");await f.click('confirmRemove');
 same(f.trace.filter(x=>x.op==='directRelease').map(x=>x.args),[{id:A}]);
 assert.equal(f.directViews.has(A),false);assert.equal(f.directViews.has(B),true);
 same([...f.profiles],profiles);
 same(r('db.removed[0].dm'),saved[0]);same(r('db.removed[0].privateSessions'),[saved[1]]);
 same(r('byId(G2)'),otherGroup);
 assert.equal(f.sendTrace().length,0);
 r("removedAccounts()");await f.click('restore'+A);
 same(r('direct(A)'),{...saved[0],hidden:false});same(r('byId(C1)'),saved[1]);
 same(r('byId(G).ids'),[B]);assert.equal(f.directViews.has(B),true);same([...f.profiles],profiles);
 assert.equal(f.trace.filter(x=>x.op==='directRelease').length,1);
 // Failed persistence rolls back all local data even when a transient direct controller closed.
 f=setup();r=f.run;const before=plain(r('db'));f.state.failSave=true;
 r("deleteAccount(find(A))");await f.click('confirmRemove');
 same(r('db'),before);same([...f.profiles],profiles);assert.equal(f.sendTrace().length,0);
 // Restore merge preserves legacy old child records and fails closed on conflicting identities.
 r("globalThis.older=structuredClone(db);older.chats=older.chats.filter(c=>c.id!==C1);older.v=3;globalThis.restored=prepareBackupRestore(older,db)");
 assert.equal(r('restored.v'),4);same(r("restored.chats.find(c=>c.id===C1)"),before.chats.find(c=>c.id===C1));same(r('db'),before);
 assert.throws(()=>r("globalThis.conflict=structuredClone(db);conflict.chats.find(c=>c.id===C1).draft='different';prepareBackupRestore(conflict,db)"),/冲突/);
 same(r('db'),before);
 // The exact previous 4.0.4 source can directly load 4.1 data (no migration/schema bump).
 if(process.argv[2]){
   const baseline=fixture(path.resolve(process.argv[2]));baseline.context.input=before;
   const reverted=baseline.run('migrate(input)');
   same(reverted.chats,before.chats);same(reverted.accounts,before.accounts);assert.equal(reverted.v,4);
   same(reverted.prefs,before.prefs);
   assert.equal(baseline.trace.length,0);
 }
 console.log('PASS direct official account cleanup; legacy record/child/draft persistence; unrelated view/profile isolation; save rollback; backup merge/conflict; 4.0.4 downgrade compatibility when baseline supplied');
})().catch(e=>{console.error(e);process.exitCode=1});