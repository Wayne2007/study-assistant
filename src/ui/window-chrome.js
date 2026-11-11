(() => {
  const bar=document.querySelector('#window-titlebar'),triggers=[...bar.querySelectorAll('[data-window-menu]')];
  const editCommands=new Set(['undo','redo','cut','copy','paste','select-all']);
  let current=null,lastEditor=null;
  document.addEventListener('focusin',event=>{if(event.target.matches('input,textarea,[contenteditable="true"]'))lastEditor=event.target;});
  const triggerFor=name=>triggers.find(t=>t.dataset.windowMenu===name);
  function close(focus=false){const trigger=triggerFor(current);for(const t of triggers){t.setAttribute('aria-expanded','false');document.getElementById(t.getAttribute('aria-controls')).hidden=true;}current=null;if(focus)trigger?.focus();}
  function open(name,focus=false){close();const trigger=triggerFor(name);if(!trigger)return;current=name;trigger.setAttribute('aria-expanded','true');const panel=document.getElementById(trigger.getAttribute('aria-controls'));panel.hidden=false;if(focus)panel.querySelector('[role="menuitem"]')?.focus();}
  function update(value){document.documentElement.classList.toggle('is-fullscreen',value.fullscreen);document.querySelector('#window-zoom').textContent=`${value.zoom}%`;document.querySelector('[data-window-command="fullscreen"] span').textContent=value.fullscreen?'退出全屏':'全屏';}
  // Pointer menus retain the selected editor; keyboard menus restore it before an edit command.
  bar.addEventListener('mousedown',event=>{if(event.target.closest('button'))event.preventDefault();});
  bar.addEventListener('click',event=>{const trigger=event.target.closest('[data-window-menu]');if(trigger){const name=trigger.dataset.windowMenu;current===name?close():open(name);}});
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-window-command]');
    if(!button){if(!bar.contains(event.target))close();return;}
    const command=button.dataset.windowCommand;close(true);if(editCommands.has(command)&&lastEditor?.isConnected)lastEditor.focus({preventScroll:true});
    try{update(await window.notebook['window-command'](command));}catch(error){toast(error.message,true);}
  });
  document.addEventListener('keydown',event=>{
    if(document.querySelector('dialog[open]'))return;
    if(event.altKey&&!event.ctrlKey&&!event.metaKey&&['e','v'].includes(event.key.toLowerCase())){event.preventDefault();open(event.key.toLowerCase()==='e'?'edit':'view',true);return;}
    if(event.key==='F10'&&!event.shiftKey){event.preventDefault();current?close(true):triggers[0].focus();return;}
    const trigger=event.target.closest('[data-window-menu]');
    if(trigger&&['ArrowDown','Enter',' '].includes(event.key)){event.preventDefault();open(trigger.dataset.windowMenu,true);return;}
    if(!current)return;
    if(event.key==='Escape'){event.preventDefault();close(true);return;}
    if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();open(current==='edit'?'view':'edit',true);return;}
    const panel=document.getElementById(triggerFor(current).getAttribute('aria-controls'));
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const items=[...panel.querySelectorAll('[role="menuitem"]')],index=items.indexOf(document.activeElement);items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
    if(event.key==='Tab')close(true);
  });
  window.addEventListener('blur',()=>close());
  window.notebook.onWindowState(update);
  window.notebook['window-state']().then(update).catch(()=>{});
})();
