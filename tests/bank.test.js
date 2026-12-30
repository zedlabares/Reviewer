import test from 'node:test';
import assert from 'node:assert/strict';
import { problem } from '../js/core/question.js';
import { isCorrect } from '../js/core/scoring.js';
import { saveQuestion, getBank, removeQuestion, moveQuestion } from '../js/data/bank.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const q = { type: 'true-false', question: 'Q?', answer: true, explanation: 'e' };
const tags = topic => ({ subject: 's', chapter: 'c', topic, difficulty: 'easy' });
const en = { type: 'enumeration', question: 'List', answer: ['RNA', 'DNA|deoxyribonucleic acid'], explanation: 'e' };
const match = { type: 'matching', question: 'Match', pairs: [{ left: '1', right: 'a' }, { left: '2', right: 'b' }], explanation: 'e' };

test('enumeration and matching scoring and validation', () => {
  assert.ok(isCorrect(en, ' deoxyribonucleic  acid\nrna'));
  assert.ok(!isCorrect(en, 'rna\nrna'));
  assert.ok(!isCorrect(en, 'rna\ndna\nprotein'));
  assert.ok(isCorrect(match, ['a', 'b']) && !isCorrect(match, ['b', 'a']));
  assert.equal(problem(en), '');
  assert.match(problem({ ...match, pairs: [{ left: '1', right: '' }] }), /item = match/);
});
test('questions stay in their topic; edit, move and delete', () => {
  assert.equal(saveQuestion(q, tags('t1'), '2026-12-29'), '');
  assert.equal(saveQuestion(q, tags('t2'), '2026-12-29'), '');
  assert.match(saveQuestion(q, tags('t1'), '2026-12-29'), /already/);
  const [a, b] = getBank();
  assert.equal(saveQuestion({ ...q, answer: false }, tags('t1'), '2026-12-29', a.id), '');
  assert.equal(getBank()[0].revision, 2);
  moveQuestion(b.id, { topic: 't3' });
  removeQuestion(a.id);
  assert.deepEqual(getBank().map(x => x.tags.topic), ['t3']);
});
