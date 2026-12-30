import { submitIfExpired, getActive } from './data/exams.js';
import { startRouter } from './router.js';
import { loadSettings } from './data/storage.js';
import { applySettings, settingsView } from './views/settings.js';
import { homeView } from './views/home.js';
import { subjectsView } from './views/subjects.js';
import { subjectView } from './views/subject.js';
import { chapterView } from './views/chapter.js';
import { questionsView } from './views/questions.js';
import { topicView } from './views/topic.js';
import { examsView } from './views/exams.js';
import { progressView } from './views/progress.js';

let settings = loadSettings();
applySettings(settings);
// Follow the device theme while "Match device" is selected.
matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', () => applySettings(settings));

const main = document.getElementById('main');
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault(); // the URL hash belongs to the router
  main.focus();
});

const updateSettings = change => {
  settings = { ...settings, ...change };
  applySettings(settings);
  return settings;
};

submitIfExpired();
// Leaving a running exam asks first. Answers are already saved.
const inExam = () => location.hash === '#/exams' && getActive();
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#/"]');
  if (link && inExam() && link.hash !== '#/exams'
    && !confirm('Leave the exam? Answers are saved, but the timer keeps running.')) event.preventDefault();
});
addEventListener('beforeunload', event => { if (inExam()) event.preventDefault(); });

startRouter({
  home: { title: 'Home', view: homeView },
  subjects: { title: 'Subjects', view: subjectsView },
  subject: { title: 'Subject', view: subjectView, nav: 'subjects' },
  chapter: { title: 'Chapter', view: chapterView, nav: 'subjects' },
  topic: { title: 'Topic', view: topicView, nav: 'subjects' },
  questions: { title: 'Questions', view: questionsView, nav: 'subjects' },
  exams: { title: 'Exams', view: examsView },
  progress: { title: 'Progress', view: progressView },
  settings: { title: 'Settings', view: () => settingsView(settings, updateSettings) },
}, main);
