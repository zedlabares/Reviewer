import { h, note, list } from '../components/ui.js';
import { loadContent } from '../data/content-loader.js';

export function subjectsView() {
  const box = h('div', {}, note('Loading content…'));
  loadContent().then(({ subjects, questions, cards, issues }) => {
    if (!subjects.length) return box.replaceChildren(note('No subjects could be loaded. See Content check in Settings.'));
    const rows = subjects.flatMap(({ data }) => list_(data.chapters).map(chapter => {
      const bank = questions.filter(q => q.data.tags?.chapter === chapter.id);
      const verified = bank.filter(q => q.data.status === 'verified').length;
      const deck = cards.filter(c => list_(chapter.topics).some(t => t.id === c.data.topic));
      return [
        h('div', {}, h('strong', {}, data.title),
          note(`${chapter.title}: ${list_(chapter.topics).map(t => t.title).join(', ')}`),
          note(`Questions: ${verified} verified, ${bank.length - verified} draft. Flashcards: ${deck.length}.`)),
        h('button', { class: 'btn', disabled: true, 'aria-label': `Open ${chapter.title} (not yet available)` }, 'Open'),
      ];
    }));
    box.replaceChildren(
      note(issues.length ? 'Some content has problems. See Content check in Settings.'
        : 'Sample content. Topics open in Phase 3.'), list(rows));
  });
  return [box];
}

const list_ = v => (Array.isArray(v) ? v : []);
