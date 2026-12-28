import { h, note } from './ui.js';
import { RATINGS, rate, isDifficult, prioritize, day } from '../core/spaced-repetition.js';

export function flashcardsView(cards, saved, save) {
  if (!cards.length) return [note('No flashcards are available for this topic.')];
  const byId = new Map(cards.map(c => [c.id, c]));
  const ids = [...byId.keys()];
  const schedule = { ...saved.cards };
  const seen = new Set(saved.seen.filter(i => byId.has(i)));
  const intact = saved.order.length === ids.length && ids.every(i => saved.order.includes(i));
  // Phase 3 saved no "shuffled" flag: a changed order means it was shuffled.
  let shuffled = intact && (saved.shuffled ?? saved.order.join() !== ids.join());
  let order = shuffled ? [...saved.order] : prioritize(ids, schedule);
  const resume = saved.current ?? saved.order[saved.index];
  let session = [...order];
  let index = Math.max(session.indexOf(resume), 0);
  let difficultOnly = false, flipped = false;

  const count = h('p', { class: 'muted', role: 'status' });
  const due = h('p', { class: 'muted' });
  const face = h('button', { type: 'button', class: 'flashcard', 'aria-live': 'polite' });
  const button = (text, action) => {
    const el = h('button', { type: 'button', class: 'btn' }, text);
    el.addEventListener('click', action);
    return el;
  };
  const store = reviewed => save({ order, shuffled, current: session[index], seen: [...seen], cards: schedule }, reviewed);
  const move = step => { index += step; flipped = false; draw(); store(); };
  const prev = button('Previous', () => move(-1));
  const next = button('Next', () => move(1));
  const shuffle = button('Shuffle', () => {
    for (let i = session.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [session[i], session[j]] = [session[j], session[i]];
    }
    if (!difficultOnly) { order = [...session]; shuffled = true; }
    index = 0;
    move(0);
  });
  const filter = button('', () => {
    difficultOnly = !difficultOnly;
    session = difficultOnly ? prioritize(order.filter(i => isDifficult(schedule[i])), schedule) : [...order];
    index = 0; flipped = false; draw();
    if (!difficultOnly) store();
  });
  const ratings = h('div', { class: 'actions', role: 'group', 'aria-label': 'Rate this card' },
    ...RATINGS.map(r => button(r[0].toUpperCase() + r.slice(1), () => {
      const id = session[index];
      schedule[id] = rate(schedule[id], r);
      // "Again" comes back at the end of this session.
      if (r === 'again') session.push(...session.splice(index, 1));
      else if (difficultOnly && !isDifficult(schedule[id])) session.splice(index, 1);
      else if (index < session.length - 1) index++;
      index = Math.max(Math.min(index, session.length - 1), 0);
      flipped = false; draw(); store(true); face.focus();
    })));

  function draw() {
    const card = byId.get(session[index]);
    const difficult = ids.filter(i => isDifficult(schedule[i])).length;
    filter.textContent = difficultOnly ? 'Review all cards' : `Difficult only (${difficult})`;
    filter.disabled = !difficultOnly && !difficult;
    face.disabled = !card;
    ratings.hidden = !card || !flipped;
    prev.disabled = !card || index === 0;
    next.disabled = !card || index >= session.length - 1;
    shuffle.disabled = session.length < 2;
    if (!card) {
      face.replaceChildren(h('span', {}, 'No difficult cards left.'));
      count.textContent = due.textContent = '';
      return;
    }
    face.replaceChildren(
      h('small', {}, `${flipped ? 'Answer' : 'Question'}${card.status === 'verified' ? '' : ' (draft)'}`),
      h('span', {}, flipped ? card.back : card.front),
      h('small', {}, flipped ? 'Rate how well you knew it' : 'Select to show the answer'));
    count.textContent = `Card ${index + 1} of ${session.length}. Answers revealed: ${seen.size}.`;
    const when = schedule[card.id]?.due;
    due.textContent = `Next review: ${!when ? 'not scheduled yet' : when <= day() ? 'due today' : when}`;
  }
  face.addEventListener('click', () => {
    flipped = !flipped;
    seen.add(session[index]);
    draw();
    store();
  });
  draw();
  return [count, face, due, ratings, h('div', { class: 'actions' }, prev, next, shuffle, filter)];
}
