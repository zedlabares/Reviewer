import { h, note } from './ui.js';
import { writtenAnswer } from './written-answer.js';
import { isCorrect, score, correctText } from '../core/scoring.js';

export function quizView(questions, saved, best, save) {
  if (!questions.length) return [note('No questions are available for this topic.')];
  const version = questions.map(q => `${q.id}:${q.revision}`).join();
  // Edited questions start a fresh attempt.
  let state = saved?.version === version ? saved : { version, index: 0, answers: {} };
  const box = h('div', {});

  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };
  const update = change => {
    state = { ...state, ...change };
    const done = state.index >= questions.length;
    const result = done ? score(questions, state.answers) : null;
    if (result && (!best || result.correct / result.total > best.correct / best.total))
      best = { correct: result.correct, total: result.total };
    save(state, best);
    draw();
    box.querySelector('[data-focus]')?.focus();
  };
  function results() {
    const r = score(questions, state.answers);
    return [
      h('h3', { tabindex: '-1', 'data-focus': true }, `Results: ${r.correct} of ${r.total} (${r.percent}%)`),
      best ? note(`Best score: ${best.correct} of ${best.total}.`) : '',
      h('ol', {}, ...questions.map(q => h('li', {},
        `${isCorrect(q, state.answers[q.id]) ? '✓ Correct' : '✗ Incorrect'}: ${q.question}`))),
      button('Retry quiz', () => update({ index: 0, answers: {} }), 'btn primary'),
    ];
  }

  function draw() {
    if (state.index >= questions.length) return box.replaceChildren(...results());
    const q = questions[state.index];
    const given = state.answers[q.id];
    const answered = given !== undefined;
    const answer = value => update({ answers: { ...state.answers, [q.id]: value } });
    const soFar = score(questions, state.answers).correct;

    let controls;
    if (q.type === 'enumeration' || q.type === 'matching') {
      let draft = given;
      const warn = h('p', { role: 'alert' });
      controls = [writtenAnswer(q, given, v => { draft = v; }, answered), warn, answered ? '' : button('Check answer', () => {
        if (!draft || (q.type === 'matching' && q.pairs.some((_, i) => !draft[i]))) warn.textContent = 'Complete your answer first.';
        else answer(draft);
      })];
    } else if (q.type === 'identification') {
      const input = h('input', { class: 'answer', 'aria-label': 'Your answer', autocomplete: 'off', disabled: answered, value: given ?? '' });
      const submit = () => input.value.trim() && answer(input.value.trim());
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); submit(); } // or Enter also presses Next
      });
      controls = [input, answered ? '' : button('Check answer', submit)];
    } else {
      const options = q.type === 'true-false' ? [[true, 'True'], [false, 'False']] : q.choices.map(c => [c.id, c.text]);
      controls = options.map(([value, text]) => {
        const mark = !answered ? '' : value === q.answer ? '✓ ' : value === given ? '✗ ' : '';
        const el = button(mark + text + (answered && value === given ? ' (your answer)' : ''), () => answer(value), 'btn choice');
        el.disabled = answered;
        return el;
      });
    }

    const correct = answered && isCorrect(q, given);
    box.replaceChildren(
      note(`Question ${state.index + 1} of ${questions.length}. Score: ${soFar}.${q.status === 'verified' ? '' : ' Draft question.'}`),
      q.scenario ? h('p', {}, q.scenario) : '',
      h('p', { tabindex: '-1', 'data-focus': !answered }, h('strong', {}, q.question)),
      h('div', { class: 'choices' }, ...controls),
      answered ? h('div', { class: 'feedback', role: 'status' },
        h('p', {}, h('strong', {}, correct ? '✓ Correct.' : `✗ Incorrect. Correct answer: ${correctText(q)}`)),
        h('p', {}, q.explanation),
        !correct && q.choiceNotes?.[given] ? h('p', {}, `About your choice: ${q.choiceNotes[given]}`) : '') : '',
      answered ? h('button', { type: 'button', class: 'btn primary', 'data-focus': true },
        state.index === questions.length - 1 ? 'See results' : 'Next question') : '');
    box.querySelector('button.primary[data-focus]')?.addEventListener('click', () => update({ index: state.index + 1 }));
  }
  draw();
  return [box];
}
