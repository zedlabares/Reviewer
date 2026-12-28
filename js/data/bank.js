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

/** Adds a question, or updates the one with the same id. Returns '' or a message. */
export function saveQuestion(input, { subject, topic, difficulty }, date, id) {
  const error = problem(input);
  if (error) return error;
  const all = raw();
  if (getBank().some(q => q.id !== id && keyOf(q) === keyOf(input))) return 'This question is already in the Question Bank.';
  const at = id ? all.findIndex(q => q?.id === id) : -1;
  if (id && at < 0) return 'This question was deleted. Cancel and add it again.';
  const old = all[at];
  const saved = { ...old, ...input, id: id ?? `my-${Date.now()}-${all.length}`, revision: (old?.revision ?? 0) + 1,
    subjectTitle: subject, tags: { ...old?.tags, subject: `my:${subject.toLowerCase()}`, chapter: 'my', topic, difficulty,
      skill: old?.tags?.skill ?? 'understanding' }, status: 'verified', verifiedBy: 'you', verifiedOn: date };
  if (saved.type !== 'multiple-choice') delete saved.choices;
  delete saved.choiceNotes;
  if (at < 0) all.push(saved); else all[at] = saved;
  return write(all) ? '' : 'Not saved. Browser storage is full or blocked.';
}
export const removeQuestion = id => write(raw().filter(q => q?.id !== id));

/** Lets the exam page treat saved questions like other content. */
export function withBank(content) {
  const bank = getBank();
  const subjects = new Map(bank.map(q => [q.tags.subject, q.subjectTitle]));
  return { ...content,
    subjects: [...content.subjects, ...[...subjects].map(([id, title]) => ({ data: { id, title: `${title} (saved)` } }))],
    questions: [...content.questions, ...bank.map(data => ({ data }))] };
}
