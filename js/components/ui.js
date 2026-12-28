// Strings are always inserted as text, never as HTML.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== false && value != null) el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children);
  return el;
}

export const panel = (...children) => h('div', { class: 'panel' }, ...children);
export const note = text => h('p', { class: 'muted' }, text);
export const linkButton = (text, href) => h('a', { class: 'btn primary', href }, text);
export const list = rows => h('ul', { class: 'list' }, ...rows.map(row => h('li', {}, ...row)));
export const meter = (label, value) =>
  h('div', {}, h('span', {}, `${label}: ${value}%`),
    h('progress', { max: 100, value, 'aria-label': label }));

export function radioGroup(legend, name, options, selected, onChange) {
  const choices = options.map(([value, text]) => {
    const input = h('input', { type: 'radio', name, value, checked: value === selected });
    input.addEventListener('change', () => onChange(value));
    return h('label', {}, input, text);
  });
  return h('fieldset', {}, h('legend', {}, legend), h('div', { class: 'options' }, ...choices));
}
