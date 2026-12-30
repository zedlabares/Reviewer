import { h, note } from '../components/ui.js';
import { contentPage, find, breadcrumbs, notFound, href } from '../components/browse.js';
import { getBank, saveQuestion, removeQuestion, moveQuestion } from '../data/bank.js';
import { day } from '../core/spaced-repetition.js';
import { questionCard } from '../components/question-card.js';
import { questionEditor } from '../components/question-editor.js';

export const questionsView = (id, setTitle) => contentPage(content => {
  const found = find(content, 'topic', id);
  if (!found) return notFound('Topic', setTitle);
  const { subject, chapter, topic } = found;
  setTitle(`Questions: ${topic.title}`);
  const place = { subject: subject.id, chapter: chapter.id, topic: topic.id };
  const builtIn = content.questions.filter(q => q.file !== 'local' && q.data.tags?.topic === id).map(q => q.data);
  const listBox = h('div', {});

  const editor = questionEditor(id, (question, tags, questionId) => {
    const error = saveQuestion(question, { ...place, ...tags }, day(), questionId);
    if (!error) draw();
    return error;
  });

  function draw() {
    const bank = getBank();
    const mine = bank.filter(q => q.tags.topic === id);
    const known = new Set(content.subjects.flatMap(s => s.data.chapters ?? []).flatMap(c => c.topics ?? []).map(t => t.id));
    const unlinked = bank.filter(q => !known.has(q.tags.topic));
    listBox.replaceChildren(
      h('h2', {}, `Questions in this topic (${mine.length + builtIn.length})`),
      ...mine.map((q, i) => questionCard(q, i + 1, {
        edit: () => editor.load(q),
        remove: () => {
          if (confirm('Delete this question?') && removeQuestion(q.id)) { editor.removed(q.id); draw(); }
        },
      })),
      ...builtIn.map((q, i) => questionCard(q, mine.length + i + 1)),
      mine.length + builtIn.length ? '' : note('No questions yet.'),
      ...(unlinked.length ? [h('h2', {}, `Saved questions without a topic (${unlinked.length})`),
        note('Saved in an earlier version. Move only those that belong to this topic.'),
        ...unlinked.map(q => {
          const move = h('button', { type: 'button', class: 'btn' }, 'Move to this topic');
          move.addEventListener('click', () => { if (moveQuestion(q.id, place)) draw(); });
          return h('div', { class: 'panel' }, h('p', {}, q.question),
            note(`${q.subjectTitle ?? ''}, ${q.tags.topic}`), move);
        })] : []));
  }
  draw();
  return [
    breadcrumbs([subject.title, href('subject', subject.id)], [chapter.title, href('chapter', chapter.id)],
      [topic.title, href('topic', id)], ['Questions']),
    note('Questions you add are saved in this browser and used in this topic’s quiz and in exams.'),
    h('a', { class: 'btn primary', href: href('topic', id) }, 'Practice this topic'),
    editor.node, listBox,
  ];
});
