const flat = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const filled = v => typeof v === 'string' && v.trim() !== '';
export const keyOf = q => flat(`${q.scenario ?? ''} ${q.question}`);

/** Returns the first problem with a question, or '' when it is complete. */
export function problem(q) {
  if (!filled(q?.question)) return 'Enter the question.';
  if (q.type === 'multiple-choice') {
    if (!Array.isArray(q.choices) || q.choices.length < 2 || !q.choices.every(c => filled(c?.id) && filled(c.text)))
      return 'Fill in at least 2 choices and remove empty ones.';
    if (new Set(q.choices.map(c => c.text.trim().toLowerCase())).size !== q.choices.length) return 'Choices must be different.';
    if (q.choices.filter(c => c.id === q.answer).length !== 1) return 'Select exactly one correct answer.';
  } else if (q.type === 'true-false') {
    if (typeof q.answer !== 'boolean') return 'Select True or False.';
  } else if (q.type === 'identification') {
    if (!Array.isArray(q.answer) || !q.answer.length || !q.answer.every(filled)) return 'Enter at least one accepted answer.';
  } else return 'Choose a question type.';
  return filled(q.explanation) ? '' : 'Enter an explanation.';
}
export const isValid = q => problem(q) === '';
