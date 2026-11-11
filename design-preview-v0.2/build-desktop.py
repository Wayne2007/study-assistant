"""从保留的 v0.1 样稿生成独立桌面场景；只写当前 v0.2 目录。"""
from pathlib import Path

root = Path(__file__).resolve().parent
source = (root.parent / 'design-preview-v0.1' / 'index.html').read_text(encoding='utf-8')

def replace_once(old, new):
    global source
    assert source.count(old) == 1, f'替换目标不唯一：{old[:70]}'
    source = source.replace(old, new, 1)

replace_once('<title>学习助手 · 三种界面方向 v0.1</title>', '<title>学习助手 · A 清透书桌 · 桌面软件样稿 v0.2</title>')
start = source.index('<header class="preview-head">')
end = source.index('<div class="preview-body">', start)
source = source[:start] + '''<header class="preview-head"><div><div class="preview-label">A 清透书桌 · 交互样稿 v0.2</div><h1>桌面管资料，浏览器里边看边问。</h1></div><div class="surface-links"><span aria-current="page">桌面软件</span><a href="browser.html" target="browser-preview">浏览器悬浮助手 ↗</a></div></header>
''' + source[end:]
replace_once('<div class="scene-switch" aria-label="预览场景"><span>查看场景</span><button data-scene="home" aria-pressed="true">工具首页</button><button data-scene="reader" aria-pressed="false">笔记阅读</button><button data-scene="video" aria-pressed="false">视频答疑</button></div>', '<div class="scene-switch" aria-label="桌面场景"><span>桌面软件</span><button data-scene="home" aria-pressed="true">工具首页</button><button data-scene="reader" aria-pressed="false">笔记阅读</button><a href="browser.html" target="browser-preview">另开浏览器浮窗场景 ↗</a></div>')
replace_once('<button class="nav-button" data-nav="video"><svg aria-hidden="true"><use href="#i-video"/></svg>视频学习</button>', '<a class="nav-button" href="browser.html" target="browser-preview"><svg aria-hidden="true"><use href="#i-video"/></svg>浏览器扩展 ↗</a>')
replace_once('<button class="tool" data-nav="video"><span class="tool-icon"><svg aria-hidden="true"><use href="#i-video"/></svg></span><svg class="arrow" aria-hidden="true"><use href="#i-arrow"/></svg><h3>陪你看懂视频</h3><p>停在不懂的地方<br>带着当前内容直接问</p></button>', '<a class="tool" href="browser.html" target="browser-preview"><span class="tool-icon"><svg aria-hidden="true"><use href="#i-video"/></svg></span><svg class="arrow" aria-hidden="true"><use href="#i-arrow"/></svg><h3>去浏览器边看边问</h3><p>在视频旁打开助手浮窗<br>有用的解释存回这里 ↗</p></a>')
replace_once('<button class="text-link" data-nav="video">回到片段 →</button>', '<a class="text-link" href="browser.html?at=755" target="browser-preview">浏览器中回看 ↗</a>')
start = source.index('<section class="view video-content"')
end = source.index('\n</main>', start)
source = source[:start] + source[end:]
replace_once('<div class="theme-note"><span><strong id="direction-name">A 清透书桌</strong>　<span id="direction-note">浅灰白与克制的淡紫，细边框、舒展留白；偏轻巧的日常学习工具。</span></span><a href="comparison.html">打开三套并排对比</a></div>', '<div class="theme-note"><span><strong>A 清透书桌 · 已选方向</strong>　桌面软件保存课程资料、笔记和收藏；浏览器中的浮窗负责随看随问。</span><a href="browser.html" target="browser-preview">查看独立浏览器场景 ↗</a></div>')
replace_once('<div class="source">来源定位与个人补充可以保留在笔记旁边。以上内容为设计用合成示例。</div>', '<div class="source">来源定位与个人补充可以保留在笔记旁边。以上内容为设计用合成示例。</div><section class="video-note" id="video-note" hidden><div class="eyebrow">来自浏览器的收藏 · 联动示意</div><h3>为什么选 u = x？</h3><p>x 求导会变成 1，而 eˣ 积分后仍是 eˣ，因此剩下的积分更容易处理。</p><a class="text-link" href="browser.html?at=755" target="browser-preview">在浏览器回看原片段 · 12:35 ↗</a><div class="source">此卡片为页面跳转演示，尚未接入真实扩展通信或笔记存储。</div></section>')
replace_once('</style>', '.nav-button,.tool,.text-link{text-decoration:none}.surface-links{display:flex;gap:10px;align-items:center;font-size:12px}.surface-links>*{padding:11px 14px;border:1px solid #d8d5e0;border-radius:8px;text-decoration:none;background:white}.surface-links span{background:#292632;color:white;border-color:#292632}.scene-switch>a{margin-left:auto;font-size:12px;color:#6150ad;padding:8px}.video-note{border:1px solid var(--line);border-radius:12px;padding:20px;background:var(--panel);margin-top:24px}@media(max-width:700px){.surface-links{margin-top:15px;flex-wrap:wrap}.scene-switch>a{margin-left:0}.preview-head h1{font-size:21px}}\n</style>')
start = source.index('<script>')
end = source.index('</script>', start) + len('</script>')
source = source[:start] + '''<script>
(()=>{'use strict';let timer;const toast=message=>{document.querySelector('#toast').textContent=message;clearTimeout(timer);timer=setTimeout(()=>document.querySelector('#toast').textContent='',5000)};
function setScene(scene){if(!['home','reader'].includes(scene))return;document.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==scene);document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===scene)));document.querySelectorAll('[data-nav]').forEach(b=>{const active=b.classList.contains('nav-button')&&b.dataset.nav===scene;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});document.querySelector('#breadcrumb-top').textContent='工作空间 / '+({home:'工具首页',reader:'笔记整理'})[scene];document.querySelector('#search').disabled=scene!=='home'}
document.querySelectorAll('[data-scene]').forEach(b=>b.addEventListener('click',()=>setScene(b.dataset.scene)));document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>setScene(b.dataset.nav)));document.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',()=>toast(b.dataset.demo)));document.querySelector('#explain').addEventListener('click',()=>{const box=document.querySelector('#sample-answer');box.hidden=!box.hidden});document.querySelector('#search').addEventListener('input',e=>document.querySelectorAll('[data-search]').forEach(r=>r.hidden=!r.dataset.search.includes(e.target.value.trim())));document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setScene('home');document.querySelector('#search').focus()}if(e.key==='Escape')document.querySelector('#toast').textContent=''});const p=new URLSearchParams(location.search);setScene(p.get('scene')||'home');if(p.get('from')==='video'){setScene('reader');document.querySelector('#video-note').hidden=false;const t=Math.max(0,Math.min(2300,Math.round(Number(p.get('at'))||755))),link=document.querySelector('#video-note a');link.href='browser.html?at='+t;link.textContent='在浏览器回看原片段 · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' ↗'}
})();
</script>''' + source[end:]
assert 'data-view="video"' not in source
assert 'class="video-board"' not in source
assert 'data-nav="video"' not in source
(root / 'index.html').write_text(source, encoding='utf-8')
print('已生成 v0.2 桌面样稿：移除内部视频场景，外链独立 browser.html。')
