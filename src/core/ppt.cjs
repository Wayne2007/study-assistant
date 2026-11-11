const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const AdmZip = require('adm-zip');
const { DOMParser } = require('@xmldom/xmldom');
const NS = { a: 'http://schemas.openxmlformats.org/drawingml/2006/main', m: 'http://schemas.openxmlformats.org/officeDocument/2006/math', r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships' };
function xml(text) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('课件 XML 含有不支持的实体定义。');
  return new DOMParser({ onError: () => {} }).parseFromString(text, 'application/xml');
}
const children = n => Array.from(n.childNodes || []).filter(x => x.nodeType === 1);
const child = (n, name) => children(n).find(x => x.localName === name);
const attrVal = n => n?.getAttributeNS(NS.m, 'val') || n?.getAttribute('m:val') || '';
function math(n) {
  if (!n) return '';
  if (n.nodeType === 3) return '';
  const all = () => children(n).map(math).join('');
  const part = name => math(child(n, name));
  switch (n.localName) {
    case 't': return n.textContent.replace(/([#$%&_{}])/g, '\\$1').replace(/∞/g, '\\infty ').replace(/→/g, '\\to ').replace(/∑/g, '\\sum ').replace(/∫/g, '\\int ').replace(/α/g, '\\alpha ').replace(/β/g, '\\beta ').replace(/λ/g, '\\lambda ');
    case 'f': return `\\frac{${part('num')}}{${part('den')}}`;
    case 'sSup': return `{${part('e')}}^{${part('sup')}}`;
    case 'sSub': return `{${part('e')}}_{${part('sub')}}`;
    case 'sSubSup': return `{${part('e')}}_{${part('sub')}}^{${part('sup')}}`;
    case 'rad': return child(n, 'deg')?.textContent ? `\\sqrt[${part('deg')}]{${part('e')}}` : `\\sqrt{${part('e')}}`;
    case 'm': return '\\begin{matrix}' + children(n).filter(x => x.localName === 'mr').map(row => children(row).filter(x => x.localName === 'e').map(math).join('&')).join('\\\\') + '\\end{matrix}';
    case 'd': {
      const pr = child(n, 'dPr');
      const left = attrVal(child(pr || {}, 'begChr')) || '(';
      const right = attrVal(child(pr || {}, 'endChr')) || ')';
      const esc = s => s === '{' || s === '}' ? '\\' + s : s;
      return `\\left${esc(left)}${children(n).filter(x => x.localName === 'e').map(math).join(',')}\\right${esc(right)}`;
    }
    case 'nary': {
      const char = attrVal(child(child(n, 'naryPr') || {}, 'chr')) || '∫';
      const op = ({ '∫': '\\int', '∑': '\\sum', '∏': '\\prod', '∮': '\\oint' })[char] || char;
      return `${op}_{${part('sub')}}^{${part('sup')}} ${part('e')}`;
    }
    case 'limLow': return `${part('e')}_{${part('lim')}}`;
    case 'limUpp': return `${part('e')}^{${part('lim')}}`;
    case 'func': return `${part('fName')} ${part('e')}`;
    default: return /Pr$/.test(n.localName || '') ? '' : all();
  }
}
function paragraphText(n) {
  if (n.namespaceURI === NS.m && n.localName === 'oMath') return '$' + math(n) + '$';
  if (n.namespaceURI === NS.a && n.localName === 't') return n.textContent;
  if (n.localName === 'br') return '\n';
  return children(n).map(paragraphText).join('');
}
function extractPpt(file, outputDir) {
  if (!/\.ppt[xm]$/i.test(file)) throw new Error('仅支持 .pptx 或 .pptm 课件。');
  if (fs.statSync(file).size > 150 * 1024 * 1024) throw new Error('单份课件上限为 150 MB，请先拆分课件。');
  let zip;
  try { zip = new AdmZip(file); } catch { throw new Error('无法读取课件，文件可能损坏、加密或并非有效 PPT。'); }
  const entries = zip.getEntries();
  if (entries.length > 15000 || entries.some(e => e.header.size > 100 * 1024 * 1024) || entries.reduce((s, e) => s + e.header.size, 0) > 600 * 1024 * 1024) throw new Error('课件解压后过大，请拆分后导入。');
  const get = name => zip.getEntry(name)?.getData().toString('utf8') || '';
  if (!zip.getEntry('ppt/presentation.xml')) throw new Error('文件中没有可读取的演示文稿。');
  const presentation = xml(get('ppt/presentation.xml'));
  const rels = xml(get('ppt/_rels/presentation.xml.rels'));
  const targets = new Map(Array.from(rels.getElementsByTagName('Relationship')).map(n => [n.getAttribute('Id'), n.getAttribute('Target')]));
  const slideFiles = Array.from(presentation.getElementsByTagName('p:sldId')).map(n => targets.get(n.getAttributeNS(NS.r, 'id'))).filter(Boolean).map(p => path.posix.normalize(p.startsWith('/') ? p.slice(1) : 'ppt/' + p));
  if (!slideFiles.length || slideFiles.length > 500) throw new Error('课件页数为空或超过 500 页，请拆分后导入。');
  fs.mkdirSync(outputDir, { recursive: true });
  const slides = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const slidePath = slideFiles[i];
    const doc = xml(get(slidePath));
    const text = Array.from(doc.getElementsByTagNameNS(NS.a, 'p')).map(paragraphText).filter(Boolean).join('\n');
    const relName = path.posix.join(path.posix.dirname(slidePath), '_rels', path.posix.basename(slidePath) + '.rels');
    const relDoc = xml(get(relName) || '<Relationships/>');
    const pageImages = [];
    let notes = '';
    for (const rel of Array.from(relDoc.getElementsByTagName('Relationship'))) {
      if (rel.getAttribute('TargetMode') === 'External') continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(slidePath), rel.getAttribute('Target')));
      if (!target.startsWith('ppt/')) continue;
      if (rel.getAttribute('Type').endsWith('/notesSlide')) {
        const noteDoc = xml(get(target));
        notes = Array.from(noteDoc.getElementsByTagNameNS(NS.a, 'p')).map(paragraphText).filter(Boolean).join('\n');
      }
      if (rel.getAttribute('Type').endsWith('/image') && /\.(png|jpe?g|webp)$/i.test(target)) {
        const entry = zip.getEntry(target);
        if (!entry || entry.header.size > 12 * 1024 * 1024) continue;
        const imageName = `embedded-${i + 1}-${pageImages.length}${path.posix.extname(target).toLowerCase()}`;
        fs.writeFileSync(path.join(outputDir, imageName), entry.getData());
        pageImages.push(imageName);
      }
    }
    const unsupported = doc.getElementsByTagName('p:oleObj').length > 0;
    slides.push({ page: i + 1, title: text.split('\n')[0]?.slice(0, 100) || `第 ${i + 1} 页`, text, notes, images: pageImages, preview: null, unsupported });
  }
  return { slides, hash: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
}
module.exports = { extractPpt, math, xml };
