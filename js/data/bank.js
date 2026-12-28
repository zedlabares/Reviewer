import { isValid, keyOf } from '../core/generator.js';
const KEY = 'reviewer:v1:bank';

export function getBank() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter(q => isValid(q) && q.tags && q.id) : [];
  } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}
/** Approving marks a question verified by the person who reviewed it. */
export function addToBank(draft, subject, topic, date) {
  const bank = getBank();
  if (!isValid(draft)) return 'invalid';
  if (bank.some(q => keyOf(q) === keyOf(draft))) return 'duplicate';
  const { difficulty, quote, ...question } = draft;
  bank.push({ ...question, id: `my-${Date.now()}-${bank.length}`, revision: 1, subjectTitle: subject,
    tags: { subject: `my:${subject.toLowerCase()}`, chapter: 'my', topic, difficulty, skill: 'understanding' },
    status: 'verified', verifiedBy: 'you', verifiedOn: date });
  return write(bank) ? 'saved' : 'failed';
}
export const removeFromBank = test => write(getBank().filter(q => !test(q)));

/** Lets the exam page treat saved questions like other content. */
export function withBank(content) {
  const bank = getBank();
  const subjects = new Map(bank.map(q => [q.tags.subject, q.subjectTitle]));
  return { ...content,
    subjects: [...content.subjects, ...[...subjects].map(([id, title]) => ({ data: { id, title: `${title} (saved)` } }))],
    questions: [...content.questions, ...bank.map(data => ({ data }))] };
}
