const TITLEBAR={color:'#f6f6f8',symbolColor:'#6150ad',height:42};
function installWindowChrome(win,handle) {
  const state=()=>({maximized:win.isMaximized(),fullscreen:win.isFullScreen(),zoom:Math.round(win.webContents.getZoomFactor()*100)});
  const send=()=>{if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('window-state',state());};
  const commands={
    undo:()=>win.webContents.undo(),redo:()=>win.webContents.redo(),cut:()=>win.webContents.cut(),copy:()=>win.webContents.copy(),paste:()=>win.webContents.paste(),'select-all':()=>win.webContents.selectAll(),
    'zoom-reset':()=>win.webContents.setZoomFactor(1),
    'zoom-in':()=>win.webContents.setZoomFactor(Math.min(2,Math.round((win.webContents.getZoomFactor()+0.1)*10)/10)),
    'zoom-out':()=>win.webContents.setZoomFactor(Math.max(0.5,Math.round((win.webContents.getZoomFactor()-0.1)*10)/10)),
    fullscreen:()=>win.setFullScreen(!win.isFullScreen())
  };
  handle('window-state',state);
  handle('window-command',command=>{if(!Object.hasOwn(commands,command))throw Error('窗口操作无效。');commands[command]();send();return state();});
  win.webContents.on('before-input-event',(event,input)=>{
    if(input.type!=='keyDown'||input.alt||input.meta)return;
    const command=input.key==='F11'&&!input.control?'fullscreen':input.control?({'0':'zoom-reset','=':'zoom-in','+':'zoom-in','-':'zoom-out','_':'zoom-out'})[input.key]:null;
    if(command){event.preventDefault();commands[command]();send();}
  });
  for(const event of ['maximize','unmaximize','enter-full-screen','leave-full-screen'])win.on(event,send);
  win.webContents.on('zoom-changed',()=>setImmediate(send));
  win.webContents.on('did-finish-load',send);
  // Keep the application menu's accelerators active, without showing a native menu bar on Alt.
  win.setAutoHideMenuBar(false);win.setMenuBarVisibility(false);
}
module.exports={TITLEBAR,installWindowChrome};
