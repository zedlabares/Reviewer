import { getBank } from './bank.js';
import { validate } from './validator.js';

const SCHEMA = 1;
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = v => (Array.isArray(v) ? v : []);

async function fetchJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function loadContent(read = fetchJson) {
  const content = { subjects: [], summaries: [], questions: [], cards: [] };
  const fileIssues = [];
  const fail = (file, message) => fileIssues.push({ level: 'error', file, id: '', message });

  async function open(path) {
    // Only files inside data/, so paths keep working under a repository URL.
    if (typeof path !== 'string' || !path.startsWith('data/') || path.includes('..'))
      return fail(String(path), 'Path must be inside data/');
    try {
      const data = await read(path);
      if (data?.schemaVersion === SCHEMA) return data;
      fail(path, `schemaVersion must be ${SCHEMA}`);
    } catch (error) {
      fail(path, `Could not read file: ${error.message}`);
    }
  }
  const addAll = (target, file, array) => {
    if (!Array.isArray(array)) return fail(file, 'Expected a list of items');
    array.forEach(data => isObject(data) ? target.push({ file, data }) : fail(file, 'Item is not an object'));
  };

  const index = await open('data/index.json');
  for (const file of list(index?.subjects)) {
    const subject = await open(file);
    if (!subject) continue;
    content.subjects.push({ file, data: subject });
    for (const chapter of list(subject.chapters)) {
      for (const topic of list(chapter?.topics)) {
        const summary = await open(topic?.summary);
        if (summary) content.summaries.push({ file: topic.summary, topic: topic.id, data: summary });
      }
      const bank = await open(chapter?.questions);
      if (bank) addAll(content.questions, chapter.questions, bank.questions);
      const deck = await open(chapter?.flashcards);
      if (deck) addAll(content.cards, chapter.flashcards, deck.cards);
    }
  }
  const issues = [...fileIssues, ...validate(content)];
  // Questions added in the browser join the topic they are tagged with.
  const own = getBank().map(data => ({ file: 'local', data }));
  return { ...content, questions: [...content.questions, ...own], issues };
}

/** Questions without errors. Exams must pass verifiedOnly. */
export function usableQuestions({ questions, issues }, { verifiedOnly = false } = {}) {
  const bad = new Set(issues.filter(i => i.level === 'error').map(i => i.id));
  return questions.map(q => q.data)
    .filter(q => !bad.has(q.id) && (!verifiedOnly || q.status === 'verified'));
}
