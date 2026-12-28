import { h, note, list } from './ui.js';
import { href } from './browse.js';

const text = e => e.type === 'quiz' ? `Finished quiz: ${e.correct} of ${e.total}`
  : e.type === 'review' ? `Flashcard reviews: ${e.count}` : 'Completed topic';

export const activityList = entries => entries.length
  ? list(entries.map(e => [h('div', {}, h('a', { class: 'tap', href: href('topic', e.topic) }, e.title), h('div', {}, text(e))),
    h('span', {}, e.date)]))
  : note('No activity yet. Rate a flashcard or finish a quiz to start.');

export const rows = pairs => list(pairs.map(([label, value]) => [h('span', {}, label), h('strong', {}, String(value))]));
