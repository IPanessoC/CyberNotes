import { regions } from './i18n.js';
import { sources, sourcesById } from './sources.js';
import { archiveParams, currentPage, esc, fields, href, route, selected } from './view-utils.js';
import { story } from './views.js';

function activeFilters(locale, params) {
  const { t, day } = locale;
  const labels = {
    q: params.q,
    fecha: params.fecha && day(params.fecha),
    seccion: t.sections[params.seccion],
    region: t.countries[params.region],
    fuente: sourcesById[params.fuente]?.name,
  };
  const links = Object.entries(labels).flatMap(([key, label]) => label ? [
    `<a href="${href(locale, '/archivo', { ...params, [key]: '' })}" aria-label="${t.removeFilter} · ${esc(label)}"><span>${esc(label)}</span><span class="chip-remove" aria-hidden="true">×</span></a>`,
  ] : []);
  return links.length ? `<nav class="active-filters" aria-label="${t.activeFilters}">${links.join('')}<a class="clear-filters" href="${href(locale, '/archivo')}">${t.reset}</a></nav>` : '';
}

function archiveControls(locale, filters, params) {
  const { lang, t } = locale;
  const { q, date, section, region, source } = filters;
  const active = [date, region, source].filter(Boolean).length;
  const topics = [['', t.allTopics], ...Object.entries(t.sections)];
  return `<div class="archive-controls"><nav class="archive-topics" aria-label="${t.topics}">${topics.map(([id, label]) =>
    `<a href="${href(locale, '/archivo', { ...params, seccion: id })}"${currentPage(section === id)}>${label}</a>`).join('')}</nav>
    <form class="archive-filters" action="${route(locale, '/archivo')}" aria-label="${t.filter}">${fields({ lang: locale.pages ? '' : lang, seccion: section })}
      <div class="archive-search search-field"><label class="visually-hidden" for="archive-q">${t.searchArchive}</label>
        <span class="search-icon" aria-hidden="true"></span><input id="archive-q" name="q" type="search" maxlength="120" value="${esc(q)}" placeholder="${t.query}"><button type="submit">${t.search}</button></div>
      <details class="advanced-filters"><summary>${t.advanced}${active ? ` <span class="filter-number">${active}</span>` : ''}</summary>
        <div class="filter-grid"><label>${t.geography}<select name="region"><option value="">${t.everyRegion}</option>${regions.map(id => `<option value="${id}"${selected(id, region)}>${t.countries[id]}</option>`).join('')}</select></label>
        <label>${t.date}<input type="date" name="fecha" value="${date}"></label>
        <label class="filter-source">${t.source}<select name="fuente"><option value="">${t.all}</option>${sources.map(item => `<option value="${item.id}"${selected(item.id, source)}>${esc(item.name)}</option>`).join('')}</select></label></div>
        <button class="apply-filters" type="submit">${t.apply}</button>
      </details>
    </form>${activeFilters(locale, params)}</div>`;
}

export function archive({ locale, filters, articles, editions, pageNumber, total, limit }) {
  const { t, day, number } = locale;
  const params = archiveParams(filters);
  const { date, region, q } = filters;
  const heading = t.countries[region] ?? t.archive;
  const lastPage = Math.ceil(total / limit);
  return `<div class="edition-head"><div>${region ? `<p class="kicker">${t.archive}</p>` : ''}<h1>${heading}</h1></div></div>
    <div class="archive-grid">${archiveControls(locale, filters, params)}
      <aside class="dates"><details><summary>${t.recentEditions}</summary><div class="edition-links">
        ${editions.map(item => `<a href="${href(locale, '/archivo', { ...params, fecha: item.edition })}"${currentPage(date === item.edition)}><time data-underline-target datetime="${item.edition}">${day(item.edition)}</time><span>${number(item.total)}</span></a>`).join('') || `<p>${t.noDates}</p>`}
      </div></details></aside>
      <section class="archive-list" aria-labelledby="archive-results"><div class="results-heading"><h2 id="archive-results" class="archive-heading">${date ? day(date) : q ? t.results : t.recent}</h2><span>${t.resultCount(total === 1 ? 1 : number(total))}</span></div>
        ${articles.length ? `<div class="results">${articles.map(article => story(article, locale)).join('')}</div>` : `<p class="empty-state">${t.noResults}</p>`}
        ${pageNumber > 1 || pageNumber < lastPage ? `<nav class="pagination" aria-label="${t.pages}">
          ${pageNumber > 1 ? `<a href="${href(locale, '/archivo', { ...params, pagina: pageNumber - 1 })}">${t.previous}</a>` : ''}<span>${t.page} ${number(pageNumber)} / ${number(Math.max(lastPage, 1))}</span>
          ${pageNumber < lastPage ? `<a href="${href(locale, '/archivo', { ...params, pagina: pageNumber + 1 })}">${t.next}</a>` : ''}</nav>` : ''}
      </section></div>`;
}
