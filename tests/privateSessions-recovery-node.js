'use strict';
// Isolated in-memory regression through the actual release's modules and synthetic bridge.
// Optional argv[2]: independently retained previous src directory, for downgrade refusal.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Module=require('node:module');
const harnessPath=path.join(__dirname,'lean33-contracts-node.js');
const harnessText=fs.readFileSync(harnessPath,'utf8'),entry=harnessText.lastIndexOf('\n(async()=>{');
assert.ok(entry>0,'fixed fixture harness entry not found');
const isolated=new Module(harnessPath,module);isolated.filename=harnessPath;isolated.paths=module.paths;
isolated._compile(harnessText.slice(0,entry)+'\nmodule.exports={fixture,constants,plain,same};',harnessPath);
const {fixture,constants,plain,same}=isolated.exports;
const {A,B,DM_A,G,SA,SB}=constants,C1='C10000000001',C2='C10000000002';
const src=path.join(__dirname,'..','src');
function setup(){
 const f=fixture(src);Object.assign(f.context,{C1,C2});
 f.init({groupMembers:[A,B]});f.run("globalThis.backupBefore=structuredClone(db);globalThis.main=direct(A);main.draft='main draft';message(main,'me','main history');db.v=4;globalThis.one={...thread(false,[A],'Synthetic child one'),id:C1,privateSession:true,draft:'child one draft'};globalThis.two={...thread(false,[A],'Synthetic child two'),id:C2,privateSession:true,draft:'child two draft'};message(one,'me','child one history');message(two,'me','child two history');db.chats.push(one,two);for(const c of [one,two]){slots.set(c.id,{chat:c.id,account:A,status:'已接入',used:Date.now()});linked.add(c.id);opens.add(c.id)}");
 f.tabs.set(C1,A);f.tabs.set(C2,A);f.trace.length=0;return f
}
(async()=>{
 let f=setup(),r=f.run;
 const currentBefore=plain(r('db')),old=r('backupBefore');
 r('globalThis.restored=prepareBackupRestore(backupBefore,db)');
 assert.equal(r('restored.v'),4);same(r("restored.chats.find(c=>c.id===C1)"),currentBefore.chats.find(c=>c.id===C1));
 same(r("restored.chats.find(c=>c.id===C2)"),currentBefore.chats.find(c=>c.id===C2));
 same(r('db'),currentBefore,'preparing restore is read-only');
 // Same child identity but divergent content must fail closed, not replace draft/history.
 assert.throws(()=>r("globalThis.conflict=structuredClone(db);conflict.chats.find(c=>c.id===C1).draft='older';prepareBackupRestore(conflict,db)"),/冲突/);
 same(r('db'),currentBefore);
 assert.throws(()=>r("globalThis.conflict=structuredClone(db);conflict.chats.find(c=>c.id===C1).ids=[B];prepareBackupRestore(conflict,db)"),/冲突/);
 same(r('db'),currentBefore);
 assert.equal(r("migrate(JSON.parse(JSON.stringify(db))).chats.find(c=>c.id===C2).draft"),'child two draft');
 // Only the selected child is released/hidden. Main and sibling are untouched.
 const main=plain(r('main')),other=plain(r('two'));
 r("activeId=C1;db.last=C1;deleteConversation(one)");await f.click('confirmRemove');
 assert.equal(r('byId(C1).hidden'),true);assert.equal(r('byId(C1).msgs.length'),0);
 same(r('direct(A)'),main);same(r('byId(C2)'),other);
 same(f.releaseTrace().map(x=>x.args.id),[C1]);assert.equal(f.tabs.has(A),true);assert.equal(f.tabs.has(C2),true);
 assert.equal(f.sendTrace().length,0);
 // A failed account write leaves all records in place (released web pages may need reconnect).
 f=setup();r=f.run;
 const keep=plain(r('db'));f.state.failSave=true;
 r("deleteAccount(find(A))");await f.click('confirmRemove');same(r('db'),keep,'failed removal must preserve all child data');
 // Delete account archives main and both children; older backup can restore their original identities.
 f=setup();r=f.run;
 const originals=plain(r('[main,one,two]'));
 r("deleteAccount(find(A))");await f.click('confirmRemove');
 assert.equal(r('!!find(A)'),false);assert.equal(r('!!byId(C1)||!!byId(C2)'),false);
 same(r('db.removed[0].dm'),originals[0]);same(r('db.removed[0].privateSessions'),originals.slice(1));
 same(f.releaseTrace().map(x=>x.args.id).sort(),[A,C1,C2,SA,SB].sort());
 r('globalThis.fromOld=prepareBackupRestore(backupBefore,db)');
 assert.equal(r('fromOld.v'),4);
 same(r('fromOld.chats.find(c=>c.id===C1)'),originals[1]);same(r('fromOld.chats.find(c=>c.id===C2)'),originals[2]);
 assert.equal(r('fromOld.removed.some(e=>e.account.id===A)'),false);
 r('removedAccounts()');await f.click('restore'+A);
 assert.equal(r('direct(A).id'),DM_A);same(r('direct(A).msgs'),originals[0].msgs);
 assert.equal(r('direct(A).draft'),originals[0].draft);same(r('byId(C1)'),originals[1]);same(r('byId(C2)'),originals[2]);
 same(r('byId(G).ids'),[B],'restored account must not silently rejoin old group');
 assert.equal(r('db.v'),4);assert.equal(f.sendTrace().length,0);
 // New creation lock blocks restore/removal before touching records.
 f=setup();r=f.run;const untouched=plain(r('db'));
 r("globalThis.originalBusy=typeof privateSessionBusy==='function'?privateSessionBusy:null;privateSessionBusy=()=>true");
 assert.equal(r('restoreBusy()'),true);r('deleteAccount(find(A));deleteConversation(one)');
 same(r('db'),untouched);assert.equal(f.releaseTrace().length,0);
 // Previous program must reject v4 in its migration, not initialize fresh state.
 if(process.argv[2]){
  const oldMessages=path.join(path.resolve(process.argv[2]),'messages.js');
  const legacy=vm.createContext({structuredClone,uid:()=> 'F10000000001'});
  vm.runInContext(fs.readFileSync(oldMessages,'utf8'),legacy);
  legacy.input=untouched;
  assert.throws(()=>vm.runInContext('migrate(input)',legacy),/版本不兼容|保留原文件/);
 }
 console.log('PASS independent private sessions restore preserve, conflict closed, account archive/restore, selected child deletion, save failure rollback, pending guard, restart + legacy rejection (when baseline supplied)') 
})().catch(e=>{console.error(e);process.exitCode=1});
