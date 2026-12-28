export const RATINGS = ['again', 'hard', 'good', 'easy'];
const DAYS = [1, 2, 4, 8, 16];

/** Local calendar date, so "today" matches the student's clock. */
export function day(offset = 0, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

export function rate(card, rating, now = new Date()) {
  const old = card?.level || 0;
  // Reviewing before the due date never moves a card up.
  if (card?.due > day(0, now) && (rating === 'good' || rating === 'easy'))
    return { ...card, rating, last: day(0, now), reviews: card.reviews + 1 };
  const level = rating === 'again' ? 1 : rating === 'hard' ? Math.max(old, 1)
    : Math.min(old + (rating === 'easy' ? 2 : 1), DAYS.length);
  const wait = rating === 'again' ? 0 : rating === 'hard' ? 1 : DAYS[level - 1];
  return { level, rating, due: day(wait, now), last: day(0, now), reviews: (card?.reviews || 0) + 1 };
}

export const isDifficult = c => c?.rating === 'again' || c?.rating === 'hard';
export const isDue = (c, today = day()) => Boolean(c?.due) && c.due <= today;

/** Due difficult cards, other due cards, new cards, then scheduled ones. */
export function prioritize(ids, schedule, today = day()) {
  const rank = c => !c ? 2 : isDue(c, today) ? (isDifficult(c) ? 0 : 1) : (isDifficult(c) ? 3 : 4);
  return [...ids].sort((a, b) => rank(schedule[a]) - rank(schedule[b]));
}
