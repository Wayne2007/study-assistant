'use strict';
const {select,reference}=require('./course-library.cjs');

function shorten(text,limit) {
  const glyphs=Array.from(text.replace(/\s+/g,' ').trim());
  return glyphs.length>limit ? glyphs.slice(0,limit-1).join('')+'…' : glyphs.join('');
}
function sample(list,count) {
  if(list.length<=count) return list;
  return Array.from({length:count},(_,i)=>list[Math.round(i*(list.length-1)/(count-1))]);
}
// Preserve slide and heading boundaries. Spread the branches over the whole
// source, even for long transcripts whose opening is just an introduction.
function sections(refs) {
  const out=[];
  for(const ref of refs) {
    let section;
    for(const line of ref.body.split(/\r?\n/)) {
      const text=line.replace(/^\s*(?:#{1,6}|[-*•>])\s*/, '').trim();
      if(!text || /^来源 https:\/\/www\.bilibili\.com\/video\//.test(text)) continue;
      const timed=text.match(/^\[(\d{2,3}:\d{2})\]\s*(.+)$/);
      if(timed) {
        section={ref,heading:timed[1],lines:timed[2].split(/(?<=[。！？；])\s*/u).filter(Boolean)};
        out.push(section);
        continue;
      }
      if(!section || /^\s*(?:#{1,6}\s|第.{1,6}[节章]|[一二三四五六七八九十]+、)/.test(line)){
        section={ref,lines:[]};
        out.push(section);
      }
      section.lines.push(...text.split(/(?<=[。！？；])\s*/u).filter(Boolean));
    }
  }
  return out;
}
function points(sections,limit) {
  const seen=new Set(), lines=[];
  for(const {lines:items,ref} of sections) {
    for(const line of items){
      const title=shorten(line,50);
      if(seen.has(title)) continue;
      seen.add(title);
      lines.push({title,ref});
    }
  }
  return sample(lines,limit);
}
function buildMap(data,input) {
  const {course,refs,info}=select(data,{...input,mode:'map'});
  const bySource=new Map();
  for(const ref of refs) {
    if(!bySource.has(ref.key)) bySource.set(ref.key,[]);
    bySource.get(ref.key).push(ref);
  }
  if(bySource.size>24) throw Error('一张导图最多包含 24 份资料，请按主题分组生成。');
  const single=bySource.size===1;
  const root={title:shorten(single?refs[0].title:course.name,42),children:[]};
  const used=new Map();
  const outline=[];
  function branch(title,lines) {
    if(!lines.length) return;
    const node={title:shorten(title,36),children:[]};
    root.children.push(node);
    outline.push('## '+node.title);
    for(const {title,ref} of lines) {
      used.set(ref.num,reference(ref));
      node.children.push({title:(ref.page?'P'+ref.page+'  ':'')+title});
      outline.push('- '+title+' ['+ref.num+']');
    }
    outline.push('');
  }
  for(const group of bySource.values()){
    const parts=sections(group);
    if(!single) branch(group[0].title,points(parts,6));
    else if(parts.length===1 && !parts[0].heading) {
      const clusters=new Map();
      let plain=0;
      for(const {title,ref} of points(parts,12)) {
        const [key,...value]=title.split(/[：:]/);
        const labeled=value.join('').trim() && key.length<=12 && key.length>0 && !/^\[?\d+$/.test(key);
        const name=labeled?key:'要点 '+(1+Math.floor(plain++/3));
        if(!clusters.has(name)) clusters.set(name,[]);
        clusters.get(name).push({title:labeled?value.join('：'):title,ref});
      }
      for(const [label,lines] of clusters) branch(label,lines);
    } else {
      for(const section of sample(parts,14)){
        const {ref,lines}=section;
        const header=!section.heading && lines.length>1 && lines[0].length<=36;
        const label=section.heading || (header?lines[0]:ref.page?'第 '+ref.page+' 页':'段落 '+ref.part);
        branch(label,points([{ref,lines:lines.slice(header?1:0)}],5));
      }
    }
  }
  if(!used.size) throw Error('没有可提取的要点。');
  return {tree:root,courseId:course.id,content:outline.join('\n'),title:root.title+' · 思维导图',
    refs:[...used.values()],cited:true,info};
}
module.exports={buildMap};
