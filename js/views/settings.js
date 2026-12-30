import { h, note, radioGroup, list } from '../components/ui.js';
import { loadContent } from '../data/content-loader.js';
import { backupPanel } from '../components/backup-panel.js';
import { saveSettings } from '../data/storage.js';

export function applySettings({ theme, fontSize }) {
  const dark = theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.fontSize = `${Number(fontSize) || 100}%`;
}

export function settingsView(settings, update) {
  const status = h('p', { class: 'muted', role: 'status' });
  const change = (key, value) => {
    status.textContent = saveSettings(update({ [key]: value })) ? 'Saved.'
      : 'Not saved. Your browser is blocking storage, so this lasts until you close the page.';
  };
  return [
    radioGroup('Theme', 'theme', [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']],
      settings.theme, v => change('theme', v)),
    radioGroup('Font size', 'fontSize', [['87.5', 'Small'], ['100', 'Default'], ['112.5', 'Large'], ['125', 'Extra large']],
      settings.fontSize, v => change('fontSize', v)),
    status,
    ...backupPanel(),
    h('h2', {}, 'Content check'),
    contentCheck(),
    note('To reset study progress, use the Progress page.'),
  ];
}

function contentCheck() {
  const box = h('div', {}, note('Checking content…'));
  loadContent().then(({ questions, issues }) => {
    const errors = issues.filter(i => i.level === 'error').length;
    box.replaceChildren(
      note(`${questions.filter(q => q.file !== 'local').length} built-in questions checked. Errors: ${errors}. Warnings: ${issues.length - errors}.`),
      list(issues.map(i => [h('span', {}, `${i.level}: ${i.message} (${i.file} ${i.id})`)])));
  });
  return box;
}
