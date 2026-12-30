import { isValid, keyOf } from './question.js';

export const FORMAT_VERSION = 1;
const APP = 'college-reviewer';
const LEVELS = ['all', 'subject', 'chapter', 'topic'];
const text = v => typeof v === 'string' && v.trim() !== '';
export const inScope = (q, { level, id }) => level === 'all' || q.tags[level] === id;

export function buildBackup(questions, scope, names = {}, now = new Date()) {
  const chosen = questions.filter(q => inScope(q, scope));
  const used = Object.fromEntries(chosen.map(q => [q.tags.topic, names[q.tags.topic]]).filter(([, n]) => n));
  return { app: APP, formatVersion: FORMAT_VERSION, createdAt: now.toISOString(), scope, names: used, questions: chosen };
}

const wellFormed = q => {
  try {
    return isValid(q) && text(q.id) && ['subject', 'chapter', 'topic'].every(k => text(q.tags?.[k]))
      && ['easy', 'moderate', 'hard'].includes(q.tags.difficulty)
      && (q.scenario === undefined || typeof q.scenario === 'string')
      && (q.type !== 'multiple-choice' || new Set(q.choices.map(c => c.id)).size === q.choices.length);
  } catch { return false; }
};

/** Accepts the whole file or nothing. */
export function parseBackup(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('This is not a valid JSON file. It may be damaged or incomplete.'); }
  if (data?.app !== APP) throw new Error('This is not a backup from this reviewer.');
  if (data.formatVersion !== FORMAT_VERSION)
    throw new Error(`Backup format version ${data.formatVersion} is not supported. This site reads version ${FORMAT_VERSION}.`);
  const { questions, scope } = data;
  if (!Array.isArray(questions) || !questions.length) throw new Error('The backup contains no questions.');
  const bad = questions.flatMap((q, i) => (wellFormed(q) ? [] : [i + 1]));
  if (bad.length) throw new Error(`Nothing was imported. ${bad.length} question(s) are incomplete or invalid, starting with number ${bad[0]}.`);
  if (!LEVELS.includes(scope?.level) || !questions.every(q => inScope(q, scope)))
    throw new Error('The backup’s stated contents do not match its questions.');
  return data;
}

const signature = q => `${q.tags.topic}\n${keyOf(q)}`;

/** Works out the result without changing anything. Replace affects only the backup's scope. */
export function planImport(existing, backup, { replace, keepDuplicates }) {
  const removed = replace ? existing.filter(q => isValid(q) && q.tags && inScope(q, backup.scope)) : [];
  const result = existing.filter(q => !removed.includes(q));
  const ids = new Set(result.map(q => q?.id));
  const seen = new Set(result.filter(q => q?.tags && typeof q.question === 'string').map(signature));
  let added = 0, duplicates = 0;
  for (const q of backup.questions) {
    const duplicate = seen.has(signature(q));
    seen.add(signature(q));
    if (duplicate) duplicates++;
    if (duplicate && !keepDuplicates) continue;
    let id = q.id;
    for (let n = 2; ids.has(id); n++) id = `${q.id}-${n}`;
    ids.add(id);
    result.push({ ...q, id, revision: Number.isInteger(q.revision) ? q.revision : 1 });
    added++;
  }
  return { result, added, duplicates, skipped: keepDuplicates ? 0 : duplicates, removed: removed.length, total: backup.questions.length };
}
