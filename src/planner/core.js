/* 学序 v3：纯数据逻辑。界面、存储、网络均不进入本模块。 */
(function (root) {
  'use strict';
  const D = root.PlannerCatalog;
  const VERSION = '3.0.3';
  const clamp = (n, lo, hi, fallback = lo) => Math.min(hi, Math.max(lo, Number.isFinite(Number(n)) ? Number(n) : fallback));
  const str = (v, max = 2000) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const strings = (v, limit = 20) => Array.isArray(v) ? v.filter(x => typeof x === 'string').map(x => str(x)).filter(Boolean).slice(0, limit) : [];
  const clone = v => JSON.parse(JSON.stringify(v));
  const uid = prefix => prefix + '-' + (root.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
  const valid = (v, list, fallback) => list.includes(v) ? v : fallback;
  const resourceMap = new Map(D.resources.map(r => [r.id, r]));
  const sem = key => D.semesters.find(x => x.key === key) || D.semesters[0];
  const routeLabel = key => D.routes.find(x => x.key === key)?.short || key;
  const categoryLabel = key => D.categories.find(x => x.key === key)?.label || '其他';

  function course(raw = {}, index = 0) {
    return {id: str(raw.id, 100) || uid('course'), name: str(raw.name, 80) || '未命名课程',
      cat: valid(raw.cat, D.categories.map(c => c.key), 'major'), credit: clamp(raw.credit ?? 3, 0, 12),
      difficulty: valid(raw.difficulty, ['easy', 'mid', 'hard'], 'mid'), manual: !!raw.manual};
  }
  function suggestedCourses(major, grade) {
    const stage = sem(grade);
    if (stage.vacation) return [course({id: 'summer-project', name: '项目实践 / 科研竞赛', cat: 'contest', credit: 0}), course({id: 'summer-english', name: '英语能力提升', cat: 'english', credit: 0})];
    const match = D.coursePresets.find(p => new RegExp(p.pattern).test(major));
    return (match?.bySem[grade] || D.genericCourses[grade] || D.genericCourses.Y1F)
      .map((c, i) => course({id: grade + '-preset-' + i, name: c[0], cat: c[1], credit: c[2]}));
  }
  function attachment(a) {
    if (!a || typeof a !== 'object') return null;
    const name = str(a.name, 160) || '未命名附件';
    const base = {id: str(a.id, 100) || uid('file'), name, kind: str(a.kind, 30) || 'rules', size: clamp(a.size, 0, 12582912), note: str(a.note, 300), addedAt: str(a.addedAt, 50)};
    if (a.kind === 'image') {
      if (typeof a.dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a.dataUrl) || a.dataUrl.length > 4000000) return null;
      return {...base, kind: 'image', dataUrl: a.dataUrl, chars: 0, text: ''};
    }
    const text = str(a.text, 200000);
    return text ? {...base, text, chars: text.length} : null;
  }
  function profile(raw = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    const grade = sem(raw.grade).key;
    const routes = strings(raw.routes).filter(k => D.routes.some(r => r.key === k));
    const subjectsEdited = !!raw.subjectsEdited;
    return {name: str(raw.name, 60), schoolMode: valid(raw.schoolMode, ['none', 'tier', 'name'], 'none'),
      schoolName: str(raw.schoolName, 120), schoolTier: str(raw.schoolTier, 80), major: str(raw.major, 120), grade,
      level: valid(raw.level, ['low', 'mid', 'high'], 'mid'), routes: routes.length ? [...new Set(routes)] : ['baoyan'],
      hours: clamp(raw.hours ?? 20, 4, 60, 20), gpa: str(raw.gpa, 80), rank: str(raw.rank, 80),
      cet4: valid(raw.cet4, D.cet.map(x => x.key), 'none'), cet6: valid(raw.cet6, D.cet.map(x => x.key), 'none'),
      lab: valid(raw.lab, ['no', 'trying', 'yes', 'paper'], 'no'), contests: strings(raw.contests), note: str(raw.note, 12000),
      subjectsEdited, subjects: Array.isArray(raw.subjects) && (raw.subjects.length || subjectsEdited) ? raw.subjects.filter(s => s && typeof s === 'object').slice(0, 40).map(course) : suggestedCourses(str(raw.major), grade),
      attachments: (Array.isArray(raw.attachments) ? raw.attachments : []).slice(0, 8).map(attachment).filter(Boolean)};
  }
  const config = raw => ({provider: valid(raw?.provider, ['deepseek', 'dashscope', 'moonshot', 'zhipu', 'ollama', 'custom'], 'deepseek'),
    base: str(raw?.base, 500) || 'https://api.deepseek.com/v1', model: str(raw?.model, 120) || 'deepseek-chat',
    enabled: !!raw?.enabled, vision: !!raw?.vision, remember: !!raw?.remember, key: str(raw?.key, 500)});

  function ranking(p) {
    const stage = sem(p.grade), semesterIndex = D.semesters.indexOf(stage);
    const researchGoal = p.routes.some(r => ['baoyan', 'abroad', 'dual'].includes(r));
    let fraction = null;
    const rankPair = p.rank.match(/(\d+)\s*[/／]\s*(\d+)/);
    if (rankPair && Number(rankPair[2]) > 0) fraction = Number(rankPair[1]) / Number(rankPair[2]);
    else if (p.rank.includes('%')) fraction = parseFloat(p.rank.replace(/[^\d.]/g, '')) / 100;
    const score = parseFloat(p.gpa), academicGap = researchGoal && ((fraction != null && fraction > .2) || (score > 0 && (score <= 5 ? score < 3.4 : score < 85)) || p.level === 'low');
    const englishGap = p.cet4 === 'none' || p.cet4 === 'fail' || (researchGoal && p.cet6 !== 'gte500');
    const subjects = p.subjects.slice();
    const labDoing = ['trying', 'yes', 'paper'].includes(p.lab);
    if (!stage.vacation && researchGoal && labDoing && !subjects.some(s => s.id === 'extra-lab'))
      subjects.push(course({id: 'extra-lab', name: '推进正在参与的科研', cat: 'contest', credit: 0, difficulty: 'hard'}));
    else if (!stage.vacation && researchGoal && !p.contests.length && p.level !== 'low' && !subjects.some(s => s.cat === 'contest'))
      subjects.push(course({id: 'extra-contest', name: '启动一项科研 / 竞赛实践', cat: 'contest', credit: 0, difficulty: 'hard'}));
    if (stage.vacation && !subjects.some(s => s.cat === 'contest'))
      subjects.push(course({id: 'extra-vac', name: '暑期专项：项目 / 科研 / 语言', cat: 'contest', credit: 0}));
    const items = subjects.map(s => {
      const route = Math.max(...p.routes.map(r => D.weights[r]?.[s.cat] ?? .3));
      const term = stage.vacation ? (D.vacationFactors[s.cat] ?? .4) : (D.termFactors[s.cat]?.[p.grade] ?? .75);
      const credit = stage.vacation ? .2 : s.credit / 6;
      const gap = (academicGap && ['math', 'physics', 'cs', 'major'].includes(s.cat) ? .3 : 0) + (englishGap && s.cat === 'english' ? .35 : 0);
      const prerequisite = semesterIndex < 6 && ['math', 'cs', 'english'].includes(s.cat) ? .2 : 0;
      const total = route * .45 + term * .2 + credit * .15 + gap + prerequisite;
      const why = [`${p.routes.map(routeLabel).join(' / ')}路线关联度 ${Math.round(route * 100)}%`, stage.vacation ? '假期以能力积累为主，不计课程学分权重' : `本学期 ${s.credit} 学分，纳入投入权重`];
      if (gap) why.push(s.cat === 'english' ? '当前英语状态需要优先补强' : '成绩或排名与深造目标存在差距，优先稳住基础');
      if (prerequisite) why.push('属于后续学习的前置基础');
      if (s.id === 'extra-contest') why.push('深造目标需要实践证据，可从一个规模适合的项目起步');
      if (s.id === 'extra-lab') why.push('已在接触科研，为手上的工作留出连续投入');
      return {...s, score: total, factors: {route, term, credit, gap, prerequisite}, why};
    }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'zh-CN'));
    // 最大余数法，按半小时分配，严格留出至少 15% 弹性时间。
    const units = Math.floor(p.hours * .85 * 2), weight = items.reduce((sum, x) => sum + x.score, 0);
    const allocations = items.map((x, index) => {const exact = weight ? x.score / weight * units : 0; return {index, units: Math.floor(exact), remainder: exact % 1};});
    let remaining = units - allocations.reduce((sum, x) => sum + x.units, 0);
    for (const entry of [...allocations].sort((a, b) => b.remainder - a.remainder)) if (remaining-- > 0) entry.units++;
    items.forEach((x, i) => {x.hours = allocations[i].units / 2; x.level = i < Math.ceil(items.length / 3) ? 'high' : i < Math.ceil(items.length * 2 / 3) ? 'mid' : 'low';});
    return {semester: p.grade, budget: p.hours, planned: items.reduce((sum, x) => sum + x.hours, 0), items, aiAdjusted: false};
  }
  function adjustments(raw, base) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter(a => a && base.items.some(s => s.id === a.id) && str(a.why) && !seen.has(a.id) && seen.add(a.id)).slice(0, 3)
      .map(a => ({id: a.id, delta: clamp(a.delta, -2, 2, 0), why: str(a.why, 400)}));
  }
  function adjusted(base, raw) {
    const out = clone(base), changes = adjustments(raw, base);
    out.items.forEach((x, i) => {const a = changes.find(v => v.id === x.id); x._position = i + (a?.delta || 0); if (a) x.aiWhy = a.why;});
    out.items.sort((a, b) => a._position - b._position); out.items.forEach(x => delete x._position);
    out.aiAdjusted = changes.length > 0; return out;
  }
  function semester(raw, stage, base, preserveIds = false) {
    if (!raw || typeof raw !== 'object') throw new Error('模型返回的学习期格式不正确');
    const droppedResources = [];
    const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).filter(t => t && typeof t === 'object').slice(0, 12).map((t, i) => {
      const ids = strings(t.resourceIds || t.resources, 10), resources = ids.filter(id => resourceMap.has(id));
      droppedResources.push(...ids.filter(id => !resourceMap.has(id)));
      return {id: (preserveIds ? str(t.id, 120) : '') || stage.key + '-' + i, name: str(t.name, 120) || '未命名任务', cat: str(t.cat, 30) || '学习',
        hours: Math.round(clamp(t.hours ?? 3, .5, 40) * 2) / 2, why: str(t.why, 3000), resources: resources.slice(0, 4)};
    });
    return {key: stage.key, label: stage.label, months: stage.months, isVacation: !!stage.vacation,
      theme: str(raw.theme, 180), goals: strings(raw.goals, 8), milestones: strings(raw.milestones, 8), tasks,
      cut: str(raw.cut, 3000), risk: strings(raw.risk, 8), planned: tasks.reduce((sum, x) => sum + x.hours, 0),
      priorityAdjust: base ? adjustments(raw.priorityAdjust, base) : [], droppedResources, failed: !!raw.failed, error: str(raw.error, 1500)};
  }
  function warnings(p, terms, vision = true) {
    const result = [];
    const over = terms.filter(t => t.planned > p.hours);
    if (over.length) result.push(`${over.map(x => x.label).join('、')}的安排超过每周 ${p.hours} 小时，请减少任务或调整预算。`);
    if (terms.some(t => t.droppedResources?.length)) result.push('模型引用了目录中不存在的资源，已移除这些引用。');
    if (p.routes.includes('kaoyan') && p.routes.some(k => ['baoyan', 'abroad', 'dual', 'gongkao'].includes(k))) result.push('多条路线准备时间重叠，请明确主线，并在大四上之前确定取舍。');
    if (p.routes.includes('gongkao') && p.routes.some(k => ['baoyan', 'abroad', 'dual'].includes(k))) result.push('考公和深造的准备重点不同，请为两条路线设置明确的优先级。');
    if (!vision && p.attachments.some(a => a.kind === 'image')) result.push('当前模型未开启读图，截图内容未用于本次生成。');
    return result;
  }
  function cleanPlan(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!Array.isArray(raw.semesters) || raw.semesters.length > 11) throw new Error('备份中的规划学习期不正确');
    const seen = new Set();
    const semesters = raw.semesters.map(t => {
      if (!t || !D.semesters.some(s => s.key === t.key) || seen.has(t.key)) throw new Error('备份中包含未知或重复学习期');
      seen.add(t.key); return semester(t, sem(t.key), null, true);
    });
    const ids = semesters.flatMap(t => t.tasks.map(x => x.id));
    if (new Set(ids).size !== ids.length) throw new Error('备份中存在重复任务编号，无法安全恢复进度');
    const p = profile(raw.profile);
    delete p.attachments;
    return {source: str(raw.source, 40) || 'import', generatedAt: str(raw.generatedAt, 60), model: str(raw.model, 120), provider: str(raw.provider, 50),
      profile: p, semesters, usedAttachments: strings(raw.usedAttachments, 8), warnings: strings(raw.warnings, 30),
      priorities: null, summary: str(raw.summary), errors: strings(raw.errors, 11), failedCount: semesters.filter(s => s.failed).length};
  }
  function fresh() { return {version: VERSION, profile: profile(), plan: null, done: {}, chat: [], ai: config(), theme: 'light'}; }
  function importBackup(raw) {
    if (!raw || typeof raw !== 'object' || !raw.profile || typeof raw.profile !== 'object' || Array.isArray(raw.profile)) throw new Error('这不是有效的学习规划备份：缺少档案');
    const state = fresh(); state.profile = profile(raw.profile); state.plan = cleanPlan(raw.plan);
    const taskIds = new Set(state.plan?.semesters.flatMap(t => t.tasks.map(x => x.id)) || []);
    if (raw.done && typeof raw.done === 'object') for (const [id, done] of Object.entries(raw.done)) if (taskIds.has(id) && done === true) state.done[id] = true;
    state.chat = (Array.isArray(raw.chat) ? raw.chat : []).filter(m => m && ['user', 'ai', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .map(m => ({role: m.role === 'ai' ? 'assistant' : m.role, content: m.content.trim()}));
    state.theme = valid(raw.theme, ['light', 'dark', 'auto'], 'light');
    // 旧版 AI 修正只接受有效课程 id 和理由；重新计算本学期基线。
    if (raw.plan?.priorities?.items) {
      const base = ranking(state.profile);
      const changes = raw.plan.priorities.items.filter(x => x?.aiWhy).map(x => ({id: x.id, delta: -1, why: x.aiWhy}));
      state.plan.priorities = adjusted(base, changes);
    }
    return state;
  }
  function backup(state) {
    return {version: VERSION, exportedAt: new Date().toISOString(), profile: clone(state.profile), plan: clone(state.plan), done: clone(state.done),
      chat: state.chat.filter(m => !m.pending).map(m => ({role: m.role, content: m.content})), theme: state.theme};
  }
  function snapshot(state) {return {...backup(state), ai: {...state.ai, key: undefined}};}
  function progress(state, term) {
    const tasks = term?.tasks || state.plan?.semesters.flatMap(s => s.tasks) || [];
    const done = tasks.filter(t => state.done[t.id]).length;
    return {done, total: tasks.length, percent: tasks.length ? Math.round(done / tasks.length * 100) : 0};
  }
  function planText(state) {
    if (!state.plan) return '还没有规划。';
    const p = state.profile;
    return ['# 我的大学学习规划', `${p.major || '未填专业'} · ${p.routes.map(routeLabel).join(' / ')} · 每周 ${p.hours} 小时`,
      ...state.plan.semesters.flatMap(t => [`\n## ${t.label} · ${t.theme}`, ...(t.failed ? ['本学习期生成失败，请单独重试。'] : []), '\n目标', ...t.goals.map(x => '- ' + x),
        '\n里程碑', ...t.milestones.map(x => '- ' + x), '\n行动', ...t.tasks.flatMap(x => [`- [${state.done[x.id] ? 'x' : ' '}] ${x.name} · 每周 ${x.hours} 小时`, '  原因：' + x.why,
          ...x.resources.map(id => {const r = resourceMap.get(id); return r ? `  ${r.name}：${r.url}` : '';})]), '取舍：' + t.cut, ...t.risk.map(x => '注意：' + x)]),
      ...(state.plan.usedAttachments?.length ? ['\n参考附件：' + state.plan.usedAttachments.join('、')] : []), ...state.plan.warnings.map(x => '\n提醒：' + x)].join('\n');
  }
  function demo() {const d = importBackup(clone(D.demo)); d.profile.grade = 'Y1F'; d.plan.source = 'demo'; d.plan.priorities = ranking(d.profile); return d;}

  root.PlannerCore = {VERSION, D, clamp, str, clone, uid, sem, routeLabel, categoryLabel, course, suggestedCourses, attachment, profile, config,
    ranking, adjustments, adjusted, semester, warnings, cleanPlan, fresh, importBackup, backup, snapshot, progress, planText, demo, resourceMap};
})(globalThis);
