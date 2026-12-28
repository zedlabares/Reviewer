import { h, radioGroup } from './ui.js';

const FILTERS = [['all', 'All Answers'], ['correct', 'Correct Answers'], ['incorrect', 'Incorrect Answers']];

export function questionCard(q, number, { edit, remove }) {
  const answers = h('ul', {});
  const choices = q.type === 'true-false' ? [['True', q.answer === true], ['False', q.answer === false]]
    : q.type === 'multiple-choice' ? q.choices.map(c => [c.text, c.id === q.answer]) : null;
  // Display only: the saved question is never filtered.
  const paint = filter => answers.replaceChildren(...(choices
    ? choices.filter(([, ok]) => filter === 'all' || ok === (filter === 'correct'))
      .map(([text, ok]) => h('li', {}, `${ok ? '✓ Correct' : '✗ Incorrect'}: ${text}`))
    : [h('li', {}, `Accepted answer: ${q.answer.join('; ')}`)]));
  paint('all');
  const button = (text, action) => {
    const el = h('button', { type: 'button', class: 'btn' }, text);
    el.addEventListener('click', action);
    return el;
  };
  const source = [q.source?.document, q.source?.location].filter(Boolean).join(', ');
  return h('div', { class: 'panel' },
    h('p', {}, h('strong', {}, `${number}. ${q.question}`)),
    choices ? radioGroup('Show', `filter-${q.id}`, FILTERS, 'all', paint) : '',
    answers, h('p', {}, `Explanation: ${q.explanation}`),
    h('p', { class: 'muted' }, `${q.subjectTitle}, ${q.tags.topic}, ${q.tags.difficulty}.${source ? ` Source: ${source}` : ''}`),
    h('div', { class: 'actions' }, button('Edit', edit), button('Delete', remove)));
}
