import { h, radioGroup } from './ui.js';
import { isValid } from '../core/generator.js';

const FILTERS = [['all', 'All Answers'], ['correct', 'Correct Answers'], ['incorrect', 'Incorrect Answers']];
const choicesOf = q => q.type === 'true-false' ? [['True', q.answer === true], ['False', q.answer === false]]
  : q.type === 'multiple-choice' ? q.choices.map(c => [c.text, c.id === q.answer]) : null;

export function draftCard(draft, number, { change, remove, approve }) {
  const card = h('div', { class: 'panel' });
  let filter = 'all';
  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };

  function view() {
    const answers = h('ul', {});
    const choices = choicesOf(draft);
    // Display only: the draft itself is never filtered.
    const paint = () => answers.replaceChildren(...(choices
      ? choices.filter(([, ok]) => filter === 'all' || ok === (filter === 'correct'))
        .map(([text, ok]) => h('li', {}, `${ok ? '✓ Correct' : '✗ Incorrect'}: ${text}`))
      : [h('li', {}, `Accepted answer: ${draft.answer.join('; ')}`)]));
    paint();
    const message = h('p', { role: 'status' });
    card.replaceChildren(
      h('p', {}, h('strong', {}, `${number + 1}. ${draft.question}`)),
      choices ? radioGroup('Show', `filter-${number}`, FILTERS, filter, v => { filter = v; paint(); }) : '',
      answers,
      h('p', {}, `Explanation: ${draft.explanation}`),
      h('p', { class: 'muted' }, `${draft.difficulty}. ${draft.source.document}${draft.source.location ? `, ${draft.source.location}` : ''}. Source text: "${draft.quote}"`),
      h('div', { class: 'actions' }, button('Approve and save', () => { message.textContent = approve(); }, 'btn primary'),
        button('Edit', edit), button('Delete', () => confirm('Delete this generated question?') && remove())),
      message);
  }

  function edit() {
    const field = (label, value) => {
      const el = h('textarea', { class: 'answer', rows: 2 });
      el.value = value;
      return { el, node: h('label', { class: 'field' }, label, el) };
    };
    const question = field('Question', draft.question);
    const explanation = field('Explanation', draft.explanation);
    const choices = (draft.choices ?? []).map(c => ({ id: c.id, ...field(`Choice ${c.id.toUpperCase()}`, c.text) }));
    const answer = draft.type === 'identification' ? field('Accepted answers, one per line', draft.answer.join('\n')) : null;
    let correct = draft.answer;
    const picker = answer ? answer.node : radioGroup('Correct answer', `key-${number}`,
      draft.type === 'true-false' ? [['true', 'True'], ['false', 'False']] : draft.choices.map(c => [c.id, c.id.toUpperCase()]),
      String(draft.answer), v => { correct = draft.type === 'true-false' ? v === 'true' : v; });
    const message = h('p', { role: 'alert' });
    card.replaceChildren(question.node, ...choices.map(c => c.node), picker, explanation.node,
      h('div', { class: 'actions' }, button('Save changes', () => {
        const next = { ...draft, question: question.el.value.trim(), explanation: explanation.el.value.trim(),
          answer: answer ? answer.el.value.split('\n').map(s => s.trim()).filter(Boolean) : correct,
          ...(draft.choices && { choices: choices.map(c => ({ id: c.id, text: c.el.value.trim() })) }) };
        if (!isValid(next)) return message.textContent = 'Fill in every field and keep the choices different.';
        draft = next; change(next); view();
      }, 'btn primary'), button('Cancel', view)), message);
  }
  view();
  return card;
}
