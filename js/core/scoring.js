const clean = v => String(v).trim().replace(/\s+/g, ' ').toLowerCase();

const lines = v => String(v).split('\n').map(clean).filter(Boolean);

/** One point per question: enumeration and matching must be entirely right. */
export function isCorrect(q, answer) {
  if (answer === undefined) return false;
  if (q.type === 'identification') return q.answer.some(a => clean(a) === clean(answer));
  if (q.type === 'matching') return q.pairs.every((p, i) => answer[i] === p.right);
  if (q.type !== 'enumeration') return answer === q.answer;
  // Any order; "a|b" in an item means either wording counts.
  const given = lines(answer);
  const left = q.answer.map(item => item.split('|').map(clean));
  return given.length === left.length && given.every(word => {
    const i = left.findIndex(variants => variants.includes(word));
    return i >= 0 && left.splice(i, 1).length === 1;
  });
}

export function answerText(q, v) {
  if (v === undefined) return 'No answer';
  if (q.type === 'multiple-choice') return q.choices.find(c => c.id === v)?.text;
  if (q.type === 'true-false') return v ? 'True' : 'False';
  if (q.type === 'matching') return q.pairs.map((p, i) => `${p.left}: ${v[i] || '(blank)'}`).join('; ');
  return q.type === 'enumeration' ? String(v).split('\n').filter(s => s.trim()).join(', ') : v;
}
export const correctText = q => q.type === 'matching' ? answerText(q, q.pairs.map(p => p.right))
  : q.type === 'enumeration' ? q.answer.map(a => a.split('|')[0]).join(', ')
  : answerText(q, q.type === 'identification' ? q.answer[0] : q.answer);

export function score(questions, answers) {
  const correct = questions.filter(q => isCorrect(q, answers[q.id])).length;
  const total = questions.length;
  return { correct, total, percent: total ? (100 * correct / total).toFixed(1) : '0.0' };
}
