// Storage-only synthetic checks; never open an account page.
async function storage301Checks(){
 const blocked=async(fn,label)=>{let failed=false;try{await fn()}catch{failed=true}assert(failed,label)};
 const fx=(action,extra={})=>call('storageFixture',{action,...extra});
 assert(await call('load')==='','new sandbox is empty');
 const original=migrate(null);
 const attachment=await fx('fixtureAttachment');original.files.push(attachment);
 const json=JSON.stringify(original);
 await call('save',{json});
 const key=await call('backupCreate');
 const preview=await call('backupPreview',{key});
 assert(key.endsWith('-m1')&&preview.manifest&&preview.json===json&&preview.attachments===1,'manifest round trip');
 const legacy=await fx('legacy');
 assert(!(await call('backupPreview',{key:legacy})).manifest,'legacy backup remains readable');
 const noManifest=await call('backupCreate');await fx('removeManifest',{key:noManifest});
 await blocked(()=>call('backupPreview',{key:noManifest}),'missing manifest rejected without downgrade');
 const badState=await call('backupCreate');await fx('corruptBackup',{key:badState});
 await blocked(()=>call('backupRead',{key:badState}),'damaged snapshot rejected');
 const noFile=await call('backupCreate');await fx('removeAttachment',{key:noFile});
 await blocked(()=>call('backupRead',{key:noFile}),'missing attachment rejected');
 const before=await fx('stateBytes');
 await blocked(()=>call('backupRestore',{key,recovery:'1',stamp:'not-the-preview'}),'stale preview rejected');
 assert(await fx('stateBytes')===before,'stale preview leaves state unchanged');
 await fx('deleteAttachment',{file:attachment.key});await fx('failNextCommit');
 await blocked(()=>call('backupRestore',{key,recovery:'1'}),'simulated commit failure');
 assert(await fx('stateBytes')===before&&!await fx('attachmentExists',{file:attachment.key}),'failure preserves state and removes only newly copied file');
 await call('backupRestore',{key,recovery:'1'});
 assert(await call('load')===json&&await fx('attachmentExists',{file:attachment.key}),'restore writes verified state and attachment');
 await fx('conflictAttachment');const conflictBefore=await fx('stateBytes');
 await blocked(()=>call('backupRestore',{key,recovery:'1'}),'existing differing attachment rejected');
 assert(await fx('stateBytes')===conflictBefore&&await fx('attachmentExists',{file:attachment.key}),'conflict leaves existing state and file');
 await fx('deleteAttachment',{file:attachment.key});
 await fx('corruptState');const broken=await fx('stateBytes');
 await blocked(()=>call('load'),'corrupt state does not become first run');
 await blocked(()=>call('save',{json}),'save after corrupt state blocked');
 assert(await fx('stateBytes')===broken,'corrupt state not overwritten');
 await call('backupRestore',{key,recovery:'1'});assert(await call('load')===json,'explicit startup recovery');
 for(const action of ['malformedState','nonObjectState']){
   await fx(action);const malformed=await fx('stateBytes');
   await blocked(()=>call('load'),'invalid JSON/shape blocked: '+action);
   await blocked(()=>call('save',{json}),'invalid JSON/shape save blocked: '+action);
   assert(await fx('stateBytes')===malformed,'malformed state unchanged');
   await call('backupRestore',{key,recovery:'1'});assert(await call('load')===json,'recover malformed state');
 }
 await call('storageLoadRejected');await blocked(()=>call('save',{json}),'UI schema failure latches native save');
 await call('backupRestore',{key,recovery:'1'});assert(await call('load')===json,'explicit recovery clears schema failure');
 await fx('missingState');
 await blocked(()=>call('load'),'missing state with existing data blocked');
 await blocked(()=>call('save',{json}),'save after missing state blocked');
 await call('backupRestore',{key,recovery:'1'});assert(await call('load')===json,'explicit missing-state recovery');
 endTest('PASS 3.0.1 storage manifest, legacy, corruption, missing state, conflict, interrupted commit, no account pages');
}