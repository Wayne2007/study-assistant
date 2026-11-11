const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const VERSION = require('../../package.json').version;
const id = () => crypto.randomUUID();
function emptyLibrary() {
  return { schema: 1, version: VERSION, courses: [
    { id: 'calculus', name: '高等数学' }, { id: 'linear', name: '线性代数' }
  ], materials: [], chapters: [], exercises: [] };
}
class Store {
  constructor(root) {
    this.root = root;
    fs.mkdirSync(root, { recursive: true });
    this.file = path.join(root, 'library.json');
    let migrated=false;
    if (fs.existsSync(this.file)) {
      try {
        this.data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        if (this.data.schema !== 1 || !['courses', 'materials', 'chapters', 'exercises'].every(k => Array.isArray(this.data[k]))) throw Error();
      } catch { throw new Error('本地题库无法读取。为保护原数据，软件没有覆盖它，请从 library.json.bak 恢复或联系维护者。'); }
      if(this.data.version!==VERSION) {
        migrated=true;
        const backupDir=path.join(root,'backups');fs.mkdirSync(backupDir,{recursive:true});
        const backup=path.join(backupDir,`before-${VERSION}-${Date.now()}.json`);fs.copyFileSync(this.file,backup);
      }
    } else { this.data = emptyLibrary(); }
    require('./learning.cjs').initializeLearning(this.data);
    if(!fs.existsSync(this.file)||migrated)this.save();
  }
  save() {
    this.data.version = VERSION;
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    if (fs.existsSync(this.file)) fs.copyFileSync(this.file, this.file + '.bak');
    fs.renameSync(tmp, this.file);
  }
  snapshot() { return structuredClone(this.data); }
  patchExercise(exerciseId, patch) {
    return require('./learning.cjs').updateExercise(this,exerciseId,patch);
  }
  addResults(materialId, items) {
    const material = this.data.materials.find(m => m.id === materialId);
    if (!material) throw new Error('课件不存在。');
    let added = 0;
    for (const item of items) {
      const chapterName = item.chapter.trim() || '未分章';
      const chapter = require('./learning.cjs').findOrCreateChapter(this,material.courseId,chapterName);
      const fingerprint = crypto.createHash('sha256').update(item.problem.replace(/\s/g, '')).digest('hex');
      if (this.data.exercises.some(e => e.materialId === materialId && e.fingerprint === fingerprint && e.sourcePages.some(p => item.sourcePages.includes(p)))) continue;
      this.data.exercises.push({ ...item, ...require('../ui/study-format.js').normalize(item), id: id(), materialId, courseId: material.courseId,
        chapterId: chapter.id, fingerprint, included: true,
        mastery: 'new', notes: '', chats: [], contentVersion:1,revisions:[],attempts:[],verification: '仅 AI 推导，未计算复核', createdAt: new Date().toISOString() });
      added++;
    }
    this.save();
    return added;
  }
}
module.exports = { Store, VERSION, emptyLibrary, id };
