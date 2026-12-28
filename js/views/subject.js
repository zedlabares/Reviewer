import { h, note } from '../components/ui.js';
import { contentPage, find, linkList, breadcrumbs, notFound, href, counts, arr } from '../components/browse.js';

export const subjectView = (id, setTitle) => contentPage(content => {
  const found = find(content, 'subject', id);
  if (!found) return notFound('Subject', setTitle);
  const { subject } = found;
  setTitle(subject.title);
  return [
    breadcrumbs([subject.title]),
    note(subject.description ?? ''),
    ...arr(subject.chapters).flatMap(chapter => [
      h('h2', {}, 'Chapter: ', h('a', { class: 'tap', href: href('chapter', chapter.id) }, chapter.title)),
      note(counts(content, chapter.topics)),
      linkList(arr(chapter.topics).map(t => ({ to: href('topic', t.id), title: t.title }))),
    ]),
  ];
});
