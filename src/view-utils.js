const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value = '') => String(value).replace(/[&<>"']/g, char => escapes[char]);
export const selected = (value, current) => value === current ? ' selected' : '';
export const currentPage = active => active ? ' aria-current="page"' : '';

export function route(locale, path, lang = locale.lang) {
  if (!locale.pages) return path;
  const prefix = `${locale.basePath}${lang === 'en' ? '/en' : ''}`;
  return path === '/' ? `${prefix}/` : `${prefix}${path}/`;
}

export function asset(locale, filename) {
  return `${locale.basePath ?? ''}/${filename}`;
}

export function href(locale, path, params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  if (!locale.pages && locale.lang === 'en') query.set('lang', 'en');
  return `${route(locale, path)}${query.size ? `?${esc(query)}` : ''}`;
}

export function fields(params) {
  return Object.entries(params).filter(([, value]) => value).map(([key, value]) => `<input type="hidden" name="${key}" value="${esc(value)}">`).join('');
}

export function archiveParams({ date, section, source, region, q }) {
  return { fecha: date, seccion: section, fuente: source, region, q };
}
