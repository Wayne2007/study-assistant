'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {parse,resolve}=require('../src/ui/bilibili.js');
const {buildMap}=require('../src/core/course-map.cjs');
const {generate}=require('../src/core/course-library.cjs');

const courseId='current';
const data={
  courses:[{id:courseId,name:'高等数学'}],
  materials:[{id:'ppt',courseId,name:'微积分',slides:[
    {page:1,text:'极限\n函数趋近于一个值',notes:'先看抵消阶数'},
    {page:2,text:'导数\n变化率'}, {page:3,text:''}
  ]}],
  assistant:{documents:[
    {id:'word',courseId,name:'文档',text:'# 夹逼定理\n上下界的极限相同。\n# 例题\n正弦函数的极限。'},
    {id:'private',courseId:'elsewhere',text:'其他课程的私有资料'}
  ],notes:[]},knowledge:[],exercises:[]
};
test('课程导图按页、标题或来源展开，保留引用并限制到当前课程',()=>{
  const result=key=>buildMap(data,{courseId,keys:[key]});
  const slides=result('material:ppt');
  assert.deepEqual(slides.tree.children.map(x=>x.title),['极限','导数']);
  assert.match(slides.content,/先看抵消阶数/);
  assert.equal(slides.info.skipped,1);
  assert.deepEqual(slides.refs.map(r=>r.page),[1,2]);
  assert.deepEqual(result('document:word').tree.children.map(x=>x.title),['夹逼定理','例题']);
  const mixed=buildMap(data,{courseId,keys:['material:ppt','document:word']});
  assert.deepEqual(mixed.tree.children.map(x=>x.title),['微积分','文档']);
  assert.throws(()=>result('document:private'));
  assert.throws(()=>buildMap(data,{courseId,keys:[]}));
});
test('总结分批读取长文，保留首尾和引用，过滤无效编号',async()=>{
  const doc={courseId,id:'long',text:'起始\n'+'课堂笔记\n'.repeat(6300)+'结束'};
  const calls=[];
  const response=await generate({...data,assistant:{...data.assistant,documents:[doc]}},
    {courseId,keys:['document:long'],mode:'summary'},async ([msg],options)=>{
      calls.push(msg.content);
      assert.match(options.system,/概括所选资料/);
      return '极限 [1] [99999]';
    });
  assert.ok(calls.length>=3);
  assert.match(calls[0],/起始/);
  assert.match(calls.at(-2),/结束/);
  assert.match(response.content,/来源待核对/);
  assert.equal(response.refs.length,1);
});
test('B站链接识别 BV、av、分享短链与分 P，排除第三方域名和异常页码',()=>{
  assert.equal(parse('BV1GJ411x7h7').key,'bvid=BV1GJ411x7h7');
  assert.equal(parse('https://m.bilibili.com/video/av1234?p=2').page,2);
  assert.equal(parse('分享 https://b23.tv/a123?share_source=abc').url,'https://b23.tv/a123');
  for(const link of ['https://bilibili.com.other.test/video/av1','https://b23.tv.evil','https://www.bilibili.com/video/av1?p=0','http://localhost/video/av2'])
    assert.throws(()=>parse(link));
});
test('短链、分 P、音轨读取全程不带凭据，拒绝不可信跳转和音轨地址',async()=>{
  const calls=[];
  let target='https://cdn.bilivideo.com/audio';
  const get=async(url,opts)=>{
    assert.equal(opts.credentials,'omit');
    calls.push(url);
    if(url.includes('b23.tv')) return Response.redirect('https://www.bilibili.com/video/av12?p=2');
    if(url.includes('/view?')) return Response.json({code:0,data:{title:'极限',pages:[{page:1,cid:21},{page:2,cid:32,part:'课程'}]}});
    if(url.includes('/playurl?')) return Response.json({code:0,data:{dash:{audio:[{codecs:'mp4a.40.2',baseUrl:target}]}}});
    return new Response(new Uint8Array([1,2]));
  };
  const result=await resolve('https://b23.tv/abcdef',get);
  assert.equal(result.bytes.byteLength,2);
  assert.match(calls[2],/aid=12&cid=32/);
  target='https://bilivideo.com.other.test/audio';
  await assert.rejects(resolve('https://b23.tv/abcdef',get),/来源/);
  await assert.rejects(resolve('https://b23.tv/abcdef',async()=>Response.redirect('https://example.com/')),/仅支持/);
  await assert.rejects(resolve('av1',async()=>new Response(null,{status:412})),/412/);
});
