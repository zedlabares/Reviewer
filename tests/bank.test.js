import test from 'node:test';
import assert from 'node:assert/strict';
import { problem } from '../js/core/question.js';
import { saveQuestion, getBank, removeQuestion } from '../js/data/bank.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const q = { type: 'multiple-choice', question: 'Q?', choices: [{ id: 'a', text: 'x' }, { id: 'b', text: 'y' }], answer: 'a', explanation: 'e' };
const meta = { subject: 'Bio', topic: 'T', difficulty: 'easy' };

test('validation', () => {
  assert.equal(problem(q), '');
  assert.match(problem({ ...q, answer: null }), /exactly one/);
  assert.match(problem({ ...q, choices: [q.choices[0], { id: 'b', text: ' X ' }] }), /different/);
  assert.match(problem({ type: 'true-false', question: 'Q', explanation: 'e' }), /True or False/);
  assert.match(problem({ type: 'identification', question: 'Q', answer: [], explanation: 'e' }), /accepted/);
});
test('add, edit, duplicate, delete and preserve unknown entries', () => {
  store.set('reviewer:v1:bank', '[{"legacy":1}]');
  assert.equal(saveQuestion(q, meta, '2026-12-28'), '');
  const [{ id }] = getBank();
  assert.match(saveQuestion(q, meta, '2026-12-28'), /already/);
  assert.equal(saveQuestion({ ...q, question: 'New?' }, meta, '2026-12-28', id), '');
  assert.deepEqual([getBank()[0].revision, getBank()[0].question], [2, 'New?']);
  removeQuestion(id);
  assert.equal(store.get('reviewer:v1:bank'), '[{"legacy":1}]');
});
