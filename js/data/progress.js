// Stores ids, ratings and scores only; lesson text stays in the JSON files.
const KEY = 'reviewer:v1:progress';
const LOG = 'reviewer:v1:activity';

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = v => (Array.isArray(v) ? v : []);

function read(key, fallback) {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
    return JSON.parse(raw) ?? fallback;
  } catch {
    // Keep a copy of unreadable data before anything overwrites it.
    try { if (raw) localStorage.setItem(`${key}:corrupt`, raw); } catch { /* storage blocked */ }
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

/** Drops damaged fields so pages never crash on bad data. */
function clean(value) {
  const { flash, quiz, best, completed } = obj(value);
  const cards = Object.fromEntries(Object.entries(obj(flash?.cards))
    .filter(([, c]) => typeof c?.due === 'string' && c.reviews > 0));
  return {
    flash: { ...obj(flash), order: arr(flash?.order), seen: arr(flash?.seen), cards },
    quiz: Number.isInteger(quiz?.index) && quiz.index >= 0 && quiz.answers && typeof quiz.answers === 'object' ? quiz : undefined,
    best: best?.total > 0 && best.correct >= 0 && best.correct <= best.total ? best : undefined,
    completed: completed === true,
  };
}

export const getTopic = id => clean(obj(read(KEY, {}))[id]);
export const getAll = () => Object.fromEntries(Object.entries(obj(read(KEY, {}))).map(([id, v]) => [id, clean(v)]));
export const isComplete = id => getTopic(id).completed;

/** Returns false when the browser refuses to save. */
export function saveTopic(id, change) {
  const all = obj(read(KEY, {}));
  all[id] = { ...obj(all[id]), ...change };
  return write(KEY, all);
}

export const getActivity = () => arr(read(LOG, [])).filter(e =>
  ['review', 'quiz', 'completed', 'exam'].includes(e?.type) && typeof e.date === 'string');

/** Newest first. Reviews of one topic on one day share an entry. */
export function logActivity(entry) {
  const log = getActivity();
  if (entry.type === 'review') {
    const i = log.findIndex(e => e.type === 'review' && e.topic === entry.topic && e.date === entry.date);
    entry.count = 1 + (i >= 0 ? log.splice(i, 1)[0].count : 0);
  }
  return write(LOG, [entry, ...log].slice(0, 200));
}

export function resetProgress() {
  try {
    for (const k of [KEY, LOG, 'reviewer:v1:exam', 'reviewer:v1:exams']) { localStorage.removeItem(k); localStorage.removeItem(`${k}:corrupt`); }
    return true;
  } catch { return false; }
}
