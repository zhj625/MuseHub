// 4.0 chat workspace. Presentation only: the original verified controls are
// moved, not cloned or replaced. Their IDs, callbacks, disabled state and
// account/permission semantics remain identical.
let workspace40ChatId='',workspace40Details=false,workspace40Installed=false;
function workspace40Button(id,label,glyph){
 const b=document.createElement('button');b.type='button';b.id=id;b.className='plain';
 b.setAttribute('aria-label',label);b.title=label;
 if(glyph)b.innerHTML=icon(glyph);
 if(id!=='workspace40MoreToggle'&&id!=='workspace40ToolsToggle'&&id!=='workspace40DetailsClose'){
   const s=document.createElement('span');s.textContent=label;b.append(s)
 }
 return b
}
function workspace40MenuClose(menu,restore=false){
 if(!menu||menu.hidden)return false;
 menu.hidden=true;
 const trigger=document.getElementById(menu.dataset.workspace40Trigger);
 trigger?.setAttribute('aria-expanded','false');
 if(restore&&trigger?.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});
 return true
}
function workspace40MenuCloseAll(except=null){
 for(const menu of $$('.workspace40-menu:not([hidden])'))if(menu!==except)workspace40MenuClose(menu)
}
function workspace40MenuControls(menu){
 return [...menu.querySelectorAll('button')].filter(b=>!b.disabled&&!b.hidden&&b.getClientRects().length)
}
function workspace40MakeMenu(id,trigger,buttons,place){
 const shell=document.createElement('div');shell.className='workspace40-menu-anchor';
 const menu=document.createElement('div');menu.id=id;menu.className='workspace40-menu workspace40-menu-'+place;
 menu.hidden=true;menu.dataset.workspace40Trigger=trigger.id;menu.setAttribute('role','group');menu.setAttribute('aria-label',trigger.title);
 trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',id);
 shell.append(trigger,menu);
 for(const b of buttons.filter(Boolean)){
   if(!b.textContent.trim()){
     const text=document.createElement('span');text.textContent=b.getAttribute('aria-label')||b.title||'操作';b.append(text)
   }
   menu.append(b)
 }
 trigger.onclick=()=>{
   if(trigger.disabled)return;
   if(!menu.hidden){workspace40MenuClose(menu,true);return}
   workspace40MenuCloseAll(menu);
   menu.hidden=false;trigger.setAttribute('aria-expanded','true');
   workspace40MenuControls(menu)[0]?.focus({preventScroll:true})
 };
 // Close before the original action is dispatched. Focus is moved to the
 // trigger so an existing modal has a visible, stable return-focus element.
 menu.addEventListener('click',e=>{
   const b=e.target.closest?.('button');
   if(b&&menu.contains(b)&&!b.disabled)workspace40MenuClose(menu,true)
 },true);
 menu.addEventListener('keydown',e=>{
   if(e.isComposing||e.defaultPrevented||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   const buttons=workspace40MenuControls(menu);if(!buttons.length)return;
   e.preventDefault();const i=buttons.indexOf(document.activeElement);
   const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:i<0?0:(i+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
   buttons[next].focus({preventScroll:true})
 });
 return shell
}
function workspace40SetDetails(open,focus=true){
 const pane=$('#studioInspector'),chat=$('#studioChat'),trigger=$('#workspace40DetailsToggle'),close=$('#workspace40DetailsClose');
 if(!pane||!chat||!trigger)return false;
 workspace40Details=!!open;pane.hidden=!workspace40Details;
 chat.classList.toggle('workspace40-detail-open',workspace40Details);
 trigger.setAttribute('aria-expanded',String(workspace40Details));
 trigger.title=workspace40Details?'收起会话详情':'展开会话详情';
 trigger.setAttribute('aria-label',trigger.title);
 if(focus)(workspace40Details?close:trigger)?.focus({preventScroll:true});
 return workspace40Details
}
function workspace40Install(){
 if(workspace40Installed)return;workspace40Installed=true;
 document.addEventListener('pointerdown',e=>{
   for(const menu of $$('.workspace40-menu:not([hidden])'))if(!menu.parentElement?.contains(e.target))workspace40MenuClose(menu)
 },true);
 document.addEventListener('focusin',e=>{
   for(const menu of $$('.workspace40-menu:not([hidden])'))if(!menu.parentElement?.contains(e.target))workspace40MenuClose(menu)
 },true);
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.keyCode===229||$('#popup')?.open||document.body.classList.contains('drawer'))return;
   const menu=$('.workspace40-menu:not([hidden])');
   if(menu){e.preventDefault();e.stopPropagation();workspace40MenuClose(menu,true);return}
   if(workspace40Details&&e.target.closest?.('#studioInspector')){
     e.preventDefault();e.stopPropagation();workspace40SetDetails(false)
   }
 },true);
 window.addEventListener('resize',()=>{
   // Narrow details occupy the thread's own width, not a clipped overlay.
   // If resizing hides the currently focused composer, place focus in details.
   if(workspace40Details&&innerWidth<=1180&&$('#studioThread')?.contains(document.activeElement))$('#workspace40DetailsClose')?.focus({preventScroll:true})
 })
}
function workspace40Mount(c){
 const header=$('#main header'),tools=$('#tools'),pane=$('#studioInspector');
 if(!header||!tools||!pane||$('#workspace40DetailsToggle'))return;
 if(workspace40ChatId!==c.id){workspace40ChatId=c.id;workspace40Details=false}
 workspace40Install();
 header.classList.add('workspace40-header');
 const mainActions=document.createElement('div');mainActions.className='workspace40-header-actions';
 const detail=workspace40Button('workspace40DetailsToggle','详情','stack');
 detail.setAttribute('aria-controls','studioInspector');
 detail.onclick=()=>{workspace40MenuCloseAll();workspace40SetDetails(!workspace40Details)};
 const more=workspace40Button('workspace40MoreToggle','更多会话操作','dots');
 // Preserve the existing explicit manual attach, topic, summary, task, quota,
 // return-to-main and chat settings commands exactly, only group their entry.
 const extra=workspace40MakeMenu('workspace40HeaderMenu',more,
   ['connect','studioPrivateMain','topics','sum','studioTasksTop','studioQuotaTop','more'].map(id=>$('#'+id)),'header');
 for(const id of ['studioPrivateNew','studioPrivateCancel']){const b=$('#'+id);if(b)mainActions.append(b)}
 mainActions.append(detail,extra);header.append(mainActions);
 const plus=workspace40Button('workspace40ToolsToggle','添加附件或资料','plus');
 plus.disabled=lockedGroup(c);
 const toolMenu=workspace40MakeMenu('workspace40ToolsMenu',plus,
   ['attach','lib','studioProjectScope','workflow32'].map(id=>$('#'+id)),'composer');
 tools.insertBefore(toolMenu,tools.firstChild);
 // Library remains an anchored existing dialog; its origin is now the plus
 // button rather than a menu item that is no longer visible on activation.
 act('lib',()=>studioOpenAnchored(plus,()=>chooseMaterial(c)));
 const head=document.createElement('div');head.className='workspace40-inspector-heading';
 const label=document.createElement('h3');label.textContent='会话详情';
 const close=workspace40Button('workspace40DetailsClose','收起会话详情','close');
 close.onclick=()=>workspace40SetDetails(false);
 head.append(label,close);pane.prepend(head);
 workspace40SetDetails(workspace40Details,false)
}
