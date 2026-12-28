import { h, panel, note, meter } from '../components/ui.js';

export const progressView = () => [
  note('Sample figures. Real tracking arrives in Phase 6.'),
  h('h2', {}, 'Mastery by subject'),
  panel(meter('General Biology', 64), meter('General Psychology', 30), meter('College Algebra', 0)),
  h('h2', {}, 'Score history'),
  panel(note('No attempts yet. Finished quizzes and exams will be listed here.')),
];
