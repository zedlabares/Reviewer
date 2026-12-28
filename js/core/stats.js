import { isDifficult, isDue, day } from './spaced-repetition.js';

const list = v => (Array.isArray(v) ? v : []);
export const percent = (part, whole) => (whole ? Math.round(100 * part / whole) : 0);

/** Counts only topics and cards that still exist in the content files. */
export function stats(content, progress, activity, today = day()) {
  const group = topics => ({ topics, total: topics.length, done: topics.filter(t => t.completed).length });
  const subjects = content.subjects.map(({ data }) => {
    const chapters = list(data.chapters).map(c => ({ title: c.title, ...group(list(c.topics).map(t => ({
      id: t.id, title: t.title, completed: progress[t.id]?.completed === true, best: progress[t.id]?.best }))) }));
    return { title: data.title, chapters, ...group(chapters.flatMap(c => c.topics)) };
  });
  const all = group(subjects.flatMap(s => s.topics));
  const names = new Map(all.topics.map(t => [t.id, t.title]));
  const cards = content.cards.map(c => progress[c.data.topic]?.flash.cards[c.data.id]).filter(Boolean);
  const best = all.topics.map(t => t.best).filter(Boolean);
  const recent = activity.filter(e => names.has(e.topic)).map(e => ({ ...e, title: names.get(e.topic) }));
  return {
    subjects, ...all,
    chapterCount: subjects.reduce((n, s) => n + s.chapters.length, 0),
    reviewed: cards.length,
    reviews: cards.reduce((n, c) => n + c.reviews, 0),
    due: cards.filter(c => isDue(c, today)).length,
    difficult: cards.filter(isDifficult).length,
    averageBest: best.length ? percent(best.reduce((n, b) => n + b.correct / b.total, 0), best.length) : null,
    latestQuiz: recent.find(e => e.type === 'quiz'),
    recent,
  };
}
