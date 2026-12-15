'use strict';
// Keep document bodies, answer transcripts and restore payloads in the main process.
function libraryView(data) {
  const { assistant: a, trash = [], ...root } = data;
  const view = { ...root, trash: trash.map(({ bundle, ...meta }) => meta) };
  if (a) {
    const { profile, plan, history = [], ...planner } = a.planner;
    view.assistant = {
      schema: a.schema,
      videoAnswers: a.videoAnswers.slice(-20).map(({ id, question, at }) => ({ id, title: question, at })),
      notes: a.notes.map(({ revisions, content, ...n }) => ({
        ...n,
        revisions: revisions.map(({ version, at }) => ({ version, at })),
      })),
      documents: a.documents.map(({ text, ...d }) => ({ ...d, chars: text.length })),
      planner: {
        ...planner,
        profile: { ...profile, attachments: profile.attachments.map(({ text, dataUrl, ...x }) => x) },
        plan: plan && { ...plan, profile: undefined },
        history: history.map((h) => ({ at: h.at, plan: !!h.plan })),
      },
    };
  }
  return structuredClone(view);
}
module.exports = { libraryView };
