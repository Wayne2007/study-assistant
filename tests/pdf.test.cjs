const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {pdfResourcePath,validatePdfPage,extractPdf}=require('../src/core/pdf.cjs');
const {preparePresentation,inspectPresentation}=require('../src/core/import-ppt.cjs');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ioAAAAASUVORK5CYII=','base64');
test('PDF asset routing serves only the bundled renderer and PDF.js resource tree',()=>{
  const app=path.resolve('test-app'),pdf=path.resolve('test-pdfjs');assert.equal(pdfResourcePath('shiti-pdf://local/ui/pdf-import.html',app,pdf),path.join(app,'src/ui/pdf-import.html'));assert.equal(pdfResourcePath('shiti-pdf://local/pdfjs/cmaps/test.bcmap',app,pdf),path.join(pdf,'cmaps/test.bcmap'));
  for(const url of ['https://local/pdfjs/a','shiti-pdf://elsewhere/pdfjs/a','shiti-pdf://local/ui/index.html','shiti-pdf://local/pdfjs/%2e%2e%2fsecret','shiti-pdf://local/pdfjs/a%5c..%5csecret','shiti-pdf://local/pdfjs/%00'])assert.throws(()=>pdfResourcePath(url,app,pdf));
});
test('PDF pages require sequential real page numbers and bounded PNG data before writing',()=>{
  const value={page:1,text:'原页文字',png};assert.deepEqual(validatePdfPage(value,1,2),png);assert.throws(()=>validatePdfPage({...value,page:2},1,2));assert.throws(()=>validatePdfPage(value,1,0));assert.throws(()=>validatePdfPage({...value,png:Buffer.from('not an image')},1,2));const large=Buffer.from(png);large.writeUInt32BE(5000,16);assert.throws(()=>validatePdfPage({...value,png:large},1,2));
});
test('PDF canvas scaling retains page aspect ratio within image and memory bounds',async()=>{
  const {pdfScale}=await import('../src/ui/pdf-utils.mjs');for(const [w,h]of[[595,842],[842,595],[10000,50],[50,10000],[100000,100000]]){const scale=pdfScale(w,h),width=Math.ceil(w*scale),height=Math.ceil(h*scale);assert.ok(scale>0);assert.ok(width<=4096&&height<=4096);assert.ok(width*height<=3000000);assert.ok(width<=1441);}assert.throws(()=>pdfScale(0,20));assert.throws(()=>pdfScale(Infinity,20));
});
test('PDF text is auxiliary and preserves explicit line breaks without pretending an image has text',async()=>{
  const {pdfText}=await import('../src/ui/pdf-utils.mjs');assert.equal(pdfText([{str:'第一章',hasEOL:true},{str:'极限'},{str:'公式',hasEOL:true}]),'第一章\n极限 公式');assert.equal(pdfText([]),'');assert.equal(pdfText([{str:'x'.repeat(500001)}]),'');
});
test('PDF preparation keeps the original hash and bypasses Office conversion',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pdf-prepare-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'lecture.PDF'),bytes=Buffer.from('%PDF-1.7\nfixture');fs.writeFileSync(file,bytes);
  const result=await preparePresentation(file,path.join(dir,'out'),{convert:()=>{throw Error('Office must not run');},pdfExtract:async(source)=>{assert.deepEqual(fs.readFileSync(source),bytes);return {slides:[{page:1,preview:'slide-1.png'}]};}});assert.equal(result.type,'pdf');assert.equal(result.sourceFile,'source.pdf');assert.equal(result.hash,inspectPresentation(file).hash);assert.deepEqual(fs.readFileSync(file),bytes);
});
test('cancelled or clearly invalid PDFs are rejected before starting a renderer',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pdf-reject-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const controller=new AbortController();controller.abort();await assert.rejects(()=>extractPdf('unused',dir,{signal:controller.signal}),/取消/);const file=path.join(dir,'bad.pdf');fs.writeFileSync(file,'not a PDF');await assert.rejects(()=>extractPdf(file,dir),/有效的 PDF/);
});
test('PDF analysis always requires original page images, including range detection and follow-up requests',t=>{
  const {analysisMessage}=require('../src/core/ai.cjs'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pdf-ai-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const slide={page:1,title:'矩阵题',text:'辅助文字',preview:'slide-1.png',images:[],sourceType:'pdf'},material={type:'pdf',name:'matrix.pdf',courseName:'线性代数',slides:[slide]};
  for(const task of ['map','knowledge','exercise','ask']){
    assert.throws(()=>analysisMessage(material,[slide],dir,{vision:false},{task}),/视觉/);assert.throws(()=>analysisMessage(material,[slide],dir,{vision:true},{task}),/预览/);
  }
  fs.writeFileSync(path.join(dir,slide.preview),png);const content=analysisMessage(material,[slide],dir,{vision:true},{task:'map'}).content;assert.equal(content.filter(c=>c.type==='image_url').length,1);assert.match(content[0].text,/PDF 文字仅作辅助/);
});
