import { archive } from './archive-view.js';
import { archiveFilters, archiveLimit, archivePage } from './filters.js';
import { language } from './i18n.js';
import { archiveParams, fields } from './view-utils.js';
import { brand } from './brand.js';

export function filterPublicArchive(records, filters, pageNumber, limit = archiveLimit) {
  const terms = filters.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  const matching = records.filter(article => {
    if (article.edition > filters.asOf || (filters.section && article.section !== filters.section)
      || (filters.source && article.source !== filters.source)
      || (filters.sourceIds && !filters.sourceIds.includes(article.source))) return false;
    const text = `${article.title} ${article.summary} ${article.identifiers} ${article.brief ?? ''}`.toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const days = new Map();
  for (const article of matching) days.set(article.edition, (days.get(article.edition) ?? 0) + 1);
  const editions = [...days].sort(([a], [b]) => b.localeCompare(a)).slice(0, 20).map(([edition, total]) => ({ edition, total }));
  const rows = filters.date ? matching.filter(article => article.edition === filters.date) : matching;
  const offset = (pageNumber - 1) * limit;
  return { articles: rows.slice(offset, offset + limit), editions, total: rows.length, limit };
}

async function applyArchiveQuery(root) {
  const query = new URLSearchParams(location.search);
  if (!['q', 'fecha', 'region', 'fuente', 'seccion', 'pagina'].some(key => query.get(key))) return;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
  const rootURL = new URL('.', import.meta.url);
  const locale = { ...language(lang), pages: true, basePath: rootURL.pathname.replace(/\/$/, '') };
  const filters = archiveFilters(query, locale, root.dataset.archive);
  const pageNumber = archivePage(query);
  root.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(new URL('archivo-data.json', rootURL), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const articles = await response.json();
    const result = filterPublicArchive(articles, filters, pageNumber);
    root.innerHTML = archive({ locale, filters, pageNumber, ...result });
    const switchForm = document.querySelector('.language-form');
    if (switchForm) {
      switchForm.querySelectorAll('input[type="hidden"]').forEach(input => input.remove());
      switchForm.insertAdjacentHTML('afterbegin', fields({ ...archiveParams(filters), pagina: pageNumber > 1 ? pageNumber : '' }));
    }
    document.title = `${locale.t.countries[filters.region] ?? locale.t.archive} · ${brand}`;
    document.dispatchEvent(new Event('diario:archive-rendered'));
  } catch (error) {
    console.error(error);
    const message = document.createElement('p');
    message.className = 'empty-state';
    message.setAttribute('role', 'status');
    message.textContent = locale.t.archiveUnavailable;
    root.prepend(message);
  } finally {
    root.removeAttribute('aria-busy');
  }
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-archive]');
  if (root) void applyArchiveQuery(root);
}
