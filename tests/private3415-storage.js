// Native storage-only synthetic fixture. No official pages, native WebViews, or real account.
async function private3415StorageChecks(){
 const blocked=async(fn,label)=>{
  let failed=false;try{await fn()}catch(e){failed=true}
  assert(failed,label)
 };
 const bytes=()=>call('storageFixture',{action:'stateBytes'});
 assert(await call('load')==='','independent empty synthetic storage sandbox');
 const prior=migrate(null);prior.v=3;
 const owner=prior.accounts[0].id,main=privateMain(prior,owner);
 main.draft='synthetic main draft before upgrade';
 main.msgs.push({id:'AB1000000001',at:1,author:'me',text:'synthetic main history',epoch:main.epoch});
 const oldJson=JSON.stringify(prior);
 await call('save',{json:oldJson});
 const oldKey=await call('backupCreate'),oldPreview=await call('backupPreview',{key:oldKey});
 assert(oldPreview.json===oldJson,'verified preupgrade synthetic backup');
 const next=structuredClone(prior);
 const child=newPrivateSession(owner,'合成独立私聊',next);
 child.draft='synthetic child draft';child.msgs.push({id:'AB1000000002',at:2,author:'me',text:'synthetic child history',epoch:child.epoch});
 next.chats.push(child);next.v=4;
 const validated=migrate(next);
 assert(validated.v===4&&privateMain(validated,owner).id===main.id&&privateSessions(validated,owner).some(c=>c.id===child.id),'v4 independent identity');
 const v4Json=JSON.stringify(validated);
 await call('save',{json:v4Json});
 const v4Key=await call('backupCreate'),v4Preview=await call('backupPreview',{key:v4Key});
 assert(v4Preview.json===v4Json&&v4Preview.manifest,'verified v4 backup');
 const exact=await bytes();
 assert(typeof exact==='string'&&exact.length>0,'synthetic encrypted state bytes available');
 await blocked(()=>call('save',{json:oldJson}),'native normal save cannot downgrade v4 to v3');
 assert(await bytes()===exact&&await call('load')===v4Json,'rejected downgraded save changes neither ciphertext nor plaintext');
 await blocked(()=>call('backupRestore',{key:oldKey,json:oldJson,stamp:oldPreview.stamp}),'native normal restore cannot downgrade v4');
 assert(await bytes()===exact,'rejected normal downgrade restore leaves ciphertext identical');
 await blocked(()=>call('backupRestore',{key:oldKey,recovery:'1',stamp:oldPreview.stamp}),'native explicit startup recovery cannot downgrade readable v4');
 assert(await bytes()===exact&&await call('load')===v4Json,'rejected startup recovery leaves original exact');
 const unknown=structuredClone(validated);unknown.v=5;
 await blocked(()=>call('save',{json:JSON.stringify(unknown)}),'future v5 unsupported');
 assert(await bytes()===exact,'future-version rejection preserves exact ciphertext');
 // Normal restore of an older backup uses the compatible merge, preserving the new child.
 const merged=prepareBackupRestore(JSON.parse(oldPreview.json),validated);
 const savedChild=merged.chats.find(c=>c.id===child.id);
 assert(merged.v===4&&savedChild?.draft===child.draft&&savedChild.msgs[0].text===child.msgs[0].text,'older backup merge preserves independent child');
 assert(privateMain(merged,owner).draft===main.draft,'main draft remains distinct from child draft');
 await call('backupRestore',{key:oldKey,json:JSON.stringify(merged),stamp:oldPreview.stamp});
 const mergedRead=migrate(JSON.parse(await call('load')));
 assert(mergedRead.v===4&&mergedRead.chats.find(c=>c.id===child.id)?.draft===child.draft,'merged restore persisted in native storage');
 // Schema rejection blocks subsequent ordinary writes until an explicitly verified compatible backup restores.
 await call('storageLoadRejected');
 const rejected=await bytes();
 await blocked(()=>call('save',{json:v4Json}),'schema rejection still latches native save');
 assert(await bytes()===rejected,'schema-rejected save keeps encrypted state');
 await call('backupRestore',{key:v4Key,recovery:'1',stamp:v4Preview.stamp});
 assert(await call('load')===v4Json,'complete verified v4 recovery succeeds and clears rejection');
 const final=migrate(JSON.parse(await call('load')));
 assert(privateMain(final,owner).draft===main.draft&&privateSessions(final,owner).find(c=>c.id===child.id)?.draft===child.draft,'main and child identities/drafts survive persistence and recovery');
 return endTest('PASS native v4 independent storage, exact ciphertext unchanged on old normal/exact recovery/future/schema rejection, compatible v4 restore, independent child draft/history preserved')
}
