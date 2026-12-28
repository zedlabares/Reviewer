import { h, note } from './ui.js';

export function flashcardsView(cards, saved = {}, save) {
  if (!cards.length) return [note('No flashcards are available for this topic.')];
  const byId = new Map(cards.map(c => [c.id, c]));
  const ids = [...byId.keys()];
  // Keep a saved shuffle only while it still matches the deck.
  let order = saved.order?.length === ids.length && saved.order.every(i => byId.has(i)) ? saved.order : ids;
  let index = Math.min(Math.max(saved.index || 0, 0), ids.length - 1);
  const seen = new Set((saved.seen ?? []).filter(i => byId.has(i)));
  let flipped = false;

  const count = h('p', { class: 'muted', role: 'status' });
  const face = h('button', { type: 'button', class: 'flashcard', 'aria-live': 'polite' });
  const button = (text, action) => {
    const el = h('button', { type: 'button', class: 'btn' }, text);
    el.addEventListener('click', () => { action(); flipped = false; store(); draw(); });
    return el;
  };
  const prev = button('Previous', () => index--);
  const next = button('Next', () => index++);
  const shuffle = button('Shuffle', () => {
    order = [...order];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    index = 0;
  });
  const store = () => save({ order, index, seen: [...seen] });

  function draw() {
    const card = byId.get(order[index]);
    face.replaceChildren(
      h('small', {}, `${flipped ? 'Answer' : 'Question'}${card.status === 'verified' ? '' : ' (draft)'}`),
      h('span', {}, flipped ? card.back : card.front),
      h('small', {}, `Select to show the ${flipped ? 'question' : 'answer'}`));
    count.textContent = `Card ${index + 1} of ${order.length}. Answers revealed: ${seen.size}.`;
    prev.disabled = index === 0;
    next.disabled = index === order.length - 1;
  }
  face.addEventListener('click', () => {
    flipped = !flipped;
    seen.add(order[index]);
    draw();
    store();
  });
  draw();
  return [count, face, h('div', { class: 'actions' }, prev, next, shuffle)];
}
