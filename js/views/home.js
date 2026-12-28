import { h, panel, note, linkButton, list, meter } from '../components/ui.js';

export const homeView = () => [
  note('Sample content. Your lessons and scores will appear here.'),
  h('h2', {}, 'Continue studying'),
  panel(h('p', {}, 'Cell Structure and Function'), meter('Topic progress', 40),
    linkButton('Browse subjects', '#/subjects')),
  h('h2', {}, 'Due for review'),
  list([[h('span', {}, 'Flashcards due today'), h('strong', {}, '12')],
        [h('span', {}, 'Weak topic: Membrane transport'), h('strong', {}, '55%')]]),
  h('h2', {}, 'Recent scores'),
  list([[h('span', {}, 'Practice quiz, General Biology'), h('strong', {}, '80.0%')]]),
];
