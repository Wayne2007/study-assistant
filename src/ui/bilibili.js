'use strict';
// Shared by the static site and the preview's isolated main process.
(function () {
  function parse(value) {
    const raw=String(value).trim();
    const full=/^(BV[a-zA-Z0-9]{10}|av\d+)$/i.test(raw)?'https://www.bilibili.com/video/'+raw:
      raw.match(/https?:\/\/[^\s，。！？、"<>]+/i)?.[0];
    if(!full) throw Error('请粘贴 B 站视频网址、分享短链或 BV 号。');
    const url=new URL(full);
    if(url.username||url.password||url.port) throw Error('不支持这个网址。');
    if(url.hostname==='b23.tv' && /^\/[a-z0-9_-]+\/?$/i.test(url.pathname))
      return {short:true,url:'https://b23.tv'+url.pathname};
    if(!/^(?:(?:www|m)\.)?bilibili\.com$/.test(url.hostname)) throw Error('仅支持 B 站视频链接。');
    const id=url.pathname.match(/^\/video\/(BV[a-zA-Z0-9]{10}|av\d+)(?:\/|$)/i)?.[1];
    const page=Number(url.searchParams.get('p')||1);
    if(!id || !Number.isSafeInteger(page)||page<1) throw Error('请检查视频编号与分 P 页码。');
    const key=id.slice(0,2).toLowerCase()==='av'?'aid='+id.slice(2):'bvid=BV'+id.slice(2);
    return {url:'https://www.bilibili.com/video/'+id+'/?p='+page,key,page,id};
  }
  const maxBytes=96*1024*1024;
  async function resolve(input,request,signal) {
    const get=async (url,redirect='error')=>{
      const res=await request(url,{credentials:'omit',redirect,signal,cache:'no-store'});
      if(res.status===412||res.status===403) throw Error('B 站拒绝访问（'+res.status+'）。请改用本机文件或标签页采音。');
      return res;
    };
    let video=parse(input);
    if(video.short) {
      const res=await get(video.url,'manual');
      const loc=res.headers.get('location');
      if(!loc || (video=parse(loc)).short) throw Error('无法展开短链，请粘贴浏览器地址栏中的完整视频链接。');
    }
    const json=async path=>{
      const res=await get('https://api.bilibili.com/x/'+path);
      if(!res.ok) throw Error('B 站请求失败（'+res.status+'）。');
      const response=await res.json();
      if(response.code!==0 || !response.data) throw Error('B 站无法提供该视频（'+response.code+'）。请检查公开播放权限。');
      return response.data;
    };
    const info=await json('web-interface/view?'+video.key);
    const part=info.pages?.find(p=>p.page===video.page);
    if(!part || !Number.isSafeInteger(part.cid)) throw Error('未找到这个分 P，请检查页码。');
    if(part.duration>5400) throw Error('单次最长 90 分钟，请分段导入音频。');
    const play=await json('player/playurl?'+video.key+'&cid='+part.cid+'&fnval=16&qn=16');
    const audio=play.dash?.audio?.filter(x=>/^mp4a/i.test(x.codecs)).sort((a,b)=>a.bandwidth-b.bandwidth)[0];
    if(!audio) throw Error('没有公开的独立音轨，请使用有权处理的本机文件。');
    const url=new URL(audio.baseUrl||audio.base_url);
    if(url.protocol!=='https:'||url.username||url.password||url.port||!/[.]bilivideo[.](com|cn)$/.test(url.hostname))
      throw Error('无法验证该音轨的来源。');
    const media=await get(url.href);
    if(!media.ok) throw Error('B 站音轨读取失败（'+media.status+'）。');
    const limit='音轨超过 96 MB，请分段导入。';
    if(Number(media.headers.get('content-length'))>maxBytes) throw Error(limit);
    const reader=media.body.getReader(),chunks=[];
    let size=0;
    for(;;) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>maxBytes) { await reader.cancel(); throw Error(limit); }
      chunks.push(value);
    }
    if(!size) throw Error('音轨为空。');
    const name=info.title+(info.pages.length>1?' · P'+video.page+' '+part.part:'');
    return {name, url:video.url, bytes:await new Blob(chunks).arrayBuffer()};
  }
  if(typeof module!=='undefined') module.exports={parse,resolve};
  else window.BiliVideo={parse,resolve};
})();
