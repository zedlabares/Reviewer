import { h, panel, meter, linkButton } from '../components/ui.js';
import { contentPage, href } from '../components/browse.js';
import { activityList, rows } from '../components/activity.js';
import { getAll, getActivity } from '../data/progress.js';
import { getHistory } from '../data/exams.js';
import { examStats } from '../core/exam.js';
import { stats, percent } from '../core/stats.js';

export const homeView = () => contentPage(content => {
  const s = stats(content, getAll(), getActivity());
  const last = s.recent[0];
  const exams = examStats(getHistory());
  return [
    h('h2', {}, 'Continue studying'),
    panel(h('p', {}, last ? last.title : 'You have not studied a topic yet.'),
      meter('Overall progress', percent(s.done, s.total)),
      linkButton(last ? 'Open topic' : 'Browse subjects', last ? href('topic', last.topic) : '#/subjects')),
    h('h2', {}, 'Your statistics'),
    rows([['Subjects', s.subjects.length], ['Chapters', s.chapterCount], ['Topics', s.total],
      ['Completed topics', s.done], ['Flashcards reviewed', s.reviewed], ['Cards due today', s.due],
      ['Latest quiz', s.latestQuiz ? `${s.latestQuiz.correct} of ${s.latestQuiz.total}` : 'None recorded'],
      ['Average best score', s.averageBest === null ? 'None yet' : `${s.averageBest}%`]]),
    h('h2', {}, 'Examinations'),
    rows([['Attempts', exams.all?.attempts ?? 0], ['Highest score', exams.all ? `${exams.all.highest}%` : 'None yet'],
      ['Average score', exams.all ? `${exams.all.average}%` : 'None yet']]),
    h('h2', {}, 'Recent activity'),
    activityList(s.recent.slice(0, 5)),
  ];
});
