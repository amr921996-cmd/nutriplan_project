// Tiny History-API router: add('/meal/:id', handler)
export class Router {
  constructor() {
    this.routes = [];
  }

  add(pattern, handler) {
    const source = pattern.replace(/:(\w+)/g, '([^/]+)');
    this.routes.push({ regex: new RegExp(`^${source}/?$`), handler });
    return this;
  }

  navigate(path) {
    if (path !== location.pathname) history.pushState({}, '', path);
    this.resolve();
  }

  resolve() {
    const path = location.pathname;
    for (const { regex, handler } of this.routes) {
      const match = path.match(regex);
      if (match) return handler(...match.slice(1).map(decodeURIComponent));
    }
    history.replaceState({}, '', '/home'); // unknown URL -> home
    this.resolve();
  }

  start() {
    window.addEventListener('popstate', () => this.resolve());
    this.resolve();
  }
}
