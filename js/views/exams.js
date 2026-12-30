import { h, note, list, radioGroup } from '../components/ui.js';
import { contentPage, arr } from '../components/browse.js';
import { withBank } from '../data/bank.js';
import { usableQuestions } from '../data/content-loader.js';
import { writtenAnswer } from '../components/written-answer.js';
import { isCorrect, answerText as label, correctText } from '../core/scoring.js';
import { createExam, isExpired } from '../core/exam.js';
import { ACTIVE, getActive, startExam, saveActive, submitExam, submitIfExpired, getHistory } from '../data/exams.js';

const TYPES = [['multiple-choice', 'Multiple choice'], ['true-false', 'True or false'], ['identification', 'Identification'], ['enumeration', 'Enumeration'], ['matching', 'Matching type']];

export const examsView = () => contentPage(loaded => {
  const content = withBank(loaded);
  const box = h('div', {});
  let timer;
  const stop = () => clearInterval(timer);
  const show = (...nodes) => { stop(); box.replaceChildren(...nodes); window.scrollTo(0, 0); };
  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };
  const row = (...nodes) => h('div', { class: 'actions' }, ...nodes);
  function setup() {
    const field = (text, el) => h('label', { class: 'field' }, text, el);
    const select = options => h('select', { class: 'answer' }, ...options.map(([v, t]) => h('option', { value: v }, t)));
    const title = h('input', { class: 'answer', value: 'Practice examination', maxlength: 80 });
    const subject = select([['nclex-', 'All NCLEX-RN units (comprehensive)'],
      ...content.subjects.map(s => [s.data.id, s.data.title])]);
    const difficulty = select([['', 'All levels'], ['easy', 'Easy'], ['moderate', 'Moderate'], ['hard', 'Hard']]);
    const count = h('input', { class: 'answer', type: 'number', min: 1, value: 10 });
    const minutes = h('input', { class: 'answer', type: 'number', min: 0, max: 600, value: 15 });
    const check = (text, checked) => {
      const input = h('input', { type: 'checkbox', checked });
      return { input, node: h('label', { class: 'check' }, input, text) };
    };
    const types = TYPES.map(([v, t]) => ({ v, ...check(t, true) }));
    const randomize = check('Randomize question order', true);
    const drafts = check('Include draft (unverified) questions', false);
    const info = h('p', { role: 'status' });
    const pool = () => usableQuestions(content, { verifiedOnly: !drafts.input.checked }).filter(q =>
      (subject.value === 'nclex-' ? q.tags.subject.startsWith('nclex-') : q.tags.subject === subject.value) && (!difficulty.value || q.tags.difficulty === difficulty.value)
      && types.some(t => t.input.checked && t.v === q.type));
    const start = button('Start exam', () => {
      const found = pool();
      const n = Number(count.value), m = Number(minutes.value);
      if (!Number.isInteger(n) || n < 1 || !(m >= 0 && m <= 600)) return info.textContent = 'Enter at least 1 question and a time limit from 0 to 600 minutes.';
      const exam = createExam(found, { title: title.value.trim() || 'Examination', subjectId: subject.value,
        subject: subject.selectedOptions[0]?.textContent, count: n, minutes: m, randomize: randomize.input.checked });
      if (!startExam(exam)) return info.textContent = 'The exam cannot start because your browser is blocking storage.';
      session(exam);
    }, 'btn primary');
    const refresh = () => {
      const n = pool().length;
      info.textContent = n ? `${n} matching questions. The exam uses up to the number you choose.`
        : 'No matching questions. Verify questions, or include drafts for testing.';
      start.disabled = !n;
    };
    const form = h('div', { class: 'panel' }, field('Title', title), field('Subject', subject), field('Difficulty', difficulty),
      field('Number of questions', count), field('Time limit in minutes (0 for none)', minutes),
      ...types.map(t => t.node), randomize.node, drafts.node, info, start);
    form.addEventListener('change', refresh);
    refresh();

    const past = getHistory();
    show(form, h('h2', {}, 'Past attempts'), past.length ? list(past.slice(0, 10).map(r => [
      h('span', {}, `${r.title}: ${r.correct} of ${r.total} (${r.percent}%), ${new Date(r.finishedAt).toLocaleDateString()}`),
      button('View', () => results(r))])) : note('No attempts yet.'));
  }

  function session(exam) {
    let locked = false;
    const clock = h('p', { role: 'timer' });
    const warning = h('p', { role: 'alert' });
    const body = h('div', {});
    const save = () => {
      if (!locked && !saveActive(exam)) warning.textContent = 'Your latest change was NOT saved. Check browser storage, or whether the exam was submitted in another tab.';
    };
    const finish = () => {
      const result = submitExam(exam);
      if (result) results(result);
      else warning.textContent = 'Could not submit. Your answers remain on this screen. Check storage or other tabs.';
    };
    const go = i => { exam.index = i; save(); question(); };

    function question() {
      const q = exam.questions[exam.index];
      let input;
      const set = v => { if (v === '') delete exam.answers[q.id]; else exam.answers[q.id] = v; save(); grid(); };
      if (q.type === 'enumeration' || q.type === 'matching') {
        input = writtenAnswer(q, exam.answers[q.id], set);
      } else if (q.type === 'identification') {
        input = h('input', { class: 'answer', 'aria-label': 'Your answer', autocomplete: 'off', value: exam.answers[q.id] ?? '' });
        input.addEventListener('input', () => set(input.value.trim()));
      } else {
        const options = q.type === 'true-false' ? [['true', 'True'], ['false', 'False']] : q.choices.map(c => [c.id, c.text]);
        input = radioGroup('Choose one answer', 'exam', options, String(exam.answers[q.id]),
          v => set(q.type === 'true-false' ? v === 'true' : v));
      }
      const numbers = h('div', { class: 'actions', 'aria-label': 'Question list' });
      function grid() {
        numbers.replaceChildren(...exam.questions.map((x, i) => {
          const marks = (exam.answers[x.id] !== undefined ? '✓' : '') + (exam.flags.includes(x.id) ? '⚑' : '');
          const el = button(`${i + 1}${marks}`, () => go(i), i === exam.index ? 'btn primary' : 'btn');
          el.setAttribute('aria-label', `Question ${i + 1}${marks.includes('✓') ? ', answered' : ''}${marks.includes('⚑') ? ', flagged' : ''}`);
          return el;
        }));
      }
      grid();
      const flagged = exam.flags.includes(q.id);
      const prev = button('Previous', () => go(exam.index - 1));
      const next = button('Next', () => go(exam.index + 1));
      prev.disabled = exam.index === 0;
      next.disabled = exam.index === exam.questions.length - 1;
      body.replaceChildren(
        note(`Question ${exam.index + 1} of ${exam.questions.length}${q.status === 'verified' ? '' : ' (draft)'}`),
        q.scenario ? h('p', {}, q.scenario) : '', h('p', {}, h('strong', {}, q.question)), input,
        row(prev, next, button(flagged ? 'Remove flag' : 'Flag', () => {
          exam.flags = flagged ? exam.flags.filter(f => f !== q.id) : [...exam.flags, q.id];
          save(); question();
        })),
        numbers, row(button('Review and submit', review, 'btn primary')));
    }

    function review() {
      const open = exam.questions.filter(q => exam.answers[q.id] === undefined).length;
      body.replaceChildren(h('h2', {}, 'Review your answers'),
        h('p', { role: 'alert' }, `${open} unanswered. You cannot change answers after submitting.`),
        list(exam.questions.map((q, i) => [h('div', {}, h('strong', {}, `${i + 1}. ${q.question}`),
          h('div', {}, `${label(q, exam.answers[q.id])}${exam.flags.includes(q.id) ? ' (flagged)' : ''}`)),
          button('Edit', () => go(i))])),
        row(button('Back to exam', question), button('Submit exam', finish, 'btn primary')));
    }

    show(h('h2', {}, exam.config.title), clock, warning, body);
    const tick = () => {
      if (!box.isConnected) return stop();
      if (isExpired(exam)) { stop(); return finish(); }
      const s = exam.endsAt === null ? null : Math.ceil((exam.endsAt - Date.now()) / 1000);
      clock.textContent = s === null ? 'No time limit' : `Time left: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    question();
    tick();
    timer = setInterval(tick, 1000);
    const guard = e => {
      if (!box.isConnected) return removeEventListener('storage', guard);
      if (e.key === ACTIVE && !locked) {
        locked = true; stop();
        body.replaceChildren(note('This exam changed in another tab. Reload this page to continue.'));
      }
    };
    addEventListener('storage', guard);
  }

  function results(r) {
    const wrong = (r.questions ?? []).filter(q => !isCorrect(q, r.answers[q.id]));
    const retake = button('Retake exam', () => {
      const exam = createExam(r.questions, r.config);
      if (startExam(exam)) session(exam);
    }, 'btn primary');
    retake.disabled = !r.questions;
    show(h('h2', {}, `${r.title}: ${r.correct} of ${r.total} (${r.percent}%)`),
      note(r.timedOut ? 'Time ran out, so your saved answers were submitted.' : 'Exam submitted.'),
      row(retake, button('New exam', setup)),
      h('h2', {}, 'Incorrect answers'),
      !r.questions ? note('Details are kept only for the 10 newest attempts.') : !wrong.length ? note('None.') : '',
      ...wrong.map(q => h('div', { class: 'panel' }, h('p', {}, q.scenario ?? ''), h('p', {}, h('strong', {}, q.question)),
        h('p', {}, `Your answer: ${label(q, r.answers[q.id])}`),
        h('p', {}, `Correct answer: ${correctText(q)}`),
        h('p', {}, q.explanation))));
  }

  const expired = submitIfExpired();
  const active = getActive();
  if (expired) results(expired);
  else if (active) session(active); // resume after refresh or leaving
  else setup();
  return [box];
});
