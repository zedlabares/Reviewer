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

let cached; // the site's files are read once per visit

export async function loadContent(read = fetchJson) {
  let content;
  if (read !== fetchJson) content = await readContent(read);
  else {
    cached ??= readContent(read);
    content = await cached;
    if (content.issues.some(i => i.message.startsWith('Could not read'))) cached = undefined; // try again next time
  }
  // Questions added in the browser join the topic they are tagged with.
  const own = getBank().map(data => ({ file: 'local', data }));
  return { ...content, questions: [...content.questions, ...own] };
}

async function readContent(read) {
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
  const files = list(index?.subjects);
  const subjects = await Promise.all(files.map(open));
  for (const [i, subject] of subjects.entries()) {
    if (!subject) continue;
    content.subjects.push({ file: files[i], data: subject });
    for (const chapter of list(subject.chapters)) {
      // Summaries, question files and flashcard files are optional.
      for (const topic of list(chapter?.topics)) {
        if (!topic?.summary) continue;
        const summary = await open(topic.summary);
        if (summary) content.summaries.push({ file: topic.summary, topic: topic.id, data: summary });
      }
      for (const path of (Array.isArray(chapter?.questions) ? chapter.questions : chapter?.questions ? [chapter.questions] : [])) {
        const bank = await open(path);
        if (bank) addAll(content.questions, path, bank.questions);
      }
      for (const path of (Array.isArray(chapter?.flashcards) ? chapter.flashcards : chapter?.flashcards ? [chapter.flashcards] : [])) {
        const deck = await open(path);
        if (deck) addAll(content.cards, path, deck.cards);
      }
    }
  }
  return { ...content, issues: [...fileIssues, ...validate(content)] };
}

/** Questions without errors. Exams must pass verifiedOnly. */
export function usableQuestions({ questions, issues }, { verifiedOnly = false } = {}) {
  const bad = new Set(issues.filter(i => i.level === 'error').map(i => i.id));
  return questions.map(q => q.data)
    .filter(q => !bad.has(q.id) && (!verifiedOnly || q.status === 'verified'));
}
