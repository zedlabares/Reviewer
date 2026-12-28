export const TEXT_LIMIT = 40000;
const flat = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const keyOf = q => flat(`${q.scenario ?? ''} ${q.question}`);
const filled = v => typeof v === 'string' && v.trim() !== '';

export function isValid(q) {
  if (!filled(q?.question) || !filled(q.explanation)) return false;
  if (q.type === 'true-false') return typeof q.answer === 'boolean';
  if (q.type === 'identification') return Array.isArray(q.answer) && q.answer.length > 0 && q.answer.every(filled);
  return q.type === 'multiple-choice' && Array.isArray(q.choices) && q.choices.length >= 2
    && q.choices.every(c => filled(c?.id) && filled(c.text))
    && new Set(q.choices.map(c => flat(c.text))).size === q.choices.length
    && q.choices.some(c => c.id === q.answer);
}

/** Keeps only complete items whose supporting quote really is in the document. */
export function ground(items, doc, { difficulty, types, count }) {
  const pages = doc.pages.map(flat);
  const whole = pages.join(' ');
  const seen = new Set();
  return (Array.isArray(items) ? items : []).filter(q => {
    const quote = flat(q?.quote ?? '');
    if (!isValid(q) || !types.includes(q.type) || quote.length < 15 || !whole.includes(quote) || seen.has(keyOf(q))) return false;
    return seen.add(keyOf(q));
  }).slice(0, count).map(q => {
    const page = pages.findIndex(p => p.includes(flat(q.quote))) + 1;
    return { type: q.type, question: q.question, answer: q.answer, explanation: q.explanation,
      ...(q.type === 'multiple-choice' && { choices: q.choices.map(c => ({ id: c.id, text: c.text })) }),
      difficulty, quote: q.quote,
      source: { kind: 'reference', document: doc.name, location: doc.paged && page ? `p. ${page}` : null } };
  });
}

/** Not AI: rewords "Term is/refers to ..." sentences found in the text. */
export function localGenerate(doc, config) {
  const found = [];
  for (const sentence of doc.pages.join('\n').split(/(?<=[.!?])\s+|\n+/)) {
    const m = sentence.trim().match(/^(?:(?:A|An|The) )?([\p{L}][\p{L} -]{2,40}?) (?:is|are|refers to|means) (.{20,220})\.$/u);
    if (m && m[1].split(' ').length <= 4 && !/^(this|that|these|those|it|there|they|which|he|she)\b/i.test(m[1])
      && !found.some(f => flat(f.term) === flat(m[1]))) found.push({ term: m[1], text: m[2], quote: sentence.trim() });
  }
  const items = found.map((f, i) => {
    const type = config.types[i % config.types.length];
    const others = found.filter(o => o !== f).map(o => o.term);
    const base = { type, quote: f.quote, explanation: `The document states: ${f.quote}` };
    if (type === 'identification') return { ...base, question: `Identify the term described: ${f.text}`, answer: [f.term] };
    if (type === 'true-false') {
      const truth = i % 2 === 0 || !others.length;
      return { ...base, question: `According to the material, "${truth ? f.term : others[i % others.length]}" is described as: ${f.text}`, answer: truth };
    }
    if (others.length < 3) return null;
    const texts = [0, 1, 2].map(n => others[(i + n) % others.length]);
    texts.splice(i % 4, 0, f.term);
    return { ...base, question: `Which term is described as: ${f.text}`,
      choices: texts.map((text, n) => ({ id: 'abcd'[n], text })), answer: 'abcd'[i % 4] };
  }).filter(Boolean);
  return ground(items, doc, config);
}

export async function aiGenerate(doc, config, { url, code }) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-access-code': code },
    body: JSON.stringify({ text: doc.pages.join('\n').slice(0, TEXT_LIMIT), ...config }),
    signal: AbortSignal.timeout(120000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The AI service answered with status ${response.status}.`);
  return ground(data.questions, doc, config);
}
