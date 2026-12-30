'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const pending=new Map();
let sequence=0, mode='', linked=new Set(), docked='';
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
function call(op,args={}){
  return new Promise((resolve,reject)=>{
    const req=String(++sequence);
    pending.set(req,{resolve,reject});
    try{window.chrome.webview.postMessage({...args,req,op})}catch(e){pending.delete(req);reject(e)}
  });
}
window.chrome.webview.addEventListener('message',({data:m})=>{
  const p=pending.get(m.req);
  if(p){pending.delete(m.req);if(m.error)p.reject(Error(m.error));else p.resolve(m.answer);return}
  if(m.event==='quota343Progress'){if(typeof quota343Progress==='function')quota343Progress(m);return}
  if(m.event==='bind')linked.add(m.id);
  if(m.event==='unbind')linked.delete(m.id);
  if(m.event==='dock'){docked=m.id;if(typeof private402ObserveDock==='function')private402ObserveDock(m.id)}
  if(typeof onHost==='function')onHost(m);
  if(m.event==='bind'&&m.privateSessionCreated!==true&&typeof quota343Bind==='function')quota343Bind(m.id,!!m.automatic);
  if(m.event==='unbind'&&typeof quota344Unbind==='function')quota344Unbind(m.id);
});
function endTest(result){window.chrome.webview.postMessage({op:'done',result})}
async function launch(){
  try{
    mode=(await call('init')).mode;
    if(mode==='--storage301')return await storage301Checks();
    if(mode==='--runtime31')return await runtime31Checks();
    if(mode==='--product32')return await product32Checks();
    if(mode==='--product33')return await product33Checks();
    if(mode==='--ui340')return await ui340Checks();
    if(mode==='--ui341')return await ui341Checks();
    if(mode==='--ui3416')return await ui3416Checks();
    if(mode==='--shell400')return await shell400Checks();
    if(mode==='--accounts400')return await accounts400Checks();
    if(mode==='--workspace400')return await workspace400Checks();
    if(mode==='--settings400')return await settings400Checks();
    if(mode==='--sessions400')return await sessions400Checks();
    if(mode==='--quota341')return await quota341UiChecks();
    if(mode==='--quota342')return await quota342UiChecks();
    if(mode==='--quota343')return await quota343UiChecks();
    if(mode==='--quota344')return await quota344UiChecks();
 if(mode==='--quota345')return await quota345UiChecks();
 if(mode==='--quota346')return await quota346UiChecks();
 if(mode==='--quota347')return await quota347UiChecks();
 if(mode==='--official412')return await official412Checks();
 if(mode==='--official411')return await official411Checks();
 if(mode==='--official410')return await official410Checks();
 if(mode==='--direct404')return await direct404Checks();
 if(mode==='--side403')return await side403Checks();
 if(mode==='--private3415')return await private3415UiChecks();
 if(mode==='--private3415-storage')return await private3415StorageChecks();
    if(mode==='--smoke')return endTest('PASS local WebView2 initialized, RPC roundtrip');
    if(mode && mode!=='--ui')return await verify(mode);
    await home();
    if(mode==='--ui')await verify(mode);
  }catch(e){if(mode)endTest('FAIL '+(e.stack||e));else if(e.storageRecovery){await call('storageLoadRejected').catch(()=>{});await showStartupRecovery(e);}else document.body.innerText='启动失败，已保留原数据。请退出并重试，不要删除数据目录。'+e.message;}
}