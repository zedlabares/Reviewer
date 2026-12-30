import { h } from './ui.js';

/** Inputs for enumeration and matching. onChange gets '' when nothing is filled in. */
export function writtenAnswer(q, value, onChange, disabled = false) {
  if (q.type === 'enumeration') {
    const area = h('textarea', { class: 'answer', rows: Math.max(3, q.answer.length), disabled });
    area.value = value ?? '';
    area.addEventListener('input', () => onChange(area.value.trim() ? area.value : ''));
    return h('label', { class: 'field' }, `List ${q.answer.length} answers, one per line`, area);
  }
  const given = q.pairs.map((_, i) => value?.[i] ?? '');
  const options = q.pairs.map(p => p.right).sort((a, b) => a.localeCompare(b));
  return h('div', {}, ...q.pairs.map((pair, i) => {
    const select = h('select', { class: 'answer', disabled },
      h('option', { value: '' }, 'Choose a match'), ...options.map(o => h('option', { value: o }, o)));
    select.value = given[i];
    select.addEventListener('change', () => {
      given[i] = select.value;
      onChange(given.some(Boolean) ? [...given] : '');
    });
    return h('label', { class: 'field' }, pair.left, select);
  }));
}
