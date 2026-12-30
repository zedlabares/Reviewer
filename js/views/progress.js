import { h, note, meter, panel, list } from '../components/ui.js';
import { contentPage, href } from '../components/browse.js';
import { activityList, rows } from '../components/activity.js';
import { getAll, getActivity, resetProgress } from '../data/progress.js';
import { getHistory } from '../data/exams.js';
import { examStats } from '../core/exam.js';
import { stats, percent } from '../core/stats.js';

export const progressView = () => contentPage(function build(content) {
  const s = stats(content, getAll(), getActivity());
  const bar = (title, g) => meter(`${title} (${g.done} of ${g.total} topics)`, percent(g.done, g.total));
  const history = getHistory();
  const exams = examStats(history);
  const day = r => new Date(r.finishedAt).toLocaleDateString();
  const quizzes = s.recent.filter(e => e.type === 'quiz');

  const box = h('div', {});
  const button = (text, action, cls = 'btn') => {
    const el = h('button', { type: 'button', class: cls }, text);
    el.addEventListener('click', action);
    return el;
  };
  const ask = () => box.replaceChildren(button('Reset learning progress', confirmReset));
  function confirmReset() {
    const cancel = button('Cancel', ask, 'btn primary');
    box.replaceChildren(
      h('p', { role: 'alert' }, 'Delete all topic progress, quiz and exam scores, any unfinished exam, flashcard schedules and activity on this device? This cannot be undone.'),
      h('div', { class: 'actions' }, cancel, button('Yes, delete progress', () => {
        if (!resetProgress()) return box.replaceChildren(note('Could not reset. Your browser is blocking storage.'));
        const page = box.parentElement;
        page.replaceChildren(...build(content), h('p', { role: 'status' }, 'Progress reset.'));
      })));
    cancel.focus();
  }
  ask();

  return [
    meter('Overall completion', percent(s.done, s.total)),
    h('h2', {}, 'Subjects and chapters'),
    ...s.subjects.map(subject => h('details', { class: 'panel', open: subject.topics.some(t => t.best || t.completed) },
      h('summary', { class: 'tap' }, `${subject.title} (${subject.done} of ${subject.total} topics)`), bar(subject.title, subject), ...subject.chapters.flatMap(c => [
      bar(c.title, c),
      list(c.topics.map(t => [h('a', { class: 'tap', href: href('topic', t.id) }, t.title),
        h('span', {}, `${t.completed ? '✓ Completed' : '○ Not completed'}. Best quiz: ${t.best ? `${t.best.correct} of ${t.best.total}` : 'none'}`)])),
    ]))),
    h('h2', {}, 'Flashcards'),
    rows([['Cards reviewed', s.reviewed], ['Total reviews', s.reviews], ['Due today', s.due], ['Difficult', s.difficult]]),
    h('h2', {}, 'Examinations'),
    exams.all ? rows([['Attempts', exams.all.attempts], ['Highest score', `${exams.all.highest}%`], ['Average score', `${exams.all.average}%`],
      ...exams.subjects.map(x => [x.name, `${x.average}% average, ${x.highest}% highest, ${x.attempts} attempts`])]) : note('No exams yet.'),
    exams.all ? rows(history.slice(0, 20).map(r => [`${r.title}, ${day(r)}`, `${r.correct} of ${r.total}`])) : '',
    h('h2', {}, 'Quiz history'),
    activityList(quizzes.slice(0, 20)),
    h('h2', {}, 'Recent activity'),
    note(`Last study date: ${getActivity()[0]?.date ?? 'not recorded'}`),
    activityList(s.recent.slice(0, 10)),
    h('h2', {}, 'Reset'),
    box,
  ];
});
