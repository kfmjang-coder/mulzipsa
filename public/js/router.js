const routes = {};

export const router = {
  current: null,
  modalOpen: false,

  register(path, handler) { routes[path] = handler; },

  init() {
    window.addEventListener('popstate', (e) => this.handlePopState(e));
    this.navigate(location.pathname || '/', { replace: true });
  },

  navigate(path, opts = {}) {
    if (path === this.current && !opts.replace) return;
    if (opts.replace) history.replaceState({ path }, '', path);
    else history.pushState({ path }, '', path);
    this.render(path);
  },

  back() { history.back(); },

  handlePopState(e) {
    if (this.modalOpen) {
      this.closeModal();
      history.pushState({ path: this.current }, '', this.current);
      return;
    }
    const path = (e.state && e.state.path) || '/';
    this.render(path);
  },

  render(path) {
    this.current = path;
    const root = document.getElementById('app');
    let handler = routes[path];
    if (!handler) {
      for (const pattern in routes) {
        if (pattern.includes(':')) {
          const re = new RegExp('^' + pattern.replace(/:[^/]+/g, '([^/]+)') + '$');
          if (path.match(re)) { handler = routes[pattern]; break; }
        }
      }
    }
    if (!handler) handler = routes['/'];
    handler(root, path);
  },

  openModal(renderFn) {
    this.modalOpen = true;
    const root = document.getElementById('modal-root');
    root.innerHTML = '';
    renderFn(root);
    history.pushState({ path: this.current, modal: true }, '', this.current);
  },

  closeModal() {
    this.modalOpen = false;
    document.getElementById('modal-root').innerHTML = '';
  },
};
