import { regionalCountries } from './i18n.js';
import { sources, sourcesById } from './sources.js';
import { archiveParams, asset, currentPage, esc, fields, href, route } from './view-utils.js';
import { articleBrief } from './brief.js';
import { brand } from './brand.js';

const wordmark = brand.replace('Notes', '<span>Notes</span>');

function masthead({ locale, today, path, filters, good, total, pageNumber }) {
  const { lang, t, day } = locale;
  const home = href(locale, '/');
  const archive = href(locale, '/archivo');
  const sourcePage = href(locale, '/fuentes');
  const regional = ['latam', ...regionalCountries].includes(filters.region);
  const nav = [
    [home, t.home, path === '/'],
    [href(locale, '/region'), t.countries.latam, path === '/region' || path === '/archivo' && regional],
    [archive, t.archive, path === '/archivo' && !regional],
    [sourcePage, t.sources, path === '/fuentes'],
  ];
  const alternate = lang === 'es' ? 'en' : 'es';
  const switchFields = path === '/archivo' ? { ...archiveParams(filters), pagina: pageNumber > 1 ? pageNumber : '' } : {};
  return `<a class="skip-link" href="#contenido">${t.skip}</a>
    <header class="site-header"><div class="header-ambient" aria-hidden="true"></div><div class="wrap">
      <div class="topline"><time datetime="${today}">${day(today)}</time>
        <div class="header-actions"><a class="source-indicator" href="${sourcePage}"><span class="status-lamp${good === total ? ' active' : ''}"></span>${t.live(good, total)}</a>
          <form class="language-form" action="${route(locale, path, alternate)}" method="get">${fields(switchFields)}<button class="language-switch" type="submit"${locale.pages ? '' : ` name="lang" value="${alternate}"`} aria-label="${t.language}">${alternate.toUpperCase()}</button></form>
          <button class="theme-switch" type="button" aria-label="${t.darkMode}" aria-pressed="false" title="${t.darkMode}" hidden><span class="theme-icon" aria-hidden="true"></span></button></div>
      </div>
      <div class="masthead"><a class="wordmark" href="${home}">${wordmark}</a><p>${t.subtitle}</p></div>
      <div class="nav-row${path === '/archivo' ? ' nav-only' : ''}"><nav aria-label="${t.navigation}" class="navigation">
        ${nav.map(([url, name, active]) => `<a href="${url}"${currentPage(active)}>${name}</a>`).join('')}
      </nav>${path === '/archivo' ? '' : `<form class="top-search search-field" action="${route(locale, '/archivo')}" role="search">${fields({ lang: locale.pages ? '' : lang, region: path === '/region' ? 'latam' : '' })}<label class="visually-hidden" for="top-q">${t.searchArchive}</label>
        <span class="search-icon" aria-hidden="true"></span><input id="top-q" name="q" type="search" maxlength="120" placeholder="${t.searchNews}" value="${esc(filters.q)}"><button type="submit">${t.search}</button></form>`}</div>
    </div></header>`;
}

export function page({ title, locale, body, ...context }) {
  const { lang, t } = locale;
  const staticArchive = locale.pages && context.path === '/archivo';
  const client = staticArchive ? `<script type="module" src="${asset(locale, 'archive-client.js')}?v=archive-cache"></script>` : '';
  const theme = context.hasTheme ? `<script src="${asset(locale, 'theme.js')}?v=appearance"></script>` : '';
  const animations = context.hasAnimations ? `<script type="module" src="${asset(locale, 'animations.js')}?v=orbit-1"></script>` : '';
  const icon = context.hasFavicon ? `<link rel="icon" type="image/png" sizes="64x64" href="${asset(locale, 'favicon.png')}?v=cn-1">` : '';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${t.description}"><title>${esc(title)} · ${brand}</title>${icon}${theme}<link rel="stylesheet" href="${asset(locale, 'diario.css')}?v=orbit-1">${animations}${client}</head><body data-view="${context.path.slice(1) || 'portada'}">
    <div class="page-backdrop" aria-hidden="true"><div class="page-backdrop-light"></div><div class="page-backdrop-lines"></div></div>
    ${masthead({ locale, ...context })}
    <main class="wrap" id="contenido"${staticArchive ? ` data-archive="${context.today}"` : ''}>${body}</main>
    <footer class="wrap footer"><a class="footer-brand" href="${href(locale, '/')}">${wordmark}</a><a href="${href(locale, '/fuentes')}">${t.methodology}</a></footer>
    </body></html>`;
}

function meta(article, locale) {
  const source = sourcesById[article.source];
  const name = source ? `<a class="source-name" href="${esc(source.url)}">${esc(source.name)}</a>` : `<span>${esc(article.source)}</span>`;
  return `<div class="metadata">${article.label ? `<span class="article-label${article.priority >= 80 ? ' urgent' : ''}">${esc(locale.label(article.label))}</span>` : ''}
    ${name}${source ? `<span>${locale.t.countries[source.country]}</span>` : ''}<time datetime="${article.edition}">${locale.day(article.edition)}</time></div>`;
}

function articleTitle(article) {
  const titleLanguage = sourcesById[article.source]?.titleLang ?? 'es';
  return `<h3 lang="${titleLanguage}"><a href="${esc(article.url)}">${esc(article.title)}</a></h3>`;
}

function articleSummary(article, locale) {
  const { t, lang } = locale;
  const source = sourcesById[article.source];
  const brief = articleBrief(article, source);
  const fields = [
    [t.whatHappened, brief.happened ?? article.title, brief.language ?? source?.summaryLang ?? 'es'],
    [t.whoAffected, brief.affected ?? t.unknownImpact, brief.affected ? brief.affectedLanguage ?? 'es' : lang],
    [t.officialAction, brief.action ?? t.unknownAction, brief.action ? brief.actionLanguage ?? 'es' : lang],
  ];
  return `<dl class="article-brief">${fields.map(([caption, value, contentLanguage]) => `<div><dt>${caption}</dt><dd lang="${contentLanguage}">${esc(value)}</dd></div>`).join('')}</dl>`;
}

function official(article, caption) {
  return `<a class="text-link" href="${esc(article.url)}">${caption}</a>`;
}

function compact(article, locale) {
  return `<article class="compact-story">${meta(article, locale)}${articleTitle(article)}</article>`;
}

export function story(article, locale) {
  return `<article class="story">${meta(article, locale)}${articleTitle(article)}${articleSummary(article, locale)}${official(article, locale.t.official)}</article>`;
}

export function front({ locale, today, lead, sectionLeads, regionalLeads, todayCounts, lastChecked, hasGlobe }) {
  const { t, time, number } = locale;
  const counts = Object.fromEntries(todayCounts.map(item => [item.section, item.total]));
  const right = sectionLeads.filter(article => article.rank === 1 && article.section !== lead?.section);
  const desks = Object.entries(t.sections).map(([key, name]) => {
    const articles = sectionLeads.filter(article => article.section === key);
    return `<section class="desk"><h2 class="section-heading"><a href="${href(locale, '/archivo', { seccion: key })}"><span data-underline-target>${name}</span></a></h2>
      ${articles.length ? articles.slice(0, 3).map(article => story(article, locale)).join('') : `<p class="empty-section">${t.noSection}</p>`}</section>`;
  });
  return `<section aria-labelledby="edicion"><div class="edition-head">
    <h1 id="edicion">${t.edition}</h1>
    <div class="edition-side"><span>${lastChecked ? `${t.checked} · ${time(lastChecked)}` : t.pending}</span><a class="pill-link" href="${href(locale, '/archivo')}">${t.browse}</a></div></div>
    <div class="digest" aria-label="${t.today}">${Object.entries(t.sections).map(([id, name]) => `<a href="${href(locale, '/archivo', { fecha: today, seccion: id })}"><strong>${number(counts[id] ?? 0)}</strong><span data-underline-target>${name}</span></a>`).join('')}</div>
  </section>
  ${lead ? `<div class="front-grid"><section aria-labelledby="lead-heading">
    <h2 class="kicker rule" id="lead-heading">${lead.edition === today ? t.onFront : t.latest}</h2><article class="lead-story">
    ${hasGlobe ? globePanel(locale) : ''}
    ${meta(lead, locale)}${articleTitle(lead)}${articleSummary(lead, locale)}${official(lead, t.readOfficial)}</article>
    </section><aside aria-labelledby="right-heading"><h2 class="kicker rule" id="right-heading">${t.other}</h2>
      ${right.map(article => compact(article, locale)).join('') || `<p class="empty-section">${t.noStories}</p>`}
    </aside></div>` : `<p class="empty-state">${t.noEdition}</p>`}
  <section class="regional" aria-labelledby="region-heading"><div class="section-heading"><h2 id="region-heading">${t.regional}</h2><a href="${href(locale, '/region')}">${t.moreCountries}</a></div>
    <div class="regional-stories">${regionalLeads.map(article => compact(article, locale)).join('') || `<p class="empty-section">${t.noStories}</p>`}</div>
  </section>
  <div class="desks">${desks.join('')}</div>`;
}

export function regionPage({ locale, countries }) {
  const { t, day } = locale;
  return `<div class="edition-head region-intro"><h1>${t.regional}</h1><a class="pill-link" href="${href(locale, '/archivo', { region: 'latam' })}">${t.regionalArchive}</a></div>
    <div class="country-grid">${countries.map(({ id, lead }) => {
      const organizations = sources.filter(source => source.country === id).map(source => esc(source.name));
      return `<article class="country-card"><h2>${t.countries[id]}</h2><p class="country-sources">${organizations.join(' · ')}</p>
        ${lead ? `<p class="country-recent"><time datetime="${lead.edition}">${day(lead.edition)}</time><a lang="${sourcesById[lead.source]?.titleLang ?? 'es'}" href="${esc(lead.url)}">${esc(lead.title)}</a></p>` : `<p class="empty-section">${t.noSection}</p>`}
        <a class="text-link" href="${href(locale, '/archivo', { region: id })}" aria-label="${t.countryArchive} · ${t.countries[id]}">${t.countryArchive}</a></article>`;
    }).join('')}</div>`;
}

export function directory({ health, isCurrent, locale }) {
  const { lang, t, time } = locale;
  const group = (title, subset) => `<section class="source-group"><h2>${title}</h2><div class="directory">${subset.map(source => {
    const state = health[source.id];
    const current = isCurrent(state);
    const status = /^(API de GitHub limitada|EDGAR parcial)/.test(state?.error) ? t.partial
      : state?.error ? t.broken : current ? t.current : state ? t.checkPending : t.unchecked;
    return `<article class="source-card"><div class="metadata"><span class="status-lamp${current ? ' active' : ''}"></span>${status}<span>${t.countries[source.country]}</span></div>
      <h3><a href="${source.url}">${esc(source.name)}</a></h3><p>${esc(source.description[lang])}</p>
      ${state?.ok_at ? `<p class="source-detail">${t.lastSuccess} · ${time(state.ok_at)}</p>` : ''}
      ${state?.error ? `<p class="source-detail" lang="es">${esc(state.error)}</p>` : ''}
      <a class="text-link" href="${href(locale, '/archivo', { fuente: source.id })}">${t.articles}</a></article>`;
  }).join('')}</div></section>`;
  return `<div class="edition-head"><div><p class="kicker">${t.editorial}</p><h1>${t.sources}</h1></div></div>
    ${group(t.regional, sources.filter(source => regionalCountries.includes(source.country)))}
    ${group(t.globalSources, sources.filter(source => !regionalCountries.includes(source.country)))}
    <section class="method"><h2>${t.process}</h2><p>${t.method}</p><p>${t.archiveMethod}</p><p>${t.original}</p></section>`;
}

function globePanel(locale) {
  const es = locale.lang === 'es';
  const hint = es ? 'Arrastra o usa las flechas para girar' : 'Drag or use arrow keys to rotate';
  return `<figure class="orbit" hidden>
    <canvas tabindex="0" aria-label="${es ? 'Tierra en 3D con satélites y centros de datos' : '3D Earth with satellites and data centers'}. ${hint}"></canvas>
    <figcaption>${es ? 'Red global' : 'Global network'}</figcaption>
    <span class="orbit-hint">${hint}</span>
    <div class="orbit-controls">
      <button type="button" data-spin></button>
      <button type="button" data-zoom="-1" aria-label="${es ? 'Alejar' : 'Zoom out'}">−</button>
      <button type="button" data-zoom="1" aria-label="${es ? 'Acercar' : 'Zoom in'}">+</button>
    </div>
    <script type="module" src="${asset(locale, 'globe.js')}?v=1"></script>
  </figure>`;
}
