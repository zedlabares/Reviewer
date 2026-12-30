import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadContent, usableQuestions } from '../js/data/content-loader.js';

const BANK = 'data/sample-biology/questions/c1.json';
// The site ships no sample questions, so tests supply their own.
const read = async path => JSON.parse(await readFile(new URL(path === BANK ? 'fixtures/questions.json' : `../${path}`, import.meta.url)));
const broken = change => loadContent(async path => {
  const data = await read(path);
  if (path === BANK) change(data.questions);
  return data;
});

test('sample content loads cleanly and is all draft', async () => {
  const content = await loadContent(read);
  assert.deepEqual(content.issues, []);
  assert.equal(usableQuestions(content).length, 68);
  assert.equal(usableQuestions(content, { verifiedOnly: true }).length, 0);
});

const cases = [
  ['missing answer', q => delete q[0].answer, /does not match/],
  ['missing explanation', q => delete q[0].explanation, /Missing explanation/],
  ['wrong answer key', q => { q[0].answer = 'z'; }, /does not match/],
  ['text as true/false answer', q => { q[2].answer = 'false'; }, /true or false/],
  ['empty identification answers', q => { q[3].answer = []; }, /accepted answers/],
  ['duplicate id', q => { q[1].id = q[0].id; }, /Duplicate id/],
  ['duplicate question', q => q.push({ ...q[3], id: 'copy' }), /Duplicate of/],
  ['unverified "verified"', q => { q[0].status = 'verified'; }, /verifiedBy/],
  ['reference without document', q => { q[0].source = { kind: 'reference' }; }, /Missing document/],
  ['non-object item', q => q.push(null), /not an object/],
];
for (const [name, change, expected] of cases) {
  test(`detects ${name}`, async () => {
    const { issues } = await broken(change);
    assert.ok(issues.some(i => expected.test(i.message)), JSON.stringify(issues));
  });
}

test('invalid questions are excluded', async () => {
  const content = await broken(q => { q[0].answer = 'z'; });
  assert.equal(usableQuestions(content).length, 67);
});

test('reports unreadable files', async () => {
  const { issues } = await loadContent(async () => { throw new Error('404'); });
  assert.match(issues[0].message, /Could not read/);
});
