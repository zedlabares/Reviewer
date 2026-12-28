import test from 'node:test';
import assert from 'node:assert/strict';
import { rate, prioritize, isDifficult, day } from '../js/core/spaced-repetition.js';
import { stats } from '../js/core/stats.js';
import * as p from '../js/data/progress.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const now = new Date(2026, 11, 31);

test('ratings schedule across a year boundary', () => {
  assert.equal(rate(undefined, 'again', now).due, '2026-12-31');
  assert.equal(rate(undefined, 'hard', now).due, '2027-01-01');
  assert.equal(rate(undefined, 'good', now).due, '2027-01-01');
  assert.equal(rate(undefined, 'easy', now).due, '2027-01-02');
  assert.equal(rate({ level: 3 }, 'good', now).due, day(8, now));
  assert.equal(rate({ level: 5 }, 'easy', now).level, 5);
  assert.equal(rate({ level: 4 }, 'again', now).level, 1);
  assert.equal(rate({ level: 4 }, 'hard', now).level, 4);
  assert.ok(isDifficult({ rating: 'hard' }) && !isDifficult({ rating: 'easy' }));
});
test('early reviews do not promote a card', () => {
  const first = rate(undefined, 'good', now);
  const again = rate(first, 'easy', now);
  assert.deepEqual([again.level, again.due, again.reviews], [first.level, first.due, 2]);
});
test('due difficult cards come first', () => {
  const s = { a: { rating: 'good', due: '2027-02-01' }, b: { rating: 'good', due: '2026-01-01' }, c: { rating: 'again', due: '2026-01-01' } };
  assert.deepEqual(prioritize(['a', 'b', 'c', 'd'], s, '2026-12-31'), ['c', 'b', 'd', 'a']);
});
test('corrupted storage is backed up and ignored', () => {
  store.set('reviewer:v1:progress', '{oops');
  assert.equal(p.getTopic('t').completed, false);
  assert.equal(store.get('reviewer:v1:progress:corrupt'), '{oops');
  store.set('reviewer:v1:progress', '{"t":{"flash":{"order":5,"cards":{"x":null}},"quiz":"no","best":{"total":0}}}');
  const t = p.getTopic('t');
  assert.deepEqual([t.flash.order, t.flash.cards, t.quiz, t.best], [[], {}, undefined, undefined]);
});
test('statistics and reset', () => {
  const content = { subjects: [{ data: { title: 'S', chapters: [{ title: 'C', topics: [{ id: 't1' }, { id: 't2' }] }] } }], cards: [{ data: { id: 'x', topic: 't1' } }] };
  store.clear();
  p.saveTopic('t1', { completed: true, best: { correct: 3, total: 4 }, flash: { cards: { x: rate(undefined, 'again', now), gone: rate(undefined, 'good', now) } } });
  p.logActivity({ type: 'review', topic: 't1', date: '2026-12-31' });
  p.logActivity({ type: 'review', topic: 't1', date: '2026-12-31' });
  const s = stats(content, p.getAll(), p.getActivity(), '2026-12-31');
  assert.deepEqual([s.done, s.total, s.reviewed, s.reviews, s.due, s.difficult, s.averageBest, s.recent[0].count], [1, 2, 1, 1, 1, 1, 75, 2]);
  p.resetProgress();
  assert.equal(store.size, 0);
});
