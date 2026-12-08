// Tiny hash router: the browser back button works and links can be deep-linked.
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  return parts.length ? parts : ['home'];
}

export const route = $state({ parts: parse() });

window.addEventListener('hashchange', () => {
  route.parts = parse();
});

let depth = 0; // in-app navigations we can safely go back through

export function go(path) {
  const target = '#/' + path.replace(/^\/+/, '');
  if (location.hash !== target) { depth++; location.hash = target; }
}

export function back(fallback = 'home') {
  if (depth > 0) { depth--; history.back(); }
  else location.replace('#/' + fallback);
}

export const TABS = ['home', 'workout', 'programs', 'progress', 'settings'];
