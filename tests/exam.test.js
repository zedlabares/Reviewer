import test from 'node:test';
import assert from 'node:assert/strict';
import { createExam, grade, isExpired, examStats } from '../js/core/exam.js';
import * as db from '../js/data/exams.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const pool = [1, 2, 3].map(id => ({ id, type: 'true-false', answer: true }));
const config = { title: 'T', subject: 'S', count: 2, minutes: 1, randomize: false };

test('snapshot, limit, expiry and grading', () => {
  const e = createExam(pool, config, 1000);
  assert.equal(e.questions.length, 2);
  assert.notEqual(e.questions[0], pool[0]);
  assert.ok(!isExpired(e, 60999) && isExpired(e, 61000));
  e.answers[1] = true;
  const r = grade(e, 99999);
  assert.deepEqual([r.correct, r.total, r.percent, r.timedOut, r.finishedAt], [1, 2, '50.0', true, 61000]);
});
test('an exam submits only once', () => {
  const e = createExam(pool, { ...config, minutes: 0 });
  db.startExam(e);
  assert.ok(db.submitExam(e));
  assert.equal(db.submitExam(e), null);
  assert.equal(db.saveActive(e), false);
  assert.equal(db.getHistory().length, 1);
});
test('expired exam is submitted on return', () => {
  db.startExam(createExam(pool, config, Date.now() - 120000));
  assert.ok(db.submitIfExpired().timedOut);
});
test('highest and average', () => {
  const s = examStats([{ subject: 'S', percent: '50.0' }, { subject: 'S', percent: '100.0' }]);
  assert.deepEqual([s.all.highest, s.all.average], ['100.0', '75.0']);
});
