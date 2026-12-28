const clean = v => String(v).trim().replace(/\s+/g, ' ').toLowerCase();

export const isCorrect = (q, answer) => answer !== undefined && (q.type === 'identification'
  ? q.answer.some(a => clean(a) === clean(answer)) : answer === q.answer);

export function score(questions, answers) {
  const correct = questions.filter(q => isCorrect(q, answers[q.id])).length;
  const total = questions.length;
  return { correct, total, percent: total ? (100 * correct / total).toFixed(1) : '0.0' };
}
