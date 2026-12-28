import { h } from './ui.js';

const PART = 20000;

/** Shows all of the text, one part at a time, so huge documents stay responsive. */
export function materialPreview() {
  const text = h('div', { class: 'preview', tabindex: 0, role: 'region', 'aria-label': 'Extracted material' });
  const label = h('span', { role: 'status' });
  let parts = [], at = 0;
  const button = (name, step) => {
    const el = h('button', { type: 'button', class: 'btn' }, name);
    el.addEventListener('click', () => { at += step; draw(); });
    return el;
  };
  const prev = button('Previous part', -1);
  const next = button('Next part', 1);
  const pager = h('div', { class: 'actions' }, prev, next, label);
  const node = h('div', { hidden: true }, pager, text);

  function draw() {
    text.replaceChildren(...parts[at].flatMap(p => [p.heading ? h('strong', {}, p.heading) : '', h('p', {}, p.body)]));
    text.scrollTop = 0;
    label.textContent = `Part ${at + 1} of ${parts.length}`;
    prev.disabled = at === 0;
    next.disabled = at === parts.length - 1;
  }
  function show({ pages, paged }) {
    parts = [[]];
    let size = 0;
    pages.forEach((page, i) => {
      for (let start = 0; start < page.length || start === 0;) {
        let end = Math.min(start + PART, page.length);
        if (end < page.length) {
          const cut = page.lastIndexOf('\n', end);
          if (cut > start) end = cut + 1;
          else if (page.charCodeAt(end - 1) >> 10 === 0x36) end--; // keep surrogate pairs together
        }
        const body = page.slice(start, end);
        if (size && size + body.length > PART) { parts.push([]); size = 0; }
        parts.at(-1).push({ heading: paged ? `Page ${i + 1}${start ? ' (continued)' : ''}` : '', body });
        size += body.length;
        start = end || 1;
      }
    });
    at = 0;
    pager.hidden = parts.length === 1;
    node.hidden = false;
    draw();
  }
  return { node, show, hide: () => { node.hidden = true; } };
}
