import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, parseBackup, planImport } from '../js/core/backup.js';

const tags = (subject, chapter, topic) => ({ subject, chapter, topic, difficulty: 'easy' });
const make = (id, extra, t = tags('s', 'c', 't')) => ({ id, revision: 1, question: `Q ${id}`, explanation: 'e', tags: t, ...extra });
const all = [
  make('1', { type: 'multiple-choice', choices: [{ id: 'a', text: 'x' }, { id: 'b', text: 'y' }], answer: 'a' }),
  make('2', { type: 'true-false', answer: false }),
  make('3', { type: 'identification', answer: ['x'] }, tags('s', 'c', 't2')),
  make('4', { type: 'enumeration', answer: ['x', 'y'] }, tags('s', 'c2', 't3')),
  make('5', { type: 'matching', pairs: [{ left: '1', right: 'a' }, { left: '2', right: 'b' }] }, tags('s2', 'c3', 't4')),
];
const file = (scope = { level: 'all' }) => parseBackup(JSON.stringify(buildBackup(all, scope)));
const merge = { replace: false, keepDuplicates: false };

test('all five types survive unchanged', () => assert.deepEqual(planImport([], file(), merge).result, all));
test('export by subject, chapter and topic', () => {
  for (const [level, id, n] of [['subject', 's', 4], ['chapter', 'c', 3], ['topic', 't', 2]])
    assert.equal(file({ level, id }).questions.length, n);
});
test('invalid files are rejected', () => {
  const good = buildBackup(all, { level: 'all' });
  for (const [raw, message] of [['{bad', /valid JSON/], ['{}', /not a backup/], [{ ...good, formatVersion: 9 }, /version 9/],
    [{ ...good, questions: [] }, /no questions/], [{ ...good, questions: [{ ...all[0], answer: 'z' }] }, /invalid/],
    [{ ...good, questions: [null] }, /invalid/], [{ ...good, scope: { level: 'topic', id: 't' } }, /do not match/]])
    assert.throws(() => parseBackup(typeof raw === 'string' ? raw : JSON.stringify(raw)), message);
});
test('duplicates are skipped or copied with new ids', () => {
  const skipped = planImport(all, file(), merge);
  assert.deepEqual([skipped.duplicates, skipped.added, skipped.result.length], [5, 0, 5]);
  const copied = planImport(all, file(), { replace: false, keepDuplicates: true });
  assert.equal(new Set(copied.result.map(q => q.id)).size, 10);
});
test('replace is limited to the backup scope and keeps unreadable entries', () => {
  const plan = planImport([...all, { legacy: 1 }], file({ level: 'topic', id: 't' }), { replace: true, keepDuplicates: false });
  assert.deepEqual([plan.removed, plan.added, plan.result.length], [2, 2, 6]);
});
