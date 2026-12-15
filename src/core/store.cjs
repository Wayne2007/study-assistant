const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const VERSION = require('../../package.json').version;
const id = () => crypto.randomUUID();
function emptyLibrary() {
  return {
    schema: 1,
    version: VERSION,
    courses: [
      { id: 'calculus', name: '高等数学' },
      { id: 'linear', name: '线性代数' },
    ],
    materials: [],
    chapters: [],
    exercises: [],
  };
}
class Store {
  constructor(root) {
    this.root = root;
    fs.mkdirSync(root, { recursive: true });
    require('./database.cjs').initialize(this, emptyLibrary, VERSION);
  }
  save() {
    this.data.version = VERSION;
    this.saved = require('./database.cjs').persist(this.file, this.data, this.saved);
  }
  saveRecord(kind, item, index = 0) {
    const root = this.saved.get('["root","root"]');
    if (!root || !JSON.parse(root.json).assistant || !['assistant.notes', 'planner.profile'].includes(kind))
      return this.save();
    const key = JSON.stringify([kind, item.id ?? index]);
    const value = { kind, index, course: item.courseId ?? null, json: JSON.stringify(item) };
    this.saved = require('./database.cjs').persist(this.file, this.data, this.saved, { key, value });
  }
  snapshot() {
    return require('./library-view.cjs').libraryView(this.data);
  }
  patchExercise(exerciseId, patch) {
    return require('./learning.cjs').updateExercise(this, exerciseId, patch);
  }
  addResults(materialId, items) {
    const material = this.data.materials.find((m) => m.id === materialId);
    if (!material) throw new Error('课件不存在。');
    let added = 0;
    for (const item of items) {
      const chapterName = item.chapter.trim() || '未分章';
      const chapter = require('./learning.cjs').findOrCreateChapter(this, material.courseId, chapterName);
      const fingerprint = crypto.createHash('sha256').update(item.problem.replace(/\s/g, '')).digest('hex');
      if (
        this.data.exercises.some(
          (e) =>
            e.materialId === materialId &&
            e.fingerprint === fingerprint &&
            e.sourcePages.some((p) => item.sourcePages.includes(p))
        )
      )
        continue;
      this.data.exercises.push({
        ...item,
        ...require('../ui/study-format.js').normalize(item),
        id: id(),
        materialId,
        courseId: material.courseId,
        chapterId: chapter.id,
        fingerprint,
        included: true,
        mastery: 'new',
        notes: '',
        chats: [],
        contentVersion: 1,
        revisions: [],
        attempts: [],
        verification: '仅 AI 推导，未计算复核',
        createdAt: new Date().toISOString(),
      });
      added++;
    }
    this.save();
    return added;
  }
}
module.exports = { Store, VERSION, emptyLibrary, id };
