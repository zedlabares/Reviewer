import { h, panel, note } from '../components/ui.js';

const exam = (name, text) => panel(h('h2', {}, name), note(text),
  h('button', { class: 'btn primary', disabled: true }, 'Set up exam'));

export const examsView = () => [
  note('Exam setup arrives in Phase 5.'),
  exam('Practice examination', 'No time limit, with your choice of topics and difficulty.'),
  exam('Timed examination', 'Results and explanations appear after you submit.'),
];
