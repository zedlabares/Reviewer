import { h, note, radioGroup } from '../components/ui.js';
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
    note('Backup, import and reset arrive in Phase 6.'),
  ];
}
