let task;
try{
  const [{getDocument,GlobalWorkerOptions},{pdfScale,pdfText}]=await Promise.all([import('/pdfjs/build/pdf.mjs'),import('./pdf-utils.mjs')]);
  GlobalWorkerOptions.workerSrc=new URL('/pdfjs/build/pdf.worker.mjs',location.href).href;
  const data=await window.pdfImport.read();
  task=getDocument({data,cMapUrl:new URL('/pdfjs/cmaps/',location.href).href,cMapPacked:true,standardFontDataUrl:new URL('/pdfjs/standard_fonts/',location.href).href,wasmUrl:new URL('/pdfjs/wasm/',location.href).href,iccUrl:new URL('/pdfjs/iccs/',location.href).href,useWorkerFetch:true,useSystemFonts:true,enableXfa:false,stopAtErrors:true,verbosity:0});
  const doc=await task.promise;await window.pdfImport.begin(doc.numPages);
  for(let index=1;index<=doc.numPages;index++){
    const page=await doc.getPage(index),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:pdfScale(base.width,base.height)});
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    await page.render({canvas,viewport,background:'#ffffff'}).promise;
    let text='';try{text=pdfText((await page.getTextContent()).items);}catch{}
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('PNG encoding failed')),'image/png'));
    await window.pdfImport.page({page:index,text,png:new Uint8Array(await blob.arrayBuffer())});canvas.width=canvas.height=0;page.cleanup();
  }
  await task.destroy();await window.pdfImport.finish();
}catch(error){
  try{await task?.destroy();}catch{}
  await window.pdfImport.finish(error?.name==='PasswordException'?'PDF_PASSWORD':error?.name==='InvalidPDFException'?'PDF_INVALID':'PDF_RENDER').catch(()=>{});
}
