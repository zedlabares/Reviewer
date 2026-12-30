export const TYPES = ['multiple-choice', 'true-false', 'identification', 'enumeration', 'matching'];
export const DIFFICULTIES = ['easy', 'moderate', 'hard'];
export const SKILLS = ['understanding', 'application', 'analysis', 'problem-solving'];
const STATUSES = ['draft', 'verified'];

const filled = v => typeof v === 'string' && v.trim() !== '';
const items = v => (Array.isArray(v) ? v : []);
const words = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const overlap = (a, b) => {
  const x = new Set(a.split(' ')), y = new Set(b.split(' '));
  const both = [...x].filter(w => y.has(w)).length;
  return both / (x.size + y.size - both);
};

/** Returns [{ level: 'error' | 'warning', file, id, message }]. */
export function validate({ subjects, summaries, questions, cards }) {
  const issues = [];
  const ids = new Set();
  const topics = new Map(); // topic id -> { subject, chapter }
  const report = (entry, message, level = 'error') =>
    issues.push({ level, file: entry.file, id: entry.data?.id ?? entry.data?.topic ?? '', message });
  const need = (entry, object, ...fields) => fields.forEach(f => {
    if (!filled(object?.[f])) report(entry, `Missing ${f}`);
  });
  const unique = (entry, id) => {
    if (!filled(id)) return report(entry, 'Missing id');
    if (ids.has(id)) report(entry, `Duplicate id "${id}"`);
    ids.add(id);
  };
  const checkReview = entry => {
    const { source, status, verifiedBy, verifiedOn } = entry.data;
    if (source?.kind === 'reference') {
      need(entry, source, 'document');
      if (!filled(source.location)) report(entry, 'Reference has no page or section', 'warning');
    } else if (source?.kind !== 'supplementary') report(entry, 'source.kind must be reference or supplementary');
    if (!STATUSES.includes(status)) report(entry, 'status must be draft or verified');
    if (status === 'verified' && !(filled(verifiedBy) && filled(verifiedOn)))
      report(entry, 'Verified content needs verifiedBy and verifiedOn');
  };

  for (const entry of subjects) {
    unique(entry, entry.data.id);
    need(entry, entry.data, 'title');
    if (!items(entry.data.chapters).length) report(entry, 'Subject has no chapters');
    const describe = item => {
      if (item && !filled(item.description)) report(entry, `No description for "${item.id}"`, 'warning');
    };
    describe(entry.data);
    for (const chapter of items(entry.data.chapters)) {
      describe(chapter);
      items(chapter?.topics).forEach(describe);
      unique(entry, chapter?.id);
      need(entry, chapter, 'title', 'questions', 'flashcards');
      for (const topic of items(chapter?.topics)) {
        unique(entry, topic?.id);
        need(entry, topic, 'title', 'summary');
        topics.set(topic?.id, { subject: entry.data.id, chapter: chapter.id });
      }
    }
  }

  for (const entry of summaries) {
    const { topic, sections, keyTerms } = entry.data;
    if (topic !== entry.topic) report(entry, `Summary topic should be "${entry.topic}"`);
    if (!items(sections).length) report(entry, 'Missing sections');
    items(sections).forEach(s => {
      need(entry, s, 'heading');
      if (![s?.body, ...items(s?.paragraphs), ...items(s?.bullets)].some(filled)) report(entry, 'Section has no text');
    });
    items(keyTerms).forEach(k => need(entry, k, 'term', 'definition'));
    checkReview(entry);
  }

  const seen = [];
  for (const entry of questions) {
    const q = entry.data;
    unique(entry, q.id);
    need(entry, q, 'question', 'explanation');
    checkReview(entry);
    if (!Number.isInteger(q.revision) || q.revision < 1) report(entry, 'revision must be a positive whole number');
    const place = topics.get(q.tags?.topic);
    if (!place) report(entry, 'Unknown topic tag');
    else if (q.tags.subject !== place.subject || q.tags.chapter !== place.chapter)
      report(entry, 'Subject or chapter tag does not match the topic');
    if (!DIFFICULTIES.includes(q.tags?.difficulty)) report(entry, 'Invalid difficulty');
    if (!SKILLS.includes(q.tags?.skill)) report(entry, 'Invalid cognitive skill');

    if (!TYPES.includes(q.type)) report(entry, 'Invalid question type');
    if (q.type === 'true-false' && typeof q.answer !== 'boolean') report(entry, 'Answer must be true or false');
    if (q.type === 'identification' && !(items(q.answer).length && q.answer.every(filled)))
      report(entry, 'Answer must be a list of accepted answers');
    if (q.type === 'enumeration' && !(items(q.answer).length >= 2 && q.answer.every(filled)))
      report(entry, 'Answer must list at least 2 items');
    if (q.type === 'matching' && !(items(q.pairs).length >= 2 && q.pairs.every(p => filled(p?.left) && filled(p?.right))))
      report(entry, 'Needs at least 2 complete pairs');
    if (q.type === 'multiple-choice') {
      const choices = items(q.choices);
      const keys = choices.map(c => c?.id);
      if (choices.length < 2) report(entry, 'Needs at least 2 choices');
      choices.forEach(c => need(entry, c, 'id', 'text'));
      if (new Set(keys).size !== keys.length) report(entry, 'Duplicate choice id');
      if (new Set(choices.map(c => words(c?.text))).size !== choices.length) report(entry, 'Duplicate choice text');
      if (!keys.includes(q.answer)) report(entry, 'Answer does not match any choice');
      keys.filter(k => k !== q.answer && !filled(q.choiceNotes?.[k]))
        .forEach(k => report(entry, `No explanation for wrong choice "${k}"`));
      Object.keys(q.choiceNotes ?? {}).filter(k => !keys.includes(k) || k === q.answer)
        .forEach(k => report(entry, `Wrong-choice note on "${k}" is not a wrong choice`));
    }

    const text = words(`${q.scenario ?? ''} ${q.question ?? ''}`);
    const twin = seen.find(s => s.text === text);
    if (twin) report(entry, `Duplicate of question "${twin.id}"`);
    else {
      const near = seen.find(s => overlap(s.text, text) >= 0.85);
      if (near) report(entry, `Very similar to question "${near.id}"`, 'warning');
    }
    seen.push({ id: q.id, text });
  }

  for (const entry of cards) {
    unique(entry, entry.data.id);
    need(entry, entry.data, 'front', 'back');
    if (!topics.has(entry.data.topic)) report(entry, 'Unknown topic');
    checkReview(entry);
  }
  return issues;
}
