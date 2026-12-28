import { h, note } from '../components/ui.js';
import { contentPage, find, breadcrumbs, notFound, href } from '../components/browse.js';

const section = (title, text) => h('div', { class: 'panel topic-section' },
  h('h2', {}, title), note(`Placeholder: ${text}`));

export const topicView = (id, setTitle) => contentPage(content => {
  const found = find(content, 'topic', id);
  if (!found) return notFound('Topic', setTitle);
  const { subject, chapter, topic } = found;
  setTitle(topic.title);
  return [
    breadcrumbs([subject.title, href('subject', subject.id)],
      [chapter.title, href('chapter', chapter.id)], [topic.title]),
    note(topic.description ?? ''),
    section('Summary', 'the topic summary arrives in Phase 3.'),
    section('Flashcards', 'flashcard review arrives in Phase 4.'),
    section('Practice Quiz', 'the practice quiz arrives in Phase 3.'),
  ];
});
