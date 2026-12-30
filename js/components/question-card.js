import { h, radioGroup } from './ui.js';
import { correctText } from '../core/scoring.js';

const FILTERS = [['all', 'All Answers'], ['correct', 'Correct Answers'], ['incorrect', 'Incorrect Answers']];

/** Built-in questions get no edit or delete actions. */
export function questionCard(q, number, actions) {
  const answers = h('ul', {});
  const choices = q.type === 'true-false' ? [['True', q.answer === true], ['False', q.answer === false]]
    : q.type === 'multiple-choice' ? q.choices.map(c => [c.text, c.id === q.answer]) : null;
  // Display only: the saved question is never filtered.
  const paint = filter => answers.replaceChildren(...(choices
    ? choices.filter(([, ok]) => filter === 'all' || ok === (filter === 'correct'))
      .map(([text, ok]) => h('li', {}, `${ok ? '✓ Correct' : '✗ Incorrect'}: ${text}`))
    : [h('li', {}, `Answer: ${correctText(q)}`)]));
  paint('all');
  const button = (text, action) => {
    const el = h('button', { type: 'button', class: 'btn' }, text);
    el.addEventListener('click', action);
    return el;
  };
  const source = [q.source?.document, q.source?.location].filter(Boolean).join(', ');
  return h('div', { class: 'panel' },
    q.scenario ? h('p', {}, q.scenario) : '',
    h('p', {}, h('strong', {}, `${number}. ${q.question}`)),
    choices ? radioGroup('Show', `filter-${q.id}`, FILTERS, 'all', paint) : '',
    answers, h('p', {}, `Explanation: ${q.explanation}`),
    h('p', { class: 'muted' }, `${q.type}, ${q.tags.difficulty}.${source ? ` Source: ${source}` : ''}${actions ? '' : ' Built-in, read only.'}`),
    actions ? h('div', { class: 'actions' }, button('Edit', actions.edit), button('Delete', actions.remove)) : '');
}
