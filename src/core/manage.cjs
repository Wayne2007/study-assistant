const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const learning = require('./learning.cjs');
const tables = {
  course: 'courses',
  note: 'notes',
  document: 'documents',
  material: 'materials',
  exercise: 'exercises',
  knowledge: 'knowledge',
  chapter: 'chapters',
  group: 'similarGroups',
};
const labels = {
  course: '课程',
  note: '课程笔记',
  document: '文字资料',
  material: '课件',
  exercise: '题目',
  knowledge: '笔记',
  chapter: '章节',
  group: '变式组',
};
function owner(data, table) {
  return ['notes', 'documents'].includes(table) ? data.assistant : data;
}
function locate(data, kind, id) {
  if (!tables[kind] || typeof id !== 'string') throw Error('内容类型或标识无效。');
  const item = (owner(data, tables[kind])?.[tables[kind]] || []).find((x) => x.id === id);
  if (!item) throw Error('内容不存在或已删除。');
  return item;
}
function deletionPlan(data, kind, id) {
  const item = locate(data, kind, id),
    bundle = {};
  for (const table of Object.values(tables)) bundle[table] = [];
  bundle[tables[kind]] = [item];
  if (kind === 'material' || kind === 'chapter')
    for (const table of ['exercises', 'knowledge'])
      bundle[table] = data[table].filter((x) => x[kind === 'material' ? 'materialId' : 'chapterId'] === id);
  if (kind === 'course') {
    if (data.courses.length <= 1) throw Error('请至少保留一门课程。');
    for (const table of [
      'materials',
      'chapters',
      'exercises',
      'knowledge',
      'notes',
      'documents',
      'similarGroups',
    ])
      bundle[table] = (owner(data, table)?.[table] || []).filter((x) => x.courseId === id);
  }
  const ids = new Set(bundle.exercises.map((x) => x.id));
  if (kind !== 'group' && kind !== 'course')
    bundle.similarGroups = (data.similarGroups || []).filter((g) => g.exerciseIds.some((x) => ids.has(x)));
  return {
    kind,
    id,
    label: labels[kind],
    title: item.name || item.title,
    courseId: kind === 'course' ? id : item.courseId,
    counts: Object.fromEntries(Object.entries(bundle).map(([k, v]) => [k, v.length])),
    bundle,
  };
}
function checkpoint(store, action) {
  const dir = path.join(store.root, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${action}-${Date.now()}-${crypto.randomUUID()}.json`);
  fs.writeFileSync(file, JSON.stringify(store.data, null, 2), 'utf8');
}
function removeItem(store, kind, id) {
  const plan = deletionPlan(store.data, kind, id);
  checkpoint(store, 'before-delete');
  const previous = structuredClone(store.data);
  try {
    const entry = {
      id: crypto.randomUUID(),
      kind,
      title: plan.title,
      courseId: plan.courseId,
      at: new Date().toISOString(),
      counts: plan.counts,
      bundle: structuredClone(plan.bundle),
    };
    store.data.trash ||= [];
    store.data.trash.push(entry);
    for (const [table, items] of Object.entries(plan.bundle)) {
      const ids = new Set(items.map((x) => x.id));
      if (!ids.size) continue;
      const target = owner(store.data, table);
      target[table] = target[table].filter((x) => !ids.has(x.id));
    }
    const planner = store.data.assistant?.planner;
    if (planner && plan.bundle.documents.length) {
      planner.profile.attachments = planner.profile.attachments.filter(
        (x) => !plan.bundle.documents.some((d) => d.id === x.id)
      );
      planner.contextStart = planner.chat.length;
      planner.detachPlan = true;
    }
    store.save();
    return entry.id;
  } catch (error) {
    if (previous.assistant && store.data.assistant) {
      Object.assign(store.data.assistant, previous.assistant);
      previous.assistant = store.data.assistant;
    }
    store.data = previous;
    throw error;
  }
}
function restoreTrash(store, id) {
  const entry = store.data.trash?.find((x) => x.id === id);
  if (!entry) throw Error('回收站记录不存在。');
  const bundle = entry.bundle;
  if (entry.kind !== 'course' && !store.data.courses.some((c) => c.id === entry.courseId))
    throw Error('请先恢复所属课程。');
  if (bundle.courses?.some((c) => store.data.courses.some((x) => x.name === c.name)))
    throw Error('已有同名课程，请先重命名。');
  const has = (table, key) =>
    !key ||
    (store.data[table] || []).some((x) => x.id === key) ||
    (bundle[table] || []).some((x) => x.id === key);
  for (const table of ['exercises', 'knowledge'])
    for (const item of bundle[table] || []) {
      if (!has('materials', item.materialId) || !has('chapters', item.chapterId))
        throw Error('请先从回收站恢复所属课件和章节，再恢复此条内容。');
    }
  for (const [table, items] of Object.entries(bundle))
    if (
      table !== 'similarGroups' &&
      items.some((item) => (owner(store.data, table)?.[table] || []).some((x) => x.id === item.id))
    )
      throw Error('恢复内容与现有标识冲突，未覆盖现有内容。');
  for (const c of bundle.chapters || [])
    if (
      !c.archived &&
      store.data.chapters.some(
        (x) =>
          !x.archived &&
          x.courseId === c.courseId &&
          learning.chapterKey(x.name) === learning.chapterKey(c.name)
      )
    )
      throw Error('已有同名章节，请先重命名现有章节再恢复。');
  for (const m of bundle.materials || [])
    if (m.hash && store.data.materials.some((x) => x.hash === m.hash && x.courseId === m.courseId))
      throw Error('相同课件已重新导入，请先将新导入的副本移入回收站，再恢复原课件。');
  checkpoint(store, 'before-restore');
  const previous = structuredClone(store.data);
  try {
    for (const table of ['courses', 'materials', 'chapters', 'exercises', 'knowledge', 'notes', 'documents'])
      if (bundle[table]?.length) owner(store.data, table)[table].push(...structuredClone(bundle[table]));
    store.data.pendingGroupRestores ||= [];
    for (const g of bundle.similarGroups || [])
      if (!store.data.pendingGroupRestores.some((x) => x.id === g.id))
        store.data.pendingGroupRestores.push(structuredClone(g));
    store.data.pendingGroupRestores = store.data.pendingGroupRestores.filter((g) => {
      if (store.data.similarGroups.some((x) => x.id === g.id)) return false;
      if (!g.exerciseIds.every((eid) => store.data.exercises.some((e) => e.id === eid))) return true;
      store.data.similarGroups.push(g);
      return false;
    });
    store.data.trash = store.data.trash.filter((x) => x.id !== id);
    store.save();
  } catch (error) {
    if (previous.assistant && store.data.assistant) {
      Object.assign(store.data.assistant, previous.assistant);
      previous.assistant = store.data.assistant;
    }
    store.data = previous;
    throw error;
  }
}
function deletedItems(data, table, mid) {
  return (data.trash || []).flatMap((t) => t.bundle[table] || []).filter((x) => x.materialId === mid);
}
function prepareRegeneration(store, mid, scope = 'all') {
  if (!['all', 'notes'].includes(scope)) throw Error('重新整理范围无效。');
  const m = locate(store.data, 'material', mid);
  checkpoint(store, 'before-regenerate');
  const units = (m.contentMap?.units || []).filter((u) => scope === 'all' || u.kind !== 'exercise');
  for (const u of units) {
    const table = u.kind === 'exercise' ? 'exercises' : 'knowledge';
    // A deleted whole unit remains deleted. Restore it explicitly in the bin.
    if (
      deletedItems(store.data, table, mid).some((x) => x.unitId === u.id) &&
      !store.data[table].some((x) => x.materialId === mid && x.unitId === u.id)
    )
      continue;
    Object.assign(u, { done: false, retryRequested: true, skipped: false, skipReason: '', lastError: '' });
  }
  if (m.contentMap) {
    m.contentMap.fullDone = m.contentMap.units.every((u) => u.done);
    m.contentMap.notesDone = m.contentMap.units.filter((u) => u.kind !== 'exercise').every((u) => u.done);
  }
  m.status = 'partial';
  m.lastError = '';
  store.save();
}
function refreshUnit(store, mid, unit, items) {
  const table = unit.kind === 'exercise' ? 'exercises' : 'knowledge';
  // Plan all matches before mutating. An uncertain match must never overwrite
  // another question's personal notes or review history.
  const old = store.data[table].filter((x) => x.materialId === mid && x.unitId === unit.id);
  const key = (x) => (unit.kind === 'exercise' ? String(x.problem).replace(/\s/g, '') : x.title.trim());
  const deleted = deletedItems(store.data, table, mid).filter((x) => x.unitId === unit.id);
  const incoming = items.filter((x) => !deleted.some((d) => key(d) === key(x) || d.title === x.title));
  const used = new Set(),
    pairs = [],
    unmatched = [];
  for (const item of incoming) {
    const exact = old.filter((x) => !used.has(x.id) && key(x) === key(item));
    const candidates = exact.length ? exact : old.filter((x) => !used.has(x.id) && x.title === item.title);
    if (candidates.length > 1) throw Error('重新整理的条目对应关系不明确，旧内容未覆盖，请逐条重新整理。');
    if (candidates.length) {
      used.add(candidates[0].id);
      pairs.push([candidates[0], item]);
    } else unmatched.push(item);
  }
  const remaining = old.filter((x) => !used.has(x.id));
  if (remaining.length === 1 && unmatched.length === 1 && !deleted.length) {
    pairs.push([remaining.pop(), unmatched.pop()]);
  }
  // With a partially deleted unit, a renamed unmatched result could be the
  // deleted item. Do not recreate it under a new name.
  if (deleted.length) unmatched.length = 0;
  if (remaining.length && unmatched.length)
    throw Error('重新整理的条目对应关系不明确，旧内容未覆盖，请逐条重新整理。');
  const previous = structuredClone(store.data),
    temp = {
      data: structuredClone(store.data),
      save() {},
      snapshot() {
        return structuredClone(this.data);
      },
    };
  let added = 0;
  for (const [oldItem, item] of pairs) {
    if (table === 'exercises') {
      const fields = [
        'title',
        'problem',
        'hint',
        'approach',
        'steps',
        'answer',
        'pitfalls',
        'method',
        'tags',
        'difficultyLevel',
        'selectionReason',
        'uncertainty',
        'sourcePages',
        'verificationChecks',
      ];
      learning.updateExercise(
        temp,
        oldItem.id,
        Object.fromEntries(fields.filter((k) => k in item).map((k) => [k, item[k]])),
        'regenerate'
      );
      temp.data.exercises.find((x) => x.id === oldItem.id).fingerprint = crypto
        .createHash('sha256')
        .update(key(item))
        .digest('hex');
    } else learning.editKnowledge(temp, oldItem.id, item);
  }
  if (unmatched.length) {
    if (table === 'exercises')
      added = require('./store.cjs').Store.prototype.addResults.call(
        temp,
        mid,
        unmatched.map((x) => ({ ...x, unitId: unit.id }))
      );
    else added = learning.addKnowledge(temp, mid, unit.id, unmatched);
  }
  // Keep missing old items: AI omission is not permission to delete.
  for (const tableName of ['chapters', table]) store.data[tableName] = temp.data[tableName];
  try {
    store.save();
  } catch (error) {
    if (previous.assistant && store.data.assistant) {
      Object.assign(store.data.assistant, previous.assistant);
      previous.assistant = store.data.assistant;
    }
    store.data = previous;
    throw error;
  }
  return { added, updated: pairs.length, retained: remaining.length };
}
module.exports = { deletionPlan, removeItem, restoreTrash, prepareRegeneration, refreshUnit, checkpoint };
