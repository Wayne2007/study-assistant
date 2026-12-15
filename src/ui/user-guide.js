(() => {
  const dialog=document.getElementById('guide-dialog'),body=document.getElementById('guide-copy');
  let guide=null,dismissing=false;
  function open(){if(!guide)return;body.innerHTML=rich(guide.content);if(!dialog.open)dialog.showModal();body.scrollTop=0;dialog.querySelector('[data-action="guide-start"]').focus({preventScroll:true});}
  async function dismiss(settings=false){
    if(dismissing)return;dismissing=true;
    try{
      if(settings)await window.flushPendingNotes();
      if(!guide.seen){await api['guide-seen']();guide.seen=true;}
      dialog.close();
      if(settings){state.page='settings';render();document.getElementById('base-url')?.focus();}
    }catch(error){toast(error.message,true);}finally{dismissing=false;}
  }
  function initialize(value){guide=value;if(!guide.seen)open();}
  dialog.addEventListener('cancel',event=>{event.preventDefault();void dismiss();});
  document.addEventListener('click',event=>{
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(action==='open-guide')open();
    if(action==='guide-close'||action==='guide-start')void dismiss();
    if(action==='guide-settings')void dismiss(true);
  });
  window.NotebookGuide={initialize,open};
  if(state.guide)initialize(state.guide);
})();
