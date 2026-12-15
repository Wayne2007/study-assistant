/* window.MindMap.render(tree) — 横向思维导图 SVG，无外部依赖 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', XMLNS = 'http://www.w3.org/2000/xmlns/';
  const C = {
    paper: '#f7f4ec', cream: '#fffcf4', ink: '#153b2e', inkDark: '#0c271e', orange: '#dd812f',
    text: '#403a30', muted: '#857b68', rule: '#dcd2bd', edge: '#356a57', edgeSoft: '#cfc3ab',
    serif: '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif',
    sans: '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif'
  };
  const ST = [
    { fs: 26, lh: 38, max: 300, px: 28, py: 24, fw: 700, fam: C.serif, rx: 3, fill: C.ink, stroke: C.inkDark, color: '#f8f5ea' },
    { fs: 17, lh: 27, max: 250, px: 22, py: 14, fw: 600, fam: C.serif, rx: 2, fill: C.cream, stroke: '#e3d9c4', color: '#23342d' },
    { fs: 14.5, lh: 23, max: 420, px: 0, py: 0, fw: 400, fam: C.sans, rx: 0, fill: 'none', stroke: 'none', color: C.text }
  ];
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const est = (s, fs) => { let w = 0; for (const ch of s) w += /[^\x00-\x7f]|[MW@%]/.test(ch) ? fs : fs * 0.72; return w; };
  const wrap = (text, fs, maxW) => {
    const out = []; let line = '', w = 0;
    for (const ch of String(text == null ? '' : text)) {
      if (ch === '\n') { out.push(line.trimEnd()); line = ''; w = 0; continue; }
      const cw = /[^\x00-\x7f]|[MW@%]/.test(ch) ? fs : fs * 0.72;
      if (line && w + cw > maxW) { out.push(line.trimEnd()); line = ''; w = 0; }
      if (!line && ch === ' ') continue;
      line += ch; w += cw;
    }
    if (line.trim()) out.push(line.trimEnd());
    return out.length ? out : [''];
  };
  let uid = 0;
  window.MindMap = { render };
  function render(tree) {
    const nodes = [];
    const walk = (src, depth, parent) => {
      const sp = ST[Math.min(depth, 2)], lines = wrap(src.title, sp.fs, sp.max);
      const tw = Math.max(...lines.map(l => est(l, sp.fs)));
      const w = depth === 2 ? tw : tw + sp.px * 2;
      const h = depth === 2 ? lines.length * sp.lh + 6 : lines.length * sp.lh + sp.py * 2;
      const n = { src, depth, lines, w, h, parent, children: [] };
      nodes.push(n);
      if (parent) parent.children.push(n);
      if (depth < 2) (src.children || []).forEach(c => walk(c, depth + 1, n));
      return n;
    };
    const root = walk(tree, 0, null);
    const maxW = [0, 0, 0];
    nodes.forEach(n => { maxW[n.depth] = Math.max(maxW[n.depth], n.w); });
    const colX = [72, 72 + maxW[0] + 104];
    colX[2] = colX[1] + maxW[1] + 88;
    nodes.forEach(n => { n.x = colX[n.depth]; });
    const gap = d => d === 0 ? 46 : 14;
    const measure = n => {
      if (!n.children.length) return (n.subH = n.h);
      let sum = 0;
      n.children.forEach((c, i) => { measure(c); sum += c.subH + (i ? gap(n.depth) : 0); });
      return (n.subH = Math.max(n.h, sum));
    };
    const place = (n, top) => {
      n.y = top + n.subH / 2;
      if (!n.children.length) return;
      const g = gap(n.depth), total = n.children.reduce((s, c, i) => s + c.subH + (i ? g : 0), 0);
      let y = top + (n.subH - total) / 2;
      n.children.forEach(c => { place(c, y); y += c.subH + g; });
    };
    const TOP = 76, BOT = 62;
    measure(root); place(root, TOP);
    let right = 72;
    nodes.forEach(n => { right = Math.max(right, n.x + n.w); });
    const W = Math.ceil(Math.max(right + 72, 620)), H = Math.ceil(TOP + root.subH + BOT);
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label', tree.title + ' · 思维导图');
    svg.setAttributeNS(XMLNS, 'xmlns', NS);
    const defs = el('defs'), pat = el('pattern', { id: 'rl-dots-' + (++uid), width: 24, height: 24, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(el('circle', { cx: 1.5, cy: 1.5, r: 0.9, fill: '#e7dfce' }));
    defs.appendChild(pat); svg.appendChild(defs);
    svg.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, fill: C.paper }));
    svg.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${pat.getAttribute('id')})`, opacity: 0.55 }));
    const hg = el('g');
    hg.appendChild(el('rect', { x: 72, y: 25, width: 13, height: 13, rx: 2, fill: C.orange }));
    const hL = el('text', { x: 95, y: 36.5, fill: C.muted, 'font-size': 10.5, 'font-family': C.sans, 'font-weight': 600, 'letter-spacing': 2.2 });
    hL.textContent = 'STUDY ASSISTANT  /  COURSE ARCHIVE';
    const hR = el('text', { x: W - 72, y: 36.5, fill: C.muted, 'font-size': 10, 'font-family': C.sans, 'font-weight': 500, 'letter-spacing': 1.8, 'text-anchor': 'end', opacity: 0.85 });
    hR.textContent = 'MIND MAP / ' + String(nodes.length).padStart(2, '0');
    hg.appendChild(hL); hg.appendChild(hR);
    hg.appendChild(el('line', { x1: 72, y1: 50, x2: W - 72, y2: 50, stroke: C.rule, 'stroke-width': 1 }));
    svg.appendChild(hg);
    const gl = el('g', { fill: 'none', 'stroke-linecap': 'round' });
    nodes.forEach(n => {
      if (!n.parent) return;
      const p = n.parent, x1 = p.x + p.w, y1 = p.y, x2 = n.depth === 2 ? n.x - 10 : n.x, y2 = n.y;
      const k = Math.max(30, (x2 - x1) * 0.5);
      gl.appendChild(el('path', { d: `M${x1} ${y1} C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`, stroke: n.depth === 1 ? C.edge : C.edgeSoft, 'stroke-width': n.depth === 1 ? 1.7 : 1.25 }));
      if (n.depth === 2) gl.appendChild(el('circle', { cx: x2, cy: y2, r: 2.6, fill: C.orange, stroke: 'none' }));
    });
    svg.appendChild(gl);
    nodes.forEach(n => {
      const sp = ST[Math.min(n.depth, 2)], top = n.y - n.h / 2, g = el('g');
      if (n.depth < 2) {
        g.appendChild(el('rect', { x: n.x, y: top + 4, width: n.w, height: n.h, rx: sp.rx, fill: n.depth === 0 ? '#0a2119' : '#e6ddca', opacity: n.depth === 0 ? 0.22 : 0.8 }));
        g.appendChild(el('rect', { x: n.x, y: top, width: n.w, height: n.h, rx: sp.rx, fill: sp.fill, stroke: sp.stroke, 'stroke-width': 1 }));
        g.appendChild(el('rect', { x: n.x + (n.depth === 0 ? 12 : 10), y: top + (n.depth === 0 ? 20 : 12), width: n.depth === 0 ? 4 : 3, height: Math.max(14, n.h - (n.depth === 0 ? 40 : 24)), rx: 2, fill: C.orange }));
      }
      const tx = n.depth === 2 ? n.x : n.x + sp.px, base = (n.h - (n.lines.length - 1) * sp.lh) / 2 + sp.fs * 0.35;
      const t = el('text', { x: tx, y: top + base, fill: sp.color, 'font-size': sp.fs, 'font-family': sp.fam, 'font-weight': sp.fw, 'letter-spacing': n.depth === 0 ? 0.4 : 0.2 });
      n.lines.forEach((ln, i) => { const ts = el('tspan', { x: tx, dy: i ? sp.lh : 0 }); ts.textContent = ln; t.appendChild(ts); });
      g.appendChild(t); svg.appendChild(g);
    });
    const fL = el('text', { x: 72, y: H - 24, fill: '#9c9280', 'font-size': 9.5, 'font-family': C.sans, 'letter-spacing': 2 });
    fL.textContent = 'SA   /   STUDY NOTES';
    const fR = el('text', { x: W - 72, y: H - 24, fill: '#9c9280', 'font-size': 9.5, 'font-family': C.sans, 'letter-spacing': 2, 'text-anchor': 'end' });
    fR.textContent = 'LOCAL  ·  COURSE MAP';
    svg.appendChild(fL); svg.appendChild(fR);
    return svg;
  }
})();
