import { h, note, list } from './ui.js';
import { arr } from './browse.js';

// **term** in the JSON becomes a highlight. Everything is inserted as text.
const rich = text => String(text).split('**').map((part, i) => (i % 2 ? h('mark', {}, part) : part));

export function summaryView(summary) {
  if (!summary) return [note('No summary is available for this topic.')];
  return [
    summary.status !== 'verified' ? note('Draft: not yet verified.') : '',
    ...arr(summary.sections).map(s => h('section', {}, h('h3', {}, s.heading),
      ...[s.body, ...arr(s.paragraphs)].filter(Boolean).map(p => h('p', {}, ...rich(p))),
      arr(s.bullets).length ? h('ul', {}, ...s.bullets.map(b => h('li', {}, ...rich(b)))) : '')),
    arr(summary.keyTerms).length ? h('section', {}, h('h3', {}, 'Key terms'),
      list(summary.keyTerms.map(k => [h('div', {}, h('mark', {}, k.term), h('div', {}, k.definition))]))) : '',
  ];
}
