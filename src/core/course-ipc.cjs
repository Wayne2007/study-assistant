'use strict';
const L = require('./course-library.cjs'),
  A = require('./assistant.cjs');
function installCourse({ store, handle, job, settingsRead, requestAI, progress, isBusy }) {
  const replies = new Map();
  handle('course-map', (input) => {
    if (isBusy()) throw Error('请等待当前任务完成。');
    const response = require('./course-map.cjs').buildMap(store.data, input);
    const id = require('node:crypto').randomUUID();
    // Persist just the local outline, never an SVG or duplicate source text.
    const course = store.data.courses.find(c => c.id === input.courseId);
    const previous = course.coverMap;
    course.coverMap = response.tree;
    try { store.save(); }
    catch (error) {
      if (previous) course.coverMap = previous;
      else delete course.coverMap;
      throw error;
    }
    replies.set(input.courseId + ':map', { ...response, id });
    return { ...response, id };
  });
  handle('course-preview', (input) => L.select(store.data, input).info);
  handle('course-related', (courseId, key) => L.related(store.data, courseId, key));
  handle('course-edit', (courseId, op, input) => {
    if (isBusy()) throw Error('请等待当前任务完成。');
    return L.edit(store, courseId, op, input);
  });
  handle('course-generate', (input) =>
    job(async (signal) => {
      const settings = settingsRead(true);
      const response = await L.generate(
        store.data,
        input,
        (m, o) => requestAI(settings, m, o),
        signal,
        progress
      );
      const id = require('node:crypto').randomUUID();
      replies.set(input.courseId + ':' + input.mode, { ...response, id });
      return { ...response, id };
    })
  );
  handle('course-save', (courseId, id, mode) => {
    const result = replies.get(courseId + ':' + mode);
    if (!result || result.id !== id) throw Error('这份回答已经保存或被新回答替换。');
    const n = A.saveNote(
      store,
      { courseId, title: result.title, content: result.content },
      { kind: 'collection', title: result.title, refs: result.refs, cited: result.cited }
    );
    replies.delete(courseId + ':' + mode);
    return n.id;
  });
}
module.exports = { installCourse };
