import { h, radioGroup } from './ui.js';

const DRAFT = 'reviewer:editor';
const blank = () => ({ type: 'multiple-choice', question: '', choices: ['', '', '', ''], correct: -1, truth: '',
  accepted: '', explanation: '', location: '', difficulty: 'moderate', subject: 'My subject', topic: 'My topic' });

export function questionEditor(save) {
  let f;
  try { f = { ...blank(), ...JSON.parse(sessionStorage.getItem(DRAFT)) }; } catch { f = blank(); }
  const box = h('div', {});
  const message = h('p', { role: 'status' });
  const keep = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify(f)); } catch { /* optional */ } };

  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };
  const control = (label, tag, value, onInput, attrs = {}) => {
    const el = h(tag, { class: 'answer', ...attrs });
    el.value = value;
    el.addEventListener('input', () => { onInput(el.value); keep(); });
    return h('label', { class: 'field' }, label, el);
  };
  const text = (label, key, tag = 'input') => control(label, tag, f[key], v => { f[key] = v; }, tag === 'textarea' ? { rows: 3 } : {});
  const select = (label, key, options) => {
    const el = h('select', { class: 'answer' }, ...options.map(([v, t]) => h('option', { value: v }, t)));
    el.value = f[key];
    el.addEventListener('change', () => { f[key] = el.value; keep(); draw(); });
    return h('label', { class: 'field' }, label, el);
  };

  function draw() {
    let answers;
    if (f.type === 'multiple-choice') {
      answers = [
        ...f.choices.map((c, i) => control(`Choice ${i + 1}`, 'input', c, v => { f.choices[i] = v; })),
        radioGroup('Correct answer (the others are incorrect)', 'correct',
          f.choices.map((_, i) => [String(i), `Choice ${i + 1}`]), String(f.correct), v => { f.correct = Number(v); keep(); }),
        h('div', { class: 'actions' },
          f.choices.length < 6 ? button('Add choice', () => { f.choices.push(''); keep(); draw(); }) : '',
          f.choices.length > 2 ? button('Remove last choice', () => {
            f.choices.pop(); if (f.correct >= f.choices.length) f.correct = -1; keep(); draw();
          }) : ''),
      ];
    } else if (f.type === 'true-false') {
      answers = [radioGroup('Correct answer', 'truth', [['true', 'True'], ['false', 'False']], f.truth, v => { f.truth = v; keep(); })];
    } else answers = [text('Accepted answers, one per line', 'accepted', 'textarea')];

    box.replaceChildren(
      h('h2', {}, f.id ? 'Edit question' : 'Add a question'),
      text('Subject', 'subject'), text('Topic', 'topic'),
      select('Question type', 'type', [['multiple-choice', 'Multiple choice'], ['true-false', 'True or false'], ['identification', 'Identification']]),
      select('Difficulty', 'difficulty', [['easy', 'Easy'], ['moderate', 'Moderate'], ['hard', 'Hard']]),
      text('Question', 'question', 'textarea'), ...answers, text('Explanation', 'explanation', 'textarea'),
      text('Source page or section (optional)', 'location'),
      h('div', { class: 'actions' }, button('Save question', submit, 'btn primary'),
        button(f.id ? 'Cancel edit' : 'Clear', () => reset(''))),
      message);
  }

  function reset(note) {
    f = { ...blank(), subject: f.subject, topic: f.topic };
    keep(); draw(); message.textContent = note;
  }

  function submit() {
    const question = { type: f.type, question: f.question.trim(), explanation: f.explanation.trim() };
    if (f.type === 'multiple-choice') {
      question.choices = f.choices.map((c, i) => ({ id: 'abcdef'[i], text: c.trim() }));
      question.answer = 'abcdef'[f.correct] ?? null;
    } else question.answer = f.type === 'true-false' ? ({ true: true, false: false }[f.truth] ?? null)
      : f.accepted.split('\n').map(s => s.trim()).filter(Boolean);
    const error = save(question, { ...f, subject: f.subject.trim() || 'My subject', topic: f.topic.trim() || 'My topic' });
    if (error) message.textContent = error; else reset('Saved to the Question Bank.');
  }

  function load(q) {
    f = { ...blank(), id: q.id, type: q.type, question: q.question, explanation: q.explanation,
      subject: q.subjectTitle, topic: q.tags.topic, difficulty: q.tags.difficulty,
      location: q.source?.location ?? '', document: q.source?.document ?? '' };
    if (q.type === 'multiple-choice') {
      f.choices = q.choices.map(c => c.text);
      f.correct = q.choices.findIndex(c => c.id === q.answer);
    } else if (q.type === 'true-false') f.truth = String(q.answer);
    else f.accepted = q.answer.join('\n');
    keep(); draw(); message.textContent = '';
    box.scrollIntoView();
    box.querySelector('textarea').focus();
  }
  draw();
  return { node: box, load, removed: id => { if (f.id === id) reset(''); } };
}
