import { problem, isValid, keyOf } from '../core/question.js';
const KEY = 'reviewer:v1:bank';

function raw() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    const list = JSON.parse(text);
    return Array.isArray(list) ? list : [];
  } catch {
    // Keep a copy before a later save replaces unreadable data.
    try { if (text) localStorage.setItem(`${KEY}:corrupt`, text); } catch { /* blocked */ }
    return [];
  }
}
const usable = q => isValid(q) && q.id && q.tags;
export const getBank = () => raw().filter(usable);
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}

/** Adds a question to a topic, or updates the one with the same id. Returns '' or a message. */
export function saveQuestion(input, tags, date, id) {
  const error = problem(input);
  if (error) return error;
  const all = raw();
  if (getBank().some(q => q.id !== id && q.tags.topic === tags.topic && keyOf(q) === keyOf(input)))
    return 'This topic already has that question.';
  const at = id ? all.findIndex(q => q?.id === id) : -1;
  if (id && at < 0) return 'This question was deleted. Cancel and add it again.';
  const old = all[at];
  const saved = { ...input, id: id ?? `my-${Date.now()}-${all.length}`, revision: (old?.revision ?? 0) + 1,
    tags, status: 'verified', verifiedBy: 'you', verifiedOn: date };
  if (at < 0) all.push(saved); else all[at] = saved;
  return write(all) ? '' : 'Not saved. Browser storage is full or blocked.';
}
export const removeQuestion = id => write(raw().filter(q => q?.id !== id));

/** Relinks a question saved before questions belonged to topics. */
export const moveQuestion = (id, place) =>
  write(raw().map(q => (q?.id === id ? { ...q, tags: { ...q.tags, ...place } } : q)));

/** Keeps older, unlinked questions available on the exam page under their typed subject. */
export function withBank(content) {
  const subjects = new Map(getBank().filter(q => q.tags.subject.startsWith('my:'))
    .map(q => [q.tags.subject, q.subjectTitle]));
  return { ...content, subjects: [...content.subjects,
    ...[...subjects].map(([id, title]) => ({ data: { id, title: `${title} (saved)` } }))] };
}

/** Every stored entry, including any this version cannot read, so a restore keeps them. */
export const storedEntries = raw;
/** One write: it either succeeds completely or leaves the old data in place. */
export const replaceEntries = write;
