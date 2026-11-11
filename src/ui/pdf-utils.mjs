export function pdfScale(width,height){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('PDF 页面尺寸无效。');
  // Reserve room for rounding so every PNG stays within the AI image and memory bounds.
  return Math.min(1440/width,4095/width,4095/height,Math.sqrt(2990000/(width*height)));
}
export function pdfText(items){
  const lines=[];let current='';for(const item of items){if(typeof item?.str!=='string')continue;current+=item.str;if(item.hasEOL){lines.push(current.trim());current='';}else current+=' ';}if(current.trim())lines.push(current.trim());const text=lines.join('\n');return text.length<=500000?text:'';
}
