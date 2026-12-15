const fs=require('node:fs'),path=require('node:path');
const GUIDE_VERSION=1;
function readGuide(){if(process.platform==='browser')return require('../browser/guide.md');return fs.readFileSync(path.join(__dirname,'..','ui','user-guide.md'),'utf8');}
function guideState(root){
  try{const data=JSON.parse(fs.readFileSync(path.join(root,'guide-state.json'),'utf8'));return {seen:Number.isInteger(data.seenVersion)&&data.seenVersion>=GUIDE_VERSION};}
  catch{return {seen:false};}
}
function markGuideSeen(root){
  fs.mkdirSync(root,{recursive:true});const file=path.join(root,'guide-state.json');
  fs.writeFileSync(file+'.tmp',JSON.stringify({seenVersion:GUIDE_VERSION,seenAt:new Date().toISOString()},null,2),'utf8');fs.renameSync(file+'.tmp',file);return guideState(root);
}
module.exports={GUIDE_VERSION,readGuide,guideState,markGuideSeen};
