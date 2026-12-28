import { score } from './scoring.js';

export function createExam(pool, config, now = Date.now(), random = Math.random) {
  const questions = [...pool];
  if (config.randomize) for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  // A full copy, so later content edits never change this attempt.
  return structuredClone({ id: `${now}-${Math.floor(random() * 1e6)}`, config, index: 0, answers: {}, flags: [],
    questions: questions.slice(0, config.count),
    endsAt: config.minutes > 0 ? now + config.minutes * 60000 : null });
}
export const isExpired = (exam, now = Date.now()) => exam.endsAt !== null && now >= exam.endsAt;

export function grade(exam, now = Date.now()) {
  const timedOut = isExpired(exam, now);
  return { id: exam.id, title: exam.config.title, subjectId: exam.config.subjectId, subject: exam.config.subject,
    config: exam.config, finishedAt: timedOut ? exam.endsAt : now, timedOut,
    ...score(exam.questions, exam.answers), questions: exam.questions, answers: exam.answers };
}

export function examStats(history) {
  const summary = list => !list.length ? null : { attempts: list.length,
    highest: Math.max(...list.map(r => +r.percent)).toFixed(1),
    average: (list.reduce((n, r) => n + +r.percent, 0) / list.length).toFixed(1) };
  const subjects = [...new Set(history.map(r => r.subject))]
    .map(name => ({ name, ...summary(history.filter(r => r.subject === name)) }));
  return { all: summary(history), subjects, latest: history[0] };
}
