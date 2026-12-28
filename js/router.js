import { h } from './components/ui.js';

export function startRouter(routes, outlet) {
  function render(moveFocus) {
    const requested = location.hash.replace('#/', '');
    const name = Object.hasOwn(routes, requested) ? requested : 'home';
    const { title, view } = routes[name];

    outlet.replaceChildren(h('h1', {}, title), ...view());
    document.title = `${title} | College Reviewer`;
    for (const link of document.querySelectorAll('[data-route]')) {
      if (link.dataset.route === name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (moveFocus) {
      window.scrollTo(0, 0);
      outlet.focus({ preventScroll: true });
    }
  }
  window.addEventListener('hashchange', () => render(true));
  render(false);
}
