'use strict';
(() => {
  const desktop=!window.studyBrowser;
  const host=window.localLecture || (desktop ? {
    available:()=>false,
    cancel:()=>api['lecture-stop'](),
    async resolve(link) {
      const result=await api['lecture-bili'](link);
      result.bytes=Uint8Array.from(atob(result.bytes),ch=>ch.charCodeAt(0)).buffer;
      return result;
    }
  } : null);
  const rate=16000;
  const stamp=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
  function wav(samples) {
    const buffer=new ArrayBuffer(44+2*samples.length), view=new DataView(buffer);
    const label=(i,s)=>[...s].forEach((ch,j)=>view.setUint8(i+j,ch.charCodeAt(0)));
    const u32=(i,n)=>view.setUint32(i,n,true),u16=(i,n)=>view.setUint16(i,n,true);
    label(0,'RIFF'); u32(4,buffer.byteLength-8); label(8,'WAVEfmt '); u32(16,16);
    u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
    label(36,'data');u32(40,buffer.byteLength-44);
    samples.forEach((s,i)=>view.setInt16(44+2*i,Math.max(-1,Math.min(1,s))*32767,true));
    return new Blob([buffer],{type:'audio/wav'});
  }
  function service(dialog) {
    const model=dialog.querySelector('#voice-model').value.trim();
    const key=dialog.querySelector('#voice-key').value.trim();
    let url;
    try {url=new URL(dialog.querySelector('#voice-url').value.trim());} catch {throw Error('请填写兼容语音转写的服务地址。');}
    const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    if(!model||url.username||url.password||url.search||url.hash||url.origin===location.origin||
      (!loopback && location.hostname===url.hostname) || !(url.protocol==='https:'||loopback&&url.protocol==='http:'))
      throw Error('请使用独立 HTTPS 或本机 HTTP 转写服务，填写模型名。');
    url.pathname=url.pathname.replace(/\/+$/,'');
    if(!url.pathname.endsWith('/audio/transcriptions')) url.pathname=url.pathname.replace(/\/$/,'')+'/audio/transcriptions';
    return {url,model,key};
  }
  async function remote(samples,config,signal) {
    if(desktop) {
      const encoded=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(wav(samples));
      });
      signal.throwIfAborted();
      return api['lecture-service'](encoded,config.model,config.baseUrl);
    }
    const body=new FormData();
    body.set('file',wav(samples),'lecture.wav');
    body.set('model',config.model);
    body.set('response_format','json');
    const response=await fetch(config.url,{method:'POST',body,credentials:'omit',redirect:'error',
      headers:config.key?{Authorization:'Bearer '+config.key}:{},referrerPolicy:'no-referrer',
      signal:AbortSignal.any([signal,AbortSignal.timeout(180000)])});
    if(!response.ok) throw Error('语音服务返回 '+response.status+'，请检查转写接口、模型和密钥。');
    const result=await response.json();
    if(typeof result.text!=='string') throw Error('语音服务没有返回 text 字段。');
    return result.text.trim();
  }
  // Choose a quiet boundary near 25 seconds, to avoid cutting a sentence mid-word.
  function boundary(data,start,seconds) {
    const end=start+seconds*rate;
    if(end>=data.length) return data.length;
    let best=end,min=Infinity;
    for(let i=end-3*rate;i<=end;i+=800){
      let energy=0;
      for(let j=i-800;j<i;j++) energy+=data[j]*data[j];
      if(energy<=min) {min=energy;best=i-400;}
    }
    return best;
  }
  async function transcribe(bytes,config,signal,status,output,onStart) {
    status.textContent='正在本机解码音轨…';
    let audio;
    try {audio=await new OfflineAudioContext(1,1,rate).decodeAudioData(bytes);}
    catch {throw Error('浏览器不能解码此音轨，请导入 WAV、MP3 或带有可播放音轨的视频。');}
    if(audio.duration>5400) throw Error('单次最长 90 分钟，请分段导入文件。');
    signal.throwIfAborted();
    if(config && !confirm('本次将把约 '+stamp(audio.duration)+' 的音频分段直发至\n'+config.url.href+
      '\n模型 '+config.model+'，可能产生费用。仅发送音频和本次填写的语音服务配置，是否同意？')) {status.textContent='已取消，未发送音频。';return;}
    signal.throwIfAborted();
    const channels=Array.from({length:audio.numberOfChannels},(_,n)=>audio.getChannelData(n));
    onStart();
    output.value='';
    let offset=0;
    while(offset<audio.length) {
      signal.throwIfAborted();
      const end=boundary(channels[0],offset,config?180:25);
      const samples=new Float32Array(end-offset);
      let peak=0;
      for(let i=0;i<samples.length;i++) {
        for(const channel of channels) samples[i]+=channel[offset+i]/channels.length;
        peak=Math.max(peak,Math.abs(samples[i]));
      }
      status.textContent=(config?'接口转写':'本机识别')+'  '+stamp(offset/rate)+' / '+stamp(audio.duration);
      if(peak>0.001 && samples.length>rate/5) {
        const text=config?await remote(samples,config,signal):await host.recognize(samples);
        signal.throwIfAborted();
        if(text) output.value+=(output.value?'\n\n':'')+'['+stamp(offset/rate)+'] '+text;
      }
      offset=end;
    }
    if(!output.value) throw Error('没有识别到讲解，请检查是否有声音。');
    status.textContent='已转写 '+stamp(audio.duration)+'，请核对术语和公式后保存。';
  }
  async function recordTab(stop,status,signal) {
    const stream=await navigator.mediaDevices.getDisplayMedia({audio:true,video:true,preferCurrentTab:false,systemAudio:'exclude'});
    const cleanup=()=>stream.getTracks().forEach(track=>track.stop());
    try {
      signal.throwIfAborted();
      if(!stream.getAudioTracks().length||stream.getVideoTracks()[0].getSettings().displaySurface!=='browser')
        throw Error('请选视频所在的浏览器标签页，并打开共享标签页音频。');
      const recorder=new MediaRecorder(new MediaStream(stream.getAudioTracks()));
      const parts=[];
      status.textContent='正在采集标签页声音。播放需要的内容，完成后点击结束采音。';
      const result=await new Promise((resolve,reject)=>{
        let bytes=0;
        const done=()=>{if(recorder.state!=='inactive') recorder.stop();};
        stop.textContent='结束采音';
        stop.onclick=done;
        signal.addEventListener('abort',done,{once:true});
        stream.getVideoTracks()[0].onended=done;
        recorder.ondataavailable=e=>{
          parts.push(e.data);
          if((bytes+=e.data.size)>90*1024*1024) done();
        };
        recorder.onerror=()=>reject(Error('标签页采音失败。'));
        const limit=setTimeout(done,5400000);
        recorder.onstop=()=>{clearTimeout(limit); resolve(new Blob(parts,{type:recorder.mimeType}));};
        recorder.start(1000);
      });
      return result.arrayBuffer();
    } finally {cleanup();}
  }
  async function open() {
    if(state.busy||!state.course) return;
    const courseId=state.course;
    const local=host && await host.available();
    const preset=desktop && (await api['assistant-state']()).videoSettings.asr;
    if (window.lectureBusy || state.course!==courseId) return;
    const tab=!host && !!navigator.mediaDevices?.getDisplayMedia;
    const dialog=StudyDesk.modal(
      '<div class="lecture"><small>COURSE AUDIO &nbsp; / &nbsp; TRANSCRIPT</small><h2>视频转写</h2>'+
      '<p>只处理你有权使用的音视频。保存后可在资料库中总结或生成导图。</p>'+
      '<label class="assistant-field">B 站链接或 BV 号<input id="lecture-link" placeholder="https://www.bilibili.com/video/BV…?p=1"></label>'+
      '<div class="lecture-actions"><button class="button primary" data-input="link">解析并转写</button>'+
      '<button class="button" data-input="file">本机音视频</button><input type="file" accept="audio/*,video/*,.m4a,.webm" id="lecture-file" hidden>'+
      (tab?'<a id="lecture-open" target="_blank" rel="noopener noreferrer" hidden>打开视频 ↗</a><button class="button" data-input="tab">标签页采音</button>':'')+'</div>'+
      '<p>解析只向 B 站请求公开音轨，单次最长 90 分钟。'+(tab?'如浏览器限制跨域访问，请打开视频，选择标签页采音并共享该页声音。':'无法访问时可直接导入本机文件。')+'</p>'+
      (local?'<label class="voice-choice"><input type="checkbox" id="voice-cloud"> 改用语音接口 · 默认本机 SenseVoice 离线转写</label>':'')+
      '<div class="voice-config" '+(local?'hidden':'')+'><p>请填写兼容 OpenAI 的语音转写接口，可用本机服务。每次发送前会征求同意，密钥仅本次使用。</p>'+
      '<label class="assistant-field">接口地址<input id="voice-url" placeholder="http://127.0.0.1:8000/v1" autocomplete="off"></label>'+
      '<div><label class="assistant-field">识别模型<input id="voice-model" value="whisper-1"></label>'+
      '<label class="assistant-field">语音密钥（可选）<input id="voice-key" type="password" autocomplete="off"></label></div></div>'+
      '<p role="status" id="lecture-status"></p><button class="button" id="lecture-stop" hidden>停止转写</button>'+
      '<div id="lecture-result" hidden><label class="assistant-field">资料标题<input id="lecture-name" maxlength="150"></label>'+
      '<label class="assistant-field">转写正文<textarea id="lecture-text" rows="7"></textarea></label>'+
      '<button class="button primary" id="lecture-save">保存并选中资料</button></div></div>');
    const get=selector=>dialog.querySelector(selector);
    const link=get('#lecture-link'),file=get('#lecture-file'),status=get('#lecture-status'),stop=get('#lecture-stop');
    const name=get('#lecture-name'),output=get('#lecture-text'),save=get('#lecture-save'),cloud=get('#voice-cloud');
    const buttons=[...dialog.querySelectorAll('[data-input]')];
    if(preset) {
      get('.voice-config').textContent=preset.model?'使用视频答疑中配置的语音服务 · '+preset.model:'请先到视频答疑中配置语音转写服务。';
    }
    if(local) cloud.onchange=()=>{get('.voice-config').hidden=!cloud.checked;};
    if(tab) link.oninput=()=>{
      const open=get('#lecture-open');
      try {open.href=BiliVideo.parse(link.value).url;open.hidden=false;} catch {open.hidden=true;}
    };
    let ctrl,source='';
    function cancel(){ctrl?.abort();if(host && ctrl) void host.cancel();}
    dialog.addEventListener('close',()=>{cancel();if(!dialog.open&&dialog.querySelector('.lecture')) dialog.replaceChildren();},{once:true});
    async function start(kind) {
      if(ctrl) return;
      try {
        if(desktop && !preset.model) throw Error('请先在视频答疑中配置语音接口。');
        const config=desktop?{...preset,url:new URL(preset.baseUrl)}:local&&!cloud.checked?null:service(dialog);
        const parsed=link.value.trim()&&kind!=='file'?BiliVideo.parse(link.value):null;
        if(kind==='link'&&!parsed) throw Error('请先填写 B 站视频链接或 BV 号。');
        if(output.value&&!confirm('继续将替换当前转写正文，是否继续？')) return;
        if(kind==='link'&&!confirm('向 B 站请求该视频的公开信息及音轨？\n'+parsed.url+'\n不会发送课程资料或模型密钥。')) return;
        ctrl=new AbortController();
        const signal=ctrl.signal;
        window.lectureBusy=true;
        for(const b of buttons) b.disabled=true;
        stop.hidden=false;
        save.disabled=true;
        stop.onclick=cancel;
        output.readOnly=true;
        let bytes,label,origin='';
        if(kind==='link') {
          status.textContent='正在读取公开音轨…';
          const result=host?await host.resolve(parsed.url):await BiliVideo.resolve(parsed.url,fetch,AbortSignal.any([signal,AbortSignal.timeout(120000)]));
          bytes=result.bytes;label=result.name;origin=result.url;
        } else if(kind==='tab') {
          bytes=await recordTab(stop,status,signal);
          label=parsed?.id||'标签页采音';origin=parsed?.url||'';
          stop.textContent='停止转写';stop.onclick=cancel;
        } else {
          const item=file.files[0];
          if(item.size>300*1024*1024) throw Error('文件超过 300 MB，请分段导入或先提取音轨。');
          bytes=await item.arrayBuffer();label=item.name;
        }
        signal.throwIfAborted();
        await transcribe(bytes,config,signal,status,output,()=>{
          name.value='视频讲解 · '+label;
          source=origin;
          get('#lecture-result').hidden=true;
        });
      } catch(error) {
        status.textContent=ctrl?.signal.aborted?'转写已停止，可保留已有文字。':
          error.message.includes('Failed to fetch')?'无法直连服务。检查跨域权限或网络，B 站音轨可改用标签页采音或本机文件。':error.message;
      } finally {
        window.lectureBusy=false;
        ctrl=null;file.value='';stop.hidden=true;stop.textContent='停止转写';
        save.disabled=false;output.readOnly=false;
        for(const b of buttons) b.disabled=false;
        const panel=get('#lecture-result');
        if(panel) panel.hidden=!output.value;
      }
    }
    buttons.forEach(b=>b.onclick=()=>b.dataset.input==='file'?file.click():start(b.dataset.input));
    file.onchange=()=>{if(file.files.length) void start('file');};
    save.onclick=async()=>{
      try {
        save.disabled=true;
        if(!output.value.trim()) throw Error('请保留转写内容。');
        const id=await api['transcript-save'](courseId,name.value,output.value+(source?'\n\n来源 '+source:''));
        dialog.close();
        await refreshLibrary();
        state.course=courseId;
        CourseRoom.summarize('document:'+id);
      } catch(error) {save.disabled=false;status.textContent=error.message;}
    };
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-video-import]')) open().catch(err=>toast(err.message,true));
  });
})();
