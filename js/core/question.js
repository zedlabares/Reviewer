const flat = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const filled = v => typeof v === 'string' && v.trim() !== '';
const distinct = list => new Set(list.map(s => s.trim().toLowerCase())).size === list.length;
export const keyOf = q => flat(`${q.scenario ?? ''} ${q.question}`);

/** Returns the first problem with a question, or '' when it is complete. */
export function problem(q) {
  if (!filled(q?.question)) return 'Enter the question.';
  if (q.type === 'multiple-choice') {
    if (!Array.isArray(q.choices) || q.choices.length < 2 || !q.choices.every(c => filled(c?.id) && filled(c.text)))
      return 'Fill in at least 2 choices and remove empty ones.';
    if (!distinct(q.choices.map(c => c.text))) return 'Choices must be different.';
    if (q.choices.filter(c => c.id === q.answer).length !== 1) return 'Select exactly one correct answer.';
  } else if (q.type === 'true-false') {
    if (typeof q.answer !== 'boolean') return 'Select True or False.';
  } else if (q.type === 'identification' || q.type === 'enumeration') {
    const least = q.type === 'enumeration' ? 2 : 1;
    if (!Array.isArray(q.answer) || q.answer.length < least || !q.answer.every(filled))
      return least === 2 ? 'Enter at least 2 items, one per line.' : 'Enter at least one accepted answer.';
    if (!distinct(q.answer)) return 'Answers must be different.';
  } else if (q.type === 'matching') {
    if (!Array.isArray(q.pairs) || q.pairs.length < 2 || !q.pairs.every(p => filled(p?.left) && filled(p.right)))
      return 'Enter at least 2 lines written as: item = match';
    if (!distinct(q.pairs.map(p => p.left)) || !distinct(q.pairs.map(p => p.right))) return 'Each item and match must be different.';
  } else return 'Choose a question type.';
  return filled(q.explanation) ? '' : 'Enter an explanation.';
}
export const isValid = q => problem(q) === '';
