const AdmZip = require('adm-zip');
const fs = require('node:fs');
const path = require('node:path');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function fixture(file) {
  const zip = new AdmZip();
  const add = (name, value) => zip.addFile(name, Buffer.from(value));
  add('ppt/presentation.xml', '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId1"/></p:sldIdLst></p:presentation>');
  add('ppt/_rels/presentation.xml.rels', '<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>');
  const slide = inner => `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><p:cSld><a:p>${inner}</a:p></p:cSld></p:sld>`;
  add('ppt/slides/slide2.xml', slide('<a:r><a:t>第一章：极限</a:t></a:r>'));
  add('ppt/slides/slide1.xml', slide('<a:r><a:t>求极限</a:t></a:r><m:oMath><m:f><m:num><m:r><m:t>x</m:t></m:r></m:num><m:den><m:r><m:t>2</m:t></m:r></m:den></m:f></m:oMath>'));
  add('ppt/slides/_rels/slide1.xml.rels', '<Relationships><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide1.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" TargetMode="External" Target="https://invalid.example/image.png"/></Relationships>');
  add('ppt/notesSlides/notesSlide1.xml', '<p:notes xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:p><a:r><a:t>先看抵消阶数</a:t></a:r></a:p></p:notes>');
  zip.addFile('ppt/media/image1.png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ioAAAAASUVORK5CYII=', 'base64'));
  fs.mkdirSync(path.dirname(file), { recursive: true }); zip.writeZip(file); return file;
}
function aiExercise(overrides = {}) {
  return { title:'参数方程组',chapter:'第三章 线性方程组',sourcePages:[1,2],difficulty:'中等',selectionReason:'需要分类讨论',tags:['秩'],problem:'求 $ax=1$ 的解。',hint:'先讨论参数能否为零。',approach:'按 a 是否为零分类。',steps:[{title:'分类',content:'当 $a\\ne0$，$x=1/a$；当 $a=0$，无解。',reason:'不能直接除以可能为零的参数。'}],answer:'$a\\ne0$ 时唯一解；否则无解。',pitfalls:['不讨论参数取零。'],method:'除以参数前先判断是否为零。',uncertainty:'',...overrides };
}
module.exports = { fixture, aiExercise };
