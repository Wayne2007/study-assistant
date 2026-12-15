'use strict';
const {pdfScale,pdfText} = require('../ui/pdf-utils.mjs');
const {fs} = require('./storage.cjs');
async function extractPdf(source,dir,{signal,progress}) {
  const {getDocument,GlobalWorkerOptions} = await import('./pdfjs/build/pdf.mjs');
  const resource = name=>new URL('./pdfjs/'+name,document.baseURI).href;
  GlobalWorkerOptions.workerSrc = resource('build/pdf.worker.mjs');
  // PDF.js transfers its input to a worker. Keep the stored original intact.
  const task = getDocument({
    data:new Uint8Array(fs.readFileSync(source)),cMapUrl:resource('cmaps/'),cMapPacked:true,
    standardFontDataUrl:resource('standard_fonts/'),wasmUrl:resource('wasm/'),iccUrl:resource('iccs/'),
    enableXfa:false,stopAtErrors:true,verbosity:0
  });
  const slides=[];
  try {
    const doc=await task.promise;
    if(doc.numPages>500) throw Error('PDF 超过 500 页，请拆分后导入。');
    for(let index=1; index<=doc.numPages; index++){
      signal.throwIfAborted();
      progress('正在本机读取 PDF 原页 '+index+'/'+doc.numPages+'…');
      const page=await doc.getPage(index), base=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:pdfScale(base.width,base.height)});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      await page.render({canvas,viewport,background:'#fff'}).promise;
      let text='';
      try { text=pdfText((await page.getTextContent()).items); } catch {}
      const preview='slide-'+index+'.png', blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if (!blob) throw Error('本机内存不足，无法生成预览。');
      fs.writeFileSync(dir+'/'+preview,new Uint8Array(await blob.arrayBuffer()));
      slides.push({page:index,title:text.split('\n').find(s=>s.trim())?.slice(0,100)||'第 '+index+' 页',
        text,notes:'',images:[],preview,unsupported:true,sourceType:'pdf',scanned:!text.trim()});
      canvas.width=canvas.height=0;
      page.cleanup();
    }
    return {slides,type:'pdf',scannedPages:slides.filter(s=>s.scanned).length};
  } finally { await task.destroy(); }
}
module.exports={extractPdf,registerPdfScheme(){},installPdfProtocol(){}};
