import { editionDay } from './editorial.js';
import { archive } from './archive-view.js';
import { archiveFilters, archiveLimit, archivePage } from './filters.js';
import { language, preference, regionalCountries } from './i18n.js';
import { refresh } from './ingest.js';
import { mcp } from './mcp.js';
import { sources } from './sources.js';
import { archiveKeys, countArticles, getArticles, getDailyCounts, getEditions, getHealth, getSectionLeads } from './store.js';
import { directory, front, page, regionPage } from './views.js';

async function countryLeads(db, asOf) {
  return Promise.all(regionalCountries.map(async id => {
    const sourceIds = sources.filter(entry => entry.country === id).map(entry => entry.id);
    const [lead] = await getArticles(db, { asOf, sourceIds }, 1);
    return { id, lead };
  }));
}

async function currentHealth(db) {
  const history = await getHealth(db);
  return Object.fromEntries(sources.filter(source => history[source.id]).map(source => [source.id, history[source.id]]));
}

const headers = {
  'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store',
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self' https://chatgpt.com",
};

export function createApp({ stylesheet, globe, animations, theme, favicon }) {
  return async (request, env, { now = new Date(), hosted = false, pages = false, basePath = '' } = {}) => {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/mcp' && hosted) return mcp(request, env.DB);
    // Sites dispatch authorizes these routes for the owner-private deployment.
    if (path === '/api/edicion' && hosted) {
      const options = { headers: { 'cache-control': 'no-store' } };
      if (request.method === 'GET') return Response.json(await currentHealth(env.DB), options);
      if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
      if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
      const from = request.headers.get('origin');
      if (from && from !== url.origin) return new Response(null, { status: 403 });
      const data = await request.json().catch(() => ({}));
      const asOf = editionDay(now);
      const previous = data?.verifyArchive === true ? await archiveKeys(env.DB, asOf) : null;
      const results = await refresh(env.DB, { now, backfill: data?.backfill === true });
      const failures = results.filter(item => item.error).length;
      const partial = failures || results.some(item => item.warning);
      const status = failures === results.length ? 503 : partial ? 207 : 200;
      if (!previous) return Response.json(results, { ...options, status });
      const current = await archiveKeys(env.DB, asOf);
      const retained = [...previous].filter(key => current.has(key)).length;
      const missing = previous.size - retained;
      const archive = { before: previous.size, after: current.size, retained, missing };
      return Response.json({ results, archive }, { ...options, status: missing ? 500 : status });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    if (path === '/diario.css') return new Response(stylesheet, { headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    if (path === '/animations.js' && animations) return new Response(animations, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    if (path === '/theme.js' && theme) return new Response(theme, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    if (path === '/globe.js' && globe) return new Response(globe, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    if (path === '/favicon.png' && favicon) return new Response(request.method === 'HEAD' ? null : favicon, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } });
    const { DB: db } = env;
    const today = editionDay(now);
    const query = url.searchParams;
    const lang = preference(request, query);
    const locale = { ...language(lang), pages, basePath };
    const responseHeaders = { ...headers, 'content-language': lang };
    if (['es', 'en'].includes(query.get('lang'))) {
      responseHeaders['set-cookie'] = `diario_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly${url.protocol === 'https:' ? '; Secure' : ''}`;
    }
    if (!['/', '/archivo', '/fuentes', '/region'].includes(path)) return new Response(locale.t.notFound, { status: 404, headers: responseHeaders });
    const filters = archiveFilters(query, locale, today);
    const pageNumber = archivePage(query);
    try {
      const health = await currentHealth(db);
      const isCurrent = state => Boolean(state?.ok_at && !state.error && now - new Date(state.ok_at) <= 30 * 3600_000);
      const good = Object.values(health).filter(isCurrent).length;
      const lastChecked = Object.values(health).map(state => state.checked_at).sort().at(-1);
      let body;
      let title;
      if (path === '/fuentes') {
        title = locale.t.sources;
        body = directory({ health, isCurrent, locale });
      } else if (path === '/region') {
        title = locale.t.regional;
        body = regionPage({ locale, countries: await countryLeads(db, today) });
      } else if (path === '/archivo') {
        title = locale.t.countries[filters.region] ?? locale.t.archive;
        const limit = archiveLimit;
        const [articles, editions, total] = await Promise.all([
          getArticles(db, filters, limit, (pageNumber - 1) * limit), getEditions(db, filters), countArticles(db, filters),
        ]);
        body = archive({ locale, filters, articles, editions, pageNumber, total, limit });
      } else {
        title = locale.t.edition;
        const [todayCounts, [lead], countries] = await Promise.all([
          getDailyCounts(db, today), getArticles(db, { asOf: today }, 1), countryLeads(db, today),
        ]);
        const [colombia, ...neighbors] = countries;
        const regionalLeads = [colombia.lead, ...neighbors.map(item => item.lead).filter(Boolean).sort((a, b) => b.edition.localeCompare(a.edition))].filter(Boolean).slice(0, 3);
        const sectionLeads = await getSectionLeads(db, today, lead?.id);
        body = front({ locale, today, lead, sectionLeads, regionalLeads, todayCounts, lastChecked, hasGlobe: Boolean(globe) });
      }
      return new Response(request.method === 'HEAD' ? null : page({ title, locale, today, path, filters, good, total: sources.length, body, pageNumber, hasAnimations: Boolean(animations), hasTheme: Boolean(theme), hasFavicon: Boolean(favicon) }), { headers: responseHeaders });
    } catch (error) {
      console.error('Error leyendo el archivo', error);
      return new Response(locale.t.unavailable, { status: 503, headers: responseHeaders });
    }
  };
}
