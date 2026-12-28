import test from 'node:test';
import assert from 'node:assert/strict';
import { ground, localGenerate } from '../js/core/generator.js';
import { addToBank, getBank } from '../js/data/bank.js';
import worker from '../backend/worker.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const doc = { name: 'n.pdf', paged: true, pages: ['Intro page.', 'Osmosis is the net movement of water across a membrane.'] };
const cfg = { count: 5, difficulty: 'easy', types: ['true-false'] };
const good = { type: 'true-false', question: 'Water moves in osmosis.', answer: true, explanation: 'Stated.', quote: 'net movement of water across a membrane' };

test('unsupported items are dropped and the page is found', () => {
  const out = ground([good, { ...good, question: 'Other', quote: 'mitochondria make all of the energy' }, good], doc, cfg);
  assert.equal(out.length, 1);
  assert.equal(out[0].source.location, 'p. 2');
});
test('local rules use document sentences', () => assert.equal(localGenerate(doc, cfg).length, 1));
test('duplicates are not saved twice', () => {
  const [q] = ground([good], doc, cfg);
  assert.equal(addToBank(q, 'Bio', 'T', '2026-12-28'), 'saved');
  assert.equal(addToBank(q, 'Bio', 'T', '2026-12-28'), 'duplicate');
  assert.equal(getBank().length, 1);
});
test('worker checks origin and code, and keeps the key server-side', async () => {
  const env = { ALLOWED_ORIGIN: 'https://a.github.io', ACCESS_CODE: 's', ANTHROPIC_API_KEY: 'k' };
  const call = (origin, code) => worker.fetch(new Request('https://w.test', { method: 'POST',
    headers: { origin, 'x-access-code': code }, body: JSON.stringify({ text: 'x', count: 1, difficulty: 'easy', types: ['true-false'] }) }), env);
  assert.equal((await call('https://evil.test', 's')).status, 403);
  assert.equal((await call(env.ALLOWED_ORIGIN, 'no')).status, 401);
  let sent;
  globalThis.fetch = async (url, o) => { sent = o; return Response.json({ content: [{ type: 'text', text: JSON.stringify([good]) }] }); };
  const res = await call(env.ALLOWED_ORIGIN, 's');
  assert.equal((await res.json()).questions.length, 1);
  assert.equal(sent.headers['x-api-key'], 'k');
});
