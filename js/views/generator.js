import { h, note } from '../components/ui.js';
import { materialPreview } from '../components/preview.js';
import { extractText, MAX_MB } from '../data/extract.js';
import { getBank, saveQuestion, removeQuestion } from '../data/bank.js';
import { day } from '../core/spaced-repetition.js';
import { questionCard } from '../components/question-card.js';
import { questionEditor } from '../components/question-editor.js';

let material; // kept while the app is open; never stored
let reading; // cancels the previous file when another is chosen

export function generatorView() {
  const file = h('input', { class: 'answer', type: 'file', accept: '.pdf,.docx,.txt' });
  const info = h('p', { role: 'status' });
  const preview = materialPreview();
  const bankBox = h('div', {});

  function showMaterial() {
    if (!material) return;
    preview.show(material);
    info.textContent = `${material.name}: ${material.length.toLocaleString()} characters extracted`
      + (material.paged ? ` from ${material.pages.length} pages.` : '.');
  }
  file.addEventListener('change', async () => {
    const chosen = file.files[0];
    if (!chosen) return;
    reading?.abort();
    const { signal } = reading = new AbortController();
    material = undefined; preview.hide(); info.textContent = 'Reading file…';
    try {
      const result = await extractText(chosen, { signal, onProgress: text => { info.textContent = text; } });
      if (signal.aborted) return;
      material = result;
      showMaterial();
    } catch (error) {
      if (!signal.aborted) info.textContent = error.message;
    }
  });

  const editor = questionEditor((question, fields) => {
    const name = fields.id ? fields.document : material?.name;
    question.source = { kind: name ? 'reference' : 'supplementary',
      ...(name && { document: name }), location: fields.location.trim() || null };
    const error = saveQuestion(question, fields, day(), fields.id);
    if (!error) showBank();
    return error;
  });

  function showBank() {
    const bank = getBank();
    bankBox.replaceChildren(h('h2', {}, `Question Bank (${bank.length})`),
      ...(bank.length ? bank.map((q, i) => questionCard(q, i + 1, {
        edit: () => editor.load(q),
        remove: () => {
          if (!confirm('Delete this saved question?')) return;
          if (removeQuestion(q.id)) { editor.removed(q.id); showBank(); }
        },
      })) : [note('No saved questions yet.')]),
      bank.length ? h('a', { class: 'btn primary', href: '#/exams' }, 'Create an examination') : '');
  }

  showMaterial(); showBank();
  return [
    note(`Upload a PDF, DOCX or TXT file (up to ${MAX_MB} MB) as your reference. It is read on your device and not stored. Save a question only after checking it against your material.`),
    h('label', { class: 'field' }, 'Reference material', file), info, preview.node, editor.node, bankBox,
  ];
}
