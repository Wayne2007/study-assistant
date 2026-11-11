'use strict';
const fs=require('node:fs'),path=require('node:path'),{validateASRSettings}=require('./speech.cjs');
function createVideoSettings(root,safeStorage){
 const file=path.join(root,'video-settings.json');
 const load=()=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
 const decode=value=>value?safeStorage.decryptString(Buffer.from(value,'base64')):'';
 function read(secret=false){const raw=load(),asr=raw.asr||{},out={inputMode:'transcript',asr:{baseUrl:asr.baseUrl||'',model:asr.model||'',language:asr.language||'',hasKey:!!asr.encryptedKey}};if(secret)out.asr.apiKey=decode(asr.encryptedKey);return out}
 function encrypt(value){if(!safeStorage.isEncryptionAvailable())throw Error('系统加密不可用，未保存密钥。');return safeStorage.encryptString(String(value).trim()).toString('base64')}
 function save(input){
  const old=load(),previousASR=old.asr||{},inputASR=input.asr||{};
  // Preserve dormant legacy fields for rollback, but never read or use their credentials.
  const raw={...old,inputMode:'transcript'};
  raw.asr={baseUrl:String(inputASR.baseUrl??previousASR.baseUrl??'').trim().replace(/\/+$/,''),model:String(inputASR.model??previousASR.model??'').trim().slice(0,200),language:String(inputASR.language??previousASR.language??'').trim().toLowerCase(),encryptedKey:inputASR.clearKey?'':previousASR.encryptedKey||''};
  validateASRSettings(raw.asr);
  // Never carry an ASR service's credential to a different origin implicitly.
  if(raw.asr.baseUrl!==previousASR.baseUrl){let sameOrigin=false;try{sameOrigin=new URL(raw.asr.baseUrl).origin===new URL(previousASR.baseUrl).origin}catch{}if(!sameOrigin)raw.asr.encryptedKey=''}
  if(inputASR.apiKey)raw.asr.encryptedKey=encrypt(inputASR.apiKey);
  fs.mkdirSync(root,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(raw),'utf8');fs.renameSync(file+'.tmp',file);return read();
 }
 return {read,save};
}
module.exports={createVideoSettings};
