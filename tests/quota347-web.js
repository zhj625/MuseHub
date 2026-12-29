function quota347WebFixture(scene,marker){
 document.querySelectorAll('[data-quota347-fixture]').forEach(e=>{try{if(e.open)e.close()}catch{}e.remove()});
 const button=document.createElement('button');button.id='quota347FixtureSettings';button.type='button';button.setAttribute('data-quota347-fixture','1');button.setAttribute('aria-label','设置');button.textContent='设置';button.style='position:fixed;left:12px;bottom:12px';document.body.append(button);
 const show=()=>{
  const d=document.createElement('dialog');d.setAttribute('data-quota347-fixture','1');d.setAttribute('aria-label','设置');d.style='padding:20px;width:320px;border:0';
  d.innerHTML='<div>设置</div><div><div>使用情况</div><div style="padding:10px"><div>免费版</div><div>周限额将于 12月16日 重置</div><div>已使用 '+(scene==='existing'?'11':'3')+'%</div><button>升级</button></div></div><button type="button" aria-label="关闭">关闭</button>';
  d.querySelector('[aria-label="关闭"]').onclick=()=>{d.close();d.remove()};document.body.append(d);d.showModal();
 };
 button.onclick=()=>{const id=scene==='wrong-action'?'b'.repeat(40):marker;
  // ONLY the isolated local fixture's synthetic ordinary action. Real production
  // never constructs or issues this request, nor reads a response body.
  fetch(scene==='wrong-route'?'https://fixture.example/quota347-unrelated':location.origin+location.pathname+location.search,{method:'POST',headers:{'Next-Action':id}}).then(r=>{if(r.ok)show()}).catch(()=>{});
 };
 window.__quota347FixtureLoaded=false;
 const script=document.createElement('script');script.setAttribute('data-quota347-fixture','1');script.src='https://fixture.example/_next/static/immutable/chunks/quota347-fixture.js';document.head.append(script);
 if(scene==='existing')show();
}