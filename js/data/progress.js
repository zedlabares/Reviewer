// Stores ids and answers only; question and card text stays in the JSON files.
const KEY = 'reviewer:v1:progress';

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export const getTopic = id => readAll()[id] ?? {};

/** Returns false when the browser refuses to save. */
export function saveTopic(id, change) {
  const all = readAll();
  all[id] = { ...all[id], ...change };
  try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
}
export const isComplete = id => getTopic(id).completed === true;
