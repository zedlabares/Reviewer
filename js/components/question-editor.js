import { h, radioGroup } from './ui.js';

const blank = () => ({ type: 'multiple-choice', question: '', scenario: '', choices: ['', '', '', ''], correct: -1, truth: '',
  accepted: '', pairs: '', explanation: '', document: '', location: '', difficulty: 'moderate', skill: 'understanding' });
const lines = text => text.split('\n').map(s => s.trim()).filter(Boolean);

export function questionEditor(topicId, save) {
  const key = `reviewer:editor:${topicId}`; // unsaved typing survives a refresh
  let f;
  try { f = { ...blank(), ...JSON.parse(sessionStorage.getItem(key)) }; } catch { f = blank(); }
  const box = h('div', {});
  const message = h('p', { role: 'status' });
  const keep = () => { try { sessionStorage.setItem(key, JSON.stringify(f)); } catch { /* optional */ } };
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
  const text = (label, name, rows) =>
    control(label, rows ? 'textarea' : 'input', f[name], v => { f[name] = v; }, rows ? { rows } : {});
  const select = (label, name, options) => {
    const el = h('select', { class: 'answer' }, ...options.map(([v, t]) => h('option', { value: v }, t)));
    el.value = f[name];
    el.addEventListener('change', () => { f[name] = el.value; keep(); draw(); });
    return h('label', { class: 'field' }, label, el);
  };
  const same = values => values.map(v => [v, v[0].toUpperCase() + v.slice(1)]);

  function answerFields() {
    if (f.type === 'multiple-choice') return [
      ...f.choices.map((c, i) => control(`Choice ${i + 1}`, 'input', c, v => { f.choices[i] = v; })),
      radioGroup('Correct answer (the others are incorrect)', 'correct',
        f.choices.map((_, i) => [String(i), `Choice ${i + 1}`]), String(f.correct), v => { f.correct = Number(v); keep(); }),
      h('div', { class: 'actions' },
        f.choices.length < 6 ? button('Add choice', () => { f.choices.push(''); keep(); draw(); }) : '',
        f.choices.length > 2 ? button('Remove last choice', () => {
          f.choices.pop(); if (f.correct >= f.choices.length) f.correct = -1; keep(); draw();
        }) : ''),
    ];
    if (f.type === 'true-false')
      return [radioGroup('Correct answer', 'truth', [['true', 'True'], ['false', 'False']], f.truth, v => { f.truth = v; keep(); })];
    if (f.type === 'matching') return [text('Pairs, one per line, written as: item = match', 'pairs', 5)];
    return [text(f.type === 'enumeration' ? 'All required items, one per line (use | between accepted wordings)'
      : 'Accepted answers, one per line', 'accepted', 4)];
  }

  function draw() {
    box.replaceChildren(
      h('h2', {}, f.id ? 'Edit question' : 'Add a question'),
      select('Question type', 'type', [['multiple-choice', 'Multiple choice'], ['true-false', 'True or false'],
        ['identification', 'Identification'], ['enumeration', 'Enumeration'], ['matching', 'Matching type']]),
      select('Difficulty', 'difficulty', same(['easy', 'moderate', 'hard'])),
      select('Skill tested', 'skill', same(['understanding', 'application', 'analysis', 'problem-solving'])),
      text('Scenario or case (optional)', 'scenario', 2), text('Question', 'question', 3),
      ...answerFields(), text('Explanation', 'explanation', 3),
      text('Source material (optional)', 'document'), text('Page or section (optional)', 'location'),
      h('div', { class: 'actions' }, button('Save question', submit, 'btn primary'),
        button(f.id ? 'Cancel edit' : 'Clear', () => reset(''))),
      message);
  }
  function reset(status) {
    f = blank();
    keep(); draw(); message.textContent = status;
  }
  function submit() {
    const document = f.document.trim(), location = f.location.trim();
    const q = { type: f.type, question: f.question.trim(), explanation: f.explanation.trim(),
      source: { kind: document ? 'reference' : 'supplementary', ...(document && { document }), location: location || null } };
    if (f.scenario.trim()) q.scenario = f.scenario.trim();
    if (f.type === 'multiple-choice') {
      q.choices = f.choices.map((c, i) => ({ id: 'abcdef'[i], text: c.trim() }));
      q.answer = 'abcdef'[f.correct] ?? null;
    } else if (f.type === 'true-false') q.answer = { true: true, false: false }[f.truth] ?? null;
    else if (f.type === 'matching') q.pairs = lines(f.pairs).map(line => {
      const [left, ...rest] = line.split('=');
      return { left: left.trim(), right: rest.join('=').trim() };
    });
    else q.answer = lines(f.accepted);
    const error = save(q, { difficulty: f.difficulty, skill: f.skill }, f.id);
    if (error) message.textContent = error; else reset('Question saved.');
  }
  function load(q) {
    f = { ...blank(), id: q.id, type: q.type, question: q.question, scenario: q.scenario ?? '', explanation: q.explanation,
      difficulty: q.tags.difficulty, skill: q.tags.skill ?? 'understanding',
      document: q.source?.document ?? '', location: q.source?.location ?? '' };
    if (q.type === 'multiple-choice') {
      f.choices = q.choices.map(c => c.text);
      f.correct = q.choices.findIndex(c => c.id === q.answer);
    } else if (q.type === 'true-false') f.truth = String(q.answer);
    else if (q.type === 'matching') f.pairs = q.pairs.map(p => `${p.left} = ${p.right}`).join('\n');
    else f.accepted = q.answer.join('\n');
    keep(); draw(); message.textContent = '';
    box.scrollIntoView();
    box.querySelector('select').focus();
  }
  draw();
  return { node: box, load, removed: id => { if (f.id === id) reset(''); } };
}
