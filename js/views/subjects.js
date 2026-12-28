import { note } from '../components/ui.js';
import { contentPage, linkList, href, counts, arr } from '../components/browse.js';

export const subjectsView = () => contentPage(content => {
  if (!content.subjects.length) return [note('No subjects could be loaded. See Content check in Settings.')];
  return [
    note(content.issues.length ? 'Some content has problems. See Content check in Settings.' : 'Sample content.'),
    linkList(content.subjects.map(({ data }) => ({
      to: href('subject', data.id), title: data.title,
      lines: [data.description ?? '', counts(content, arr(data.chapters).flatMap(c => arr(c.topics)))],
    }))),
  ];
});
