'use strict';
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {ipcMain,net}=require('electron');
const bili=require('../dist/bilibili.js');
// Use the local SenseVoice weights if installed. Never read account data or
// bundle a user's model directory in the preview.
const dir=process.env.STUDY_SENSEVOICE_DIR ||
  path.join(os.homedir(),'.dsh','speech-to-text','sensevoice','models','sensevoice-onnx');
const model=path.join(dir,'model.int8.onnx'),tokens=path.join(dir,'tokens.txt');
const available=()=>fs.existsSync(model)&&fs.existsSync(tokens);
let recognizer, download, release;
async function recognize(samples) {
  if(!(samples instanceof Float32Array)||!samples.length||samples.length>16000*30)
    throw Error('音频片段格式错误。');
  if(!available()) throw Error('本机未安装 SenseVoice 语音模型。');
  clearTimeout(release);
  try {
    if(!recognizer) {
      const {OfflineRecognizer}=require('sherpa-onnx-node');
      recognizer=await OfflineRecognizer.createAsync({
        featConfig:{sampleRate:16000,featureDim:80},
        modelConfig:{senseVoice:{model,language:'auto',useInverseTextNormalization:1},tokens,numThreads:3,provider:'cpu'}
      });
    }
    const stream=recognizer.createStream();
    stream.acceptWaveform({sampleRate:16000,samples});
    const result=await recognizer.decodeAsync(stream);
    return result.text.replace(/<\|[^|]*\|>/g,'').trim();
  } finally {
    release=setTimeout(()=>{recognizer=null;},90000);
    release.unref();
  }
}
exports.install=(win,start)=>{
  function handle(name,fn) {
    ipcMain.handle(name,(event,arg)=>{
      if(event.sender!==win.webContents || event.senderFrame!==win.webContents.mainFrame ||
          event.senderFrame.url.split('#')[0]!==start) throw Error('仅允许学习助手调用。');
      return fn(arg);
    });
  }
  handle('lecture-local',available);
  handle('lecture-asr',recognize);
  handle('lecture-stop',()=>download?.abort());
  handle('lecture-bili',async link=>{
    if(download) throw Error('请等待上一份音轨读取完成。');
    download=new AbortController();
    try {
      return await bili.resolve(link,(url,options)=>net.fetch(url,{...options,headers:{Referer:'https://www.bilibili.com/'}}),
        AbortSignal.any([download.signal,AbortSignal.timeout(120000)]));
    } finally { download=null; }
  });
};
