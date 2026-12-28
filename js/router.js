import { h } from './components/ui.js';

export function startRouter(routes, outlet) {
  function render(moveFocus) {
    const [requested, id = ''] = location.hash.replace('#/', '').split('/');
    const name = requested || 'home';
    // Never show Home for an unknown address: that hides missing or outdated files.
    const missing = { title: 'Page not found', view: () => [
      h('p', {}, `No page is registered for "${name}". If you just updated the site, reload it.`),
      h('a', { class: 'btn primary', href: '#/home' }, 'Go to Home')] };
    const { title, view, nav = name } = Object.hasOwn(routes, name) ? routes[name] : missing;

    const heading = h('h1', {});
    const setTitle = text => {
      if (!heading.isConnected) return; // the person has already moved on
      heading.textContent = text;
      document.title = `${text} | College Reviewer`;
    };
    outlet.replaceChildren(heading);
    setTitle(title);
    outlet.append(...view(id, setTitle));
    for (const link of document.querySelectorAll('[data-route]')) {
      if (link.dataset.route === nav) link.setAttribute('aria-current', 'page');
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
