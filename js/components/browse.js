import { h, note, list } from './ui.js';
import { loadContent } from '../data/content-loader.js';

export const arr = v => (Array.isArray(v) ? v : []);
export const href = (page, id) => `#/${page}/${encodeURIComponent(id)}`;

/** Shows a loading note, then whatever build(content) returns. */
export function contentPage(build) {
  const box = h('div', {}, note('Loading content…'));
  loadContent().then(content => box.replaceChildren(...build(content)))
    .catch(() => box.replaceChildren(note('This page could not be displayed. Check the content in Settings.')));
  return [box];
}

/** Finds a subject, chapter or topic by id, along with its parents. */
export function find({ subjects }, level, id) {
  for (const { data: subject } of subjects) {
    if (level === 'subject' && subject.id === id) return { subject };
    for (const chapter of arr(subject.chapters)) {
      if (level === 'chapter' && chapter.id === id) return { subject, chapter };
      const topic = level === 'topic' && arr(chapter.topics).find(t => t.id === id);
      if (topic) return { subject, chapter, topic };
    }
  }
}

export function counts({ questions, cards }, topics) {
  const ids = new Set(arr(topics).map(t => t.id));
  const bank = questions.filter(q => ids.has(q.data.tags?.topic));
  const verified = bank.filter(q => q.data.status === 'verified').length;
  const deck = cards.filter(c => ids.has(c.data.topic)).length;
  return `Questions: ${verified} verified, ${bank.length - verified} draft. Flashcards: ${deck}.`;
}

export const linkList = items => list(items.map(({ to, title, lines = [] }) => [
  h('a', { class: 'row', href: to }, h('strong', {}, title), ...lines.map(line => h('span', {}, line))),
]));

export function breadcrumbs(...trail) {
  const steps = [['Subjects', '#/subjects'], ...trail];
  return h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, h('ol', {}, ...steps.map(
    ([text, to], i) => h('li', {}, i < steps.length - 1
      ? h('a', { href: to }, text) : h('span', { 'aria-current': 'page' }, text)))));
}

export function notFound(kind, setTitle) {
  setTitle(`${kind} not found`);
  return [breadcrumbs(['Not found']),
    note(`This ${kind.toLowerCase()} does not exist or could not be loaded. The link may be wrong or out of date.`),
    h('a', { class: 'btn primary', href: '#/subjects' }, 'Back to subjects')];
}
