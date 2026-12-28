import { h, note, radioGroup, list } from '../components/ui.js';
import { extractText } from '../data/extract.js';
import { aiGenerate, localGenerate, isValid, TEXT_LIMIT } from '../core/generator.js';
import { getBank, addToBank, removeFromBank } from '../data/bank.js';
import { day } from '../core/spaced-repetition.js';
import { draftCard } from '../components/draft-card.js';

const DRAFTS = 'reviewer:drafts';
const load = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; } };
const keep = (store, key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch { /* optional */ } };

export function generatorView() {
  let doc;
  const config = load(localStorage, 'reviewer:v1:ai', { url: '' });
  let drafts = load(sessionStorage, DRAFTS, []);
  const field = (text, el) => h('label', { class: 'field' }, text, el);
  const input = attrs => h('input', { class: 'answer', ...attrs });
  const select = options => h('select', { class: 'answer' }, ...options.map(([v, t]) => h('option', { value: v }, t)));
  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };
  const check = (text, checked) => {
    const box = input({ type: 'checkbox', checked, class: false });
    return { box, node: h('label', { class: 'check' }, box, text) };
  };

  const file = input({ type: 'file', accept: '.pdf,.docx,.txt' });
  const fileInfo = h('p', { role: 'status' });
  const preview = h('textarea', { class: 'preview', readonly: true, 'aria-label': 'Extracted text preview', hidden: true });
  const count = input({ type: 'number', min: 1, max: 20, value: 5 });
  const difficulty = select([['moderate', 'Moderate'], ['easy', 'Easy'], ['hard', 'Hard']]);
  const types = [['multiple-choice', 'Multiple choice'], ['true-false', 'True or false'], ['identification', 'Identification']]
    .map(([v, t]) => ({ v, ...check(t, true) }));
  const method = select([['ai', 'AI service'], ['local', 'Local rules (no AI)']]);
  method.value = config.url ? 'ai' : 'local';
  const url = input({ type: 'url', value: config.url, placeholder: 'https://your-worker.workers.dev' });
  const code = input({ type: 'password', autocomplete: 'off' });
  const consent = check('I agree to send this document’s text to my AI service and Anthropic', false);
  const aiBox = h('div', {}, field('AI service address', url), field('Access code (not saved)', code), consent.node);
  const methodNote = h('p', { class: 'muted' });
  const status = h('p', { role: 'status' });
  const subject = input({ value: 'My subject', maxlength: 60 });
  const topic = input({ value: 'My topic', maxlength: 60 });
  const review = h('div', {});
  const bankBox = h('div', {});

  const showMethod = () => {
    aiBox.hidden = method.value !== 'ai';
    methodNote.textContent = method.value === 'ai' ? 'Set up the service first (see backend/README.md).'
      : 'Not AI. It only rewords sentences such as "Osmosis is …" and cannot judge difficulty or write situational questions.';
  };
  method.addEventListener('change', showMethod);

  file.addEventListener('change', async () => {
    doc = undefined; preview.hidden = true; generate.disabled = true; consent.box.checked = false;
    if (!file.files[0]) return;
    fileInfo.textContent = 'Reading file…';
    try {
      doc = await extractText(file.files[0]);
      const text = doc.pages.join('\n\n');
      preview.value = text; preview.hidden = false; generate.disabled = false;
      topic.value = doc.name.replace(/\.[^.]+$/, '').slice(0, 60);
      fileInfo.textContent = `Extracted ${text.length} characters${doc.paged ? ` from ${doc.pages.length} pages` : ''}.`
        + (text.length > TEXT_LIMIT ? ` The AI service receives only the first ${TEXT_LIMIT}.` : '');
    } catch (error) { fileInfo.textContent = error.message; }
  });

  const generate = button('Generate questions', async () => {
    const options = { count: Number(count.value), difficulty: difficulty.value, types: types.filter(t => t.box.checked).map(t => t.v) };
    const ai = method.value === 'ai';
    if (!Number.isInteger(options.count) || options.count < 1 || options.count > 20 || !options.types.length)
      return status.textContent = 'Choose 1 to 20 questions and at least one type.';
    if (ai && (!url.value.startsWith('https://') || !consent.box.checked))
      return status.textContent = 'Enter the https service address and tick the consent box.';
    generate.disabled = true;
    status.textContent = 'Generating…';
    const source = doc;
    try {
      if (ai) keep(localStorage, 'reviewer:v1:ai', { url: url.value });
      drafts = ai ? await aiGenerate(source, options, { url: url.value, code: code.value }) : localGenerate(source, options);
      status.textContent = `${drafts.length} of ${options.count} questions passed the checks.`
        + (drafts.length ? '' : ai ? ' Nothing was supported by an exact quote.' : ' No suitable definition sentences were found. Use the AI service.');
      show();
    } catch (error) { status.textContent = `Generation failed: ${error.message}`; }
    generate.disabled = !doc;
  }, 'btn primary');
  generate.disabled = true;

  function show() {
    keep(sessionStorage, DRAFTS, drafts);
    review.replaceChildren(...(drafts.length ? [
      h('h2', {}, 'Review questions'),
      note('Check each answer against the quoted source. Approving marks it verified by you.'),
      field('Subject', subject), field('Topic', topic),
      ...drafts.map((draft, i) => draftCard(draft, i, {
        change: next => { drafts[i] = next; keep(sessionStorage, DRAFTS, drafts); },
        remove: () => { drafts.splice(i, 1); show(); },
        approve: () => {
          const result = addToBank(drafts[i], subject.value.trim() || 'My subject', topic.value.trim() || 'My topic', day());
          if (result === 'saved') { drafts.splice(i, 1); show(); showBank(); }
          status.textContent = { saved: 'Saved to the Question Bank.', duplicate: 'Already in the Question Bank.',
            invalid: 'Complete the question first.', failed: 'Not saved. Browser storage is full or blocked.' }[result];
          return status.textContent;
        },
      })),
    ] : []));
  }

  function showBank() {
    const bank = getBank();
    const remove = (text, message, test) => button(text, () => { if (confirm(message)) { removeFromBank(test); showBank(); } });
    bankBox.replaceChildren(h('h2', {}, `Question Bank (${bank.length})`),
      bank.length ? list(bank.map(q => [
        h('div', {}, h('strong', {}, q.question), h('div', {}, `${q.subjectTitle}, ${q.tags.topic}, ${q.tags.difficulty}. From ${q.source.document}`)),
        remove('Delete', 'Delete this question?', x => x.id === q.id)])) : note('No saved questions yet.'),
      ...[...new Set(bank.map(q => q.source.document))].map(name =>
        remove(`Delete all from ${name}`, `Delete every saved question from ${name}?`, x => x.source.document === name)),
      bank.length ? h('p', {}, h('a', { class: 'btn primary', href: '#/exams' }, 'Create an examination')) : '');
  }

  showMethod(); show(); showBank();
  return [
    note('PDF, DOCX or TXT, up to 10 MB. The file is read on your device and is not stored.'),
    field('Learning material', file), fileInfo, preview,
    field('Number of questions', count), field('Difficulty', difficulty), ...types.map(t => t.node),
    field('Generation method', method), methodNote, aiBox, generate, status, review, bankBox,
  ];
}
