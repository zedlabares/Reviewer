import test from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, score } from '../js/core/scoring.js';

test('identification ignores case and spacing only', () => {
  const q = { type: 'identification', answer: ['facilitated diffusion'] };
  assert.ok(isCorrect(q, '  Facilitated   DIFFUSION '));
  assert.ok(!isCorrect(q, 'diffusion'));
});
test('unanswered scores zero and percent has one decimal', () => {
  const qs = [1, 2, 3].map(id => ({ id, type: 'true-false', answer: false }));
  assert.deepEqual(score(qs, { 1: false, 2: true }), { correct: 1, total: 3, percent: '33.3' });
});
