import { h, note, list } from '../components/ui.js';

const SAMPLES = [['General Biology', '3 chapters'], ['General Psychology', '4 chapters'], ['College Algebra', '5 chapters']];

export const subjectsView = () => [
  note('Sample subjects. Topics open once content is added in later phases.'),
  list(SAMPLES.map(([name, size]) => [
    h('div', {}, h('strong', {}, name), note(size)),
    h('button', { class: 'btn', disabled: true, 'aria-label': `Open ${name} (not yet available)` }, 'Open'),
  ])),
];
