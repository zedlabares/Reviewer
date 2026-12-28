import { h, note } from '../components/ui.js';
import { contentPage, find, linkList, breadcrumbs, notFound, href, counts, arr } from '../components/browse.js';
import { isComplete } from '../data/progress.js';

export const chapterView = (id, setTitle) => contentPage(content => {
  const found = find(content, 'chapter', id);
  if (!found) return notFound('Chapter', setTitle);
  const { subject, chapter } = found;
  setTitle(chapter.title);
  return [
    breadcrumbs([subject.title, href('subject', subject.id)], [chapter.title]),
    note(chapter.description ?? ''),
    note(counts(content, chapter.topics)),
    h('h2', {}, 'Topics'),
    linkList(arr(chapter.topics).map(t => ({
      to: href('topic', t.id), title: t.title, lines: [t.description ?? '', isComplete(t.id) ? '✓ Completed' : ''],
    }))),
  ];
});
