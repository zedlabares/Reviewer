import { h, note } from '../components/ui.js';
import { contentPage, find, breadcrumbs, notFound, href, arr } from '../components/browse.js';
import { usableQuestions } from '../data/content-loader.js';
import { getTopic, saveTopic, isComplete, logActivity } from '../data/progress.js';
import { day } from '../core/spaced-repetition.js';
import { score } from '../core/scoring.js';
import { summaryView } from '../components/summary.js';
import { flashcardsView } from '../components/flashcards.js';
import { quizView } from '../components/quiz.js';

const section = (title, nodes) => h('div', { class: 'panel topic-section' }, h('h2', {}, title), ...nodes);

export const topicView = (id, setTitle) => contentPage(content => {
  const found = find(content, 'topic', id);
  if (!found) return notFound('Topic', setTitle);
  const { subject, chapter, topic } = found;
  setTitle(topic.title);

  const bad = new Set(content.issues.filter(i => i.level === 'error').map(i => i.id));
  const cards = content.cards.map(c => c.data).filter(c => c.topic === id && !bad.has(c.id));
  const questions = usableQuestions(content).filter(q => q.tags?.topic === id);
  const summary = content.summaries.find(s => s.topic === id && !bad.has(id))?.data;
  const saved = getTopic(id);

  const status = h('p', { role: 'status' });
  const showStatus = ok => {
    status.textContent = !ok ? 'Progress could not be saved. Your browser is blocking or out of storage.'
      : isComplete(id) ? '✓ Topic completed.'
      : 'To complete this topic, reveal every flashcard answer and finish the quiz.';
  };
  const log = entry => logActivity({ ...entry, topic: id, date: day() });
  const save = (change, reviewed) => {
    const before = getTopic(id);
    let ok = saveTopic(id, change);
    if (reviewed) log({ type: 'review' });
    // Log an attempt once, at the moment it reaches the results screen.
    const q = change.quiz;
    if (q && q.index >= questions.length && !(before.quiz?.index >= questions.length)) {
      const { correct, total } = score(questions, q.answers);
      log({ type: 'quiz', correct, total });
    }
    const now = getTopic(id);
    const seenAll = cards.every(c => now.flash?.seen?.includes(c.id));
    if (ok && seenAll && now.best && !now.completed) {
      ok = saveTopic(id, { completed: true });
      log({ type: 'completed' });
    }
    showStatus(ok);
  };
  showStatus(true);

  return [
    breadcrumbs([subject.title, href('subject', subject.id)],
      [chapter.title, href('chapter', chapter.id)], [topic.title]),
    note(topic.description ?? ''),
    status,
    h('p', {}, h('a', { class: 'btn primary', href: href('questions', id) }, `Manage questions (${questions.length})`)),
    section('Summary', summaryView(summary)),
    section('Flashcards', flashcardsView(cards, saved.flash, (flash, reviewed) => save({ flash }, reviewed))),
    section('Practice Quiz', quizView(questions, saved.quiz, saved.best, (quiz, best) => save({ quiz, best }))),
  ];
});
