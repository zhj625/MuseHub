function quota346WebsiteFixture(scene){
 const current=document.querySelector('[data-quota346-fixture]');
 const status=()=>({exists:!!current,menu:!!document.querySelector('[data-quota346-menu]'),dialog:!!document.querySelector('[data-quota346-dialog][open]'),opened:current?Number(current.dataset.opened||0):0,closed:current?Number(current.dataset.closed||0):0,clicked:current?Number(current.dataset.clicked||0):0});
 if(scene==='inspect')return status();
 if(current){document.querySelectorAll('[data-quota346-dialog]').forEach(x=>{try{x.close()}catch{}x.remove()});current.remove();}
 const shell=document.createElement('div');shell.setAttribute('data-quota346-fixture','1');shell.dataset.opened=shell.dataset.closed=shell.dataset.clicked='0';shell.style='position:fixed;left:14px;bottom:14px;z-index:12';document.body.append(shell);
 const trigger=document.createElement('button');trigger.type='button';trigger.setAttribute('aria-label','设置');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','menu');trigger.textContent='设置';trigger.style='font-size:16px;padding:8px';shell.append(trigger);
 const clearMenu=()=>{shell.querySelector('[data-quota346-menu]')?.remove();trigger.setAttribute('aria-expanded','false');};
 const show=(other=false,existing=false)=>{
  const dialog=document.createElement('dialog');dialog.setAttribute('data-quota346-dialog','1');dialog.setAttribute('aria-label',other?'其他弹窗':'设置');dialog.style='border:0;border-radius:10px;padding:20px;width:340px';
  dialog.innerHTML=other?'<h2>其他弹窗</h2><button aria-label="关闭">关闭</button>':'<div>设置</div><div><div>使用情况</div><div style="padding:12px;border:1px solid #bbb"><div>免费版</div><div>周限额将于 12月16日 重置</div><div>已使用 '+(existing?'11':'3')+'%</div><div aria-label="已使用和剩余">已使用和剩余</div><button>升级</button></div></div><button aria-label="关闭" type="button">关闭</button>';
  dialog.querySelector('[aria-label="关闭"]').onclick=()=>{shell.dataset.closed=String(Number(shell.dataset.closed)+1);dialog.close();dialog.remove();};
  if(scene==='close-missing')dialog.querySelector('[aria-label="关闭"]')?.remove();
  document.body.append(dialog);dialog.showModal();shell.dataset.opened=String(Number(shell.dataset.opened)+1);
 };
 const openMenu=()=>{
  const menu=document.createElement('div');menu.setAttribute('data-quota346-menu','1');menu.setAttribute('role','menu');menu.setAttribute('aria-label','设置');menu.style='position:absolute;bottom:44px;left:0;width:220px;background:white;padding:6px;z-index:13';
  const item=()=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.setAttribute('aria-label','设置（Ctrl + ,）');b.textContent='设置（Ctrl + ,）';b.style='padding:8px';b.onclick=()=>{shell.dataset.clicked=String(Number(shell.dataset.clicked)+1);clearMenu();if(scene==='navigate-attempt'){location.href='/chat.html?quota346blocked=1';return}if(scene==='slow')setTimeout(()=>{if(shell.isConnected)show()},1300);else show()};if(scene==='route-metadata')b.setAttribute('data-url','/settings');menu.append(b)};
  item();if(scene==='ambiguous')item();shell.append(menu);trigger.setAttribute('aria-expanded','true');
 };
 trigger.onclick=()=>{shell.dataset.clicked=String(Number(shell.dataset.clicked)+1);if(trigger.getAttribute('aria-expanded')==='true')clearMenu();else openMenu();};
 if(scene==='existing')show(false,true);if(scene==='foreign')show(true);if(scene==='generation'){const stop=document.createElement('button');stop.setAttribute('aria-label','停止生成');stop.textContent='停止生成';shell.append(stop);}
 return {ready:true};
}