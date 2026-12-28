import { grade, isExpired } from '../core/exam.js';
import { day } from '../core/spaced-repetition.js';
import { logActivity } from './progress.js';

export const ACTIVE = 'reviewer:v1:exam';
const HISTORY = 'reviewer:v1:exams';
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export function getActive() {
  const e = read(ACTIVE);
  return e?.id && e.config && e.answers && Array.isArray(e.flags) && e.questions?.[e.index] ? e : null;
}
export const startExam = exam => write(ACTIVE, exam);
/** Refuses to revive an exam that another tab already submitted. */
export const saveActive = exam => getActive()?.id === exam.id && write(ACTIVE, exam);
export const getHistory = () => {
  const list = read(HISTORY);
  return Array.isArray(list) ? list.filter(r => r?.id && r.total > 0 && !Number.isNaN(+r.percent)) : [];
};

/** Saves the result before removing the session, so answers cannot be lost. */
export function submitExam(exam) {
  if (getActive()?.id !== exam.id) return null;
  const result = grade(exam);
  // Question-by-question detail is kept for the 10 newest attempts.
  const history = [result, ...getHistory()].slice(0, 200)
    .map((r, i) => (i < 10 ? r : { ...r, questions: undefined, answers: undefined }));
  if (!write(HISTORY, history)) return null;
  try { localStorage.removeItem(ACTIVE); } catch { return null; }
  logActivity({ type: 'exam', exam: result.id, date: day(0, new Date(result.finishedAt)) });
  return result;
}
export function submitIfExpired() {
  const exam = getActive();
  return exam && isExpired(exam) ? submitExam(exam) : null;
}
