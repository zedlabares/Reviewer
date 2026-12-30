import { h, note, list } from './ui.js';
import { getBank, storedEntries, replaceEntries } from '../data/bank.js';
import { loadContent } from '../data/content-loader.js';
import { buildBackup, parseBackup, planImport, inScope, FORMAT_VERSION } from '../core/backup.js';

const MAX_BYTES = 5 * 1024 * 1024;

export function backupPanel() {
  let names = {}; // topic id -> { subject, chapter, topic }
  const button = (label, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, label);
    el.addEventListener('click', action);
    return el;
  };
  const field = (label, el) => h('label', { class: 'field' }, label, el);
  const level = h('select', { class: 'answer' }, ...[['all', 'All questions'], ['subject', 'One subject'], ['chapter', 'One chapter'], ['topic', 'One topic']]
    .map(([v, t]) => h('option', { value: v }, t)));
  const item = h('select', { class: 'answer' });
  const itemField = field('Which one', item);
  const count = h('p', { class: 'muted' });
  const exported = h('p', { role: 'status' });

  const scope = () => ({ level: level.value, ...(level.value !== 'all' && { id: item.value }) });
  const label = (q, key) => names[q.tags.topic]?.[key]
    ?? (key === 'subject' && q.subjectTitle) ?? q.tags[key];

  function refreshItems() {
    const key = level.value, previous = item.value;
    const options = new Map();
    if (key !== 'all') for (const q of getBank()) options.set(q.tags[key], label(q, key) || q.tags[key]);
    item.replaceChildren(...[...options].map(([v, t]) => h('option', { value: v }, t)));
    if (options.has(previous)) item.value = previous;
    itemField.hidden = key === 'all';
    refreshCount();
  }
  function refreshCount() {
    const n = getBank().filter(q => inScope(q, scope())).length;
    count.textContent = `${n} question(s) will be exported.`;
    download.disabled = !n;
  }
  function save(chosen) {
    const backup = buildBackup(getBank(), chosen, names);
    const name = `reviewer-questions-${chosen.level}-${backup.createdAt.slice(0, 19).replace(/[:T]/g, '-')}.json`;
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }));
    const link = h('a', { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return `Download started: ${name} (${backup.questions.length} questions). Check that the file was saved.`;
  }
  const download = button('Export backup', () => { exported.textContent = save(scope()); }, 'btn primary');
  level.addEventListener('change', refreshItems);
  item.addEventListener('change', refreshCount);

  const file = h('input', { class: 'answer', type: 'file', accept: '.json,application/json' });
  const preview = h('div', {});
  const message = h('p', { role: 'status' });
  let backup;

  file.addEventListener('change', async () => {
    const chosen = file.files[0];
    backup = undefined; preview.replaceChildren(); message.textContent = '';
    if (!chosen) return;
    try {
      if (chosen.size > MAX_BYTES) throw new Error('The file is larger than 5 MB, more than the browser can store.');
      backup = parseBackup(await chosen.text());
      showPreview(chosen.name);
    } catch (error) { message.textContent = error.message; }
  });

  function showPreview(fileName) {
    const radio = (name, value, text, checked) => {
      const input = h('input', { type: 'radio', name, value, checked });
      input.addEventListener('change', update);
      return { input, node: h('label', { class: 'check' }, input, text) };
    };
    const merge = radio('mode', 'merge', 'Merge with my saved questions', true);
    const replace = radio('mode', 'replace', 'Replace saved questions covered by this backup', false);
    const skip = radio('dupes', 'skip', 'Skip duplicates', true);
    const keep = radio('dupes', 'keep', 'Import duplicates as copies', false);
    const summary = h('div', {});
    const actions = h('div', { class: 'actions' });
    const options = () => ({ replace: replace.input.checked, keepDuplicates: keep.input.checked });
    const current = () => planImport(storedEntries(), backup, options());
    const unknown = backup.questions.filter(q => Object.keys(names).length && !names[q.tags.topic]).length;

    function update() {
      const plan = current();
      summary.replaceChildren(list([['Questions in file', plan.total], ['Duplicates found', plan.duplicates],
        ['Will be added', plan.added], ['Will be skipped', plan.skipped], ['Saved questions to be removed', plan.removed],
        ['Saved questions afterwards', plan.result.length]].map(([a, b]) => [h('span', {}, a), h('strong', {}, String(b))])));
      const go = button('Confirm import', () => (plan.removed ? confirmReplace(plan) : apply(plan)), 'btn primary');
      go.disabled = !plan.added && !plan.removed;
      actions.replaceChildren(go, button('Cancel', () => { preview.replaceChildren(); file.value = ''; message.textContent = 'Import cancelled. Nothing changed.'; }));
    }
    function confirmReplace(plan) {
      actions.replaceChildren(
        h('p', { role: 'alert' }, `This permanently removes ${plan.removed} saved question(s) and adds ${plan.added} from the file.`),
        button('Download current questions first', () => { message.textContent = save({ level: 'all' }); }),
        button('Yes, replace', () => apply(plan), 'btn primary'), button('Go back', update));
    }
    function apply(shown) {
      const plan = current();
      if (['added', 'removed', 'duplicates'].some(k => plan[k] !== shown[k])) {
        update();
        return message.textContent = 'Your saved questions changed. Check the new summary.';
      }
      if (!replaceEntries(plan.result)) return message.textContent = 'Import failed: browser storage is full or blocked. Nothing changed.';
      preview.replaceChildren(); file.value = '';
      message.textContent = `Import complete. Added ${plan.added}, skipped ${plan.skipped}, removed ${plan.removed}.`;
      refreshItems();
    }

    preview.replaceChildren(h('div', { class: 'panel' },
      h('p', {}, h('strong', {}, fileName)),
      note(`Format version ${FORMAT_VERSION}. Created ${new Date(backup.createdAt).toLocaleString()}. Contents: ${backup.scope.level === 'all' ? 'all questions' : `one ${backup.scope.level}`}.`),
      unknown ? note(`${unknown} question(s) belong to topics not on this site. They appear under “Saved questions without a topic”.`) : '',
      h('fieldset', {}, h('legend', {}, 'How to restore'), merge.node, replace.node),
      h('fieldset', {}, h('legend', {}, 'Duplicates (same question in the same topic)'), skip.node, keep.node),
      summary, actions));
    update();
  }

  refreshItems();
  loadContent().then(({ subjects }) => {
    for (const { data } of subjects) for (const c of data.chapters ?? []) for (const t of c.topics ?? [])
      names[t.id] = { subject: data.title, chapter: c.title, topic: t.title };
    refreshItems();
  });
  return [
    h('h2', {}, 'Backup and restore'),
    note('Backs up questions you added, not study progress. Keep a copy outside this browser.'),
    field('What to export', level), itemField, count, download, exported,
    field('Import a backup file', file), preview, message,
  ];
}
