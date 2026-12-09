const key = 'diario-theme';
const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');
const valid = value => value === 'light' || value === 'dark';
let preference;
let control;

try {
  const saved = window.localStorage.getItem(key);
  if (valid(saved)) preference = saved;
} catch {
  // The toggle still works on this page if browser storage is unavailable.
}

function applyTheme() {
  const theme = preference ?? (system.matches ? 'dark' : 'light');
  root.dataset.theme = theme;
  control?.setAttribute('aria-pressed', String(theme === 'dark'));
}

applyTheme();
system.addEventListener('change', applyTheme);
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  preference = valid(event.newValue) ? event.newValue : undefined;
  applyTheme();
});
document.addEventListener('DOMContentLoaded', () => {
  control = document.querySelector('.theme-switch');
  if (!control) return;
  applyTheme();
  control.hidden = false;
  control.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      window.localStorage.setItem(key, preference);
    } catch {
      // Keep the current selection for this page.
    }
    applyTheme();
  });
});
