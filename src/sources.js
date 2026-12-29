import { cveIds, daysBefore, editionDay, officialUrl, plain } from './editorial.js';
import { publication } from './article.js';
import { extractAdvisoryBrief, incidentFilingBrief, kevAction } from './brief.js';
import { regionalSources } from './regional.js';

const cisaHosts = ['www.cisa.gov', 'cisa.gov'];
const colcertHosts = ['colcert.gov.co', 'www.colcert.gov.co'];
const breachType = {
  'Hacking/IT Incident': 'Incidente informático',
  'Unauthorized Access/Disclosure': 'Acceso o divulgación sin autorización',
  Theft: 'Robo', Loss: 'Pérdida', 'Improper Disposal': 'Eliminación inadecuada', Other: 'Otro tipo de brecha',
};
const hhsUrl = 'https://ocrportal.hhs.gov/ocr/breach/breach_report_hip.jsf';
const formatCount = new Intl.NumberFormat('es-CO');
const severity = { critical: 'Crítica', high: 'Alta', medium: 'Media', low: 'Baja' };
const priority = { critical: 80, high: 65, medium: 40, low: 25 };

export const sources = [
  { id: 'colcert', name: 'ColCERT', country: 'co', url: 'https://colcert.gov.co/800/w3-propertyvalue-412601.html', description: { es: 'Boletines y alertas de Colombia y la región.', en: 'Cybersecurity bulletins and alerts for Colombia and the region.' }, load: colcert },
  ...regionalSources,
  { id: 'cisa-kev', name: 'CISA · KEV', country: 'us', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', description: { es: 'Vulnerabilidades con explotación confirmada.', en: 'Vulnerabilities with confirmed exploitation.' }, load: kev },
  { id: 'cisa-alerts', name: 'CISA', country: 'us', titleLang: 'en', summaryLang: 'en', url: 'https://www.cisa.gov/news-events/cybersecurity-advisories', description: { es: 'Alertas y comunicados defensivos.', en: 'Defensive alerts and advisories.' }, load: alerts },
  { id: 'sec', name: 'SEC · EDGAR', country: 'us', url: 'https://www.sec.gov/edgar/search/#/category=custom&forms=8-K&items=1.05', description: { es: 'Declaraciones de incidentes materiales de empresas registradas en Estados Unidos.', en: 'Material incident disclosures by U.S.-registered companies.' }, load: sec },
  { id: 'hhs', name: 'HHS · Office for Civil Rights', country: 'us', url: hhsUrl, description: { es: 'Notificaciones de brechas de datos sanitarios en Estados Unidos.', en: 'U.S. health data breach notifications.' }, load: hhs },
  { id: 'github', name: 'GitHub Advisory Database', country: 'global', titleLang: 'en', url: 'https://github.com/advisories', description: { es: 'Avisos revisados de dependencias de código abierto.', en: 'Reviewed open-source dependency advisories.' }, load: github },
];

export const sourcesById = Object.fromEntries(sources.map(source => [source.id, source]));

async function kev({ get, floor }) {
  const response = await get('https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json');
  const catalog = await response.json();
  if (!Array.isArray(catalog.vulnerabilities) || !catalog.vulnerabilities.length) throw new Error('Catálogo KEV inválido');
  return catalog.vulnerabilities.filter(item => item.dateAdded >= floor && /^CVE-\d{4}-\d{4,}$/.test(item.cveID)).map(item => {
    const product = [plain(item.vendorProject), plain(item.product)].filter(Boolean).join(' ');
    const vulnerability = plain(item.vulnerabilityName);
    return publication('actualidad', `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=${item.cveID}`, item.dateAdded,
      `${product}: ${item.cveID} entra al catálogo KEV`,
      `CISA registra explotación confirmada de esta falla en ${product}. Consulta las mitigaciones y el enlace al fabricante en la entrada oficial.`,
      { key: item.cveID, priority: 100, label: 'Explotación confirmada', brief: {
        happened: `CISA registró explotación confirmada de ${item.cveID}.${vulnerability ? ` Falla identificada: ${vulnerability}.` : ''}`,
        affected: product, ...kevAction(item.requiredAction),
      } });
  });
}

export function rssItems(xml) {
  if (!/<rss\b/i.test(xml)) throw new Error('El canal no devolvió RSS');
  const field = (item, name) => plain(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'))?.[1]);
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, item]) => ({
    title: field(item, 'title'), url: field(item, 'link'), published: field(item, 'pubDate'), description: field(item, 'description'),
  }));
}

async function alerts({ get }) {
  const endpoint = 'https://www.cisa.gov/cybersecurity-advisories/alerts.xml';
  const items = rssItems(await (await get(endpoint)).text());
  return items.filter(item => !/known exploited vulnerabilit/i.test(item.title)).map(item => {
    const description = item.description.match(/^.{35,260}?[.!?](?=\s|$)/)?.[0];
    const incident = /data breach|incident response|cyber incident|ransomware/i.test(item.title);
    return publication(incident ? 'incidentes' : 'actualidad', officialUrl(item.url, endpoint, cisaHosts), item.published, item.title,
      description || 'Comunicado de CISA. Consulta el aviso original para conocer el alcance y las medidas de mitigación.',
      { priority: 55, label: 'Aviso oficial', brief: extractAdvisoryBrief(item.title, item.description, 'en') });
  });
}

export function colcertItems(html, endpoint) {
  const cards = [...html.matchAll(/<a\s+href="(w3-article-\d+\.html)"[^>]*>((?:(?!<\/a>)[\s\S])+)<\/a>\s*<\/div>\s*<h6\b[^>]*\biso8601-(\d{4})(\d{2})(\d{2})T/gi)];
  if (!cards.length) throw new Error('El listado de ColCERT cambió de formato');
  return cards.map(([, href, label, year, month, day]) => {
    const title = plain(label).replace(/^ColCERT\s+(?:AL|IN|AD)\s*[-–]?\s*\d+\s*-\s*\d+\s*/i, '');
    const incident = /\b(?:brecha|exposici[oó]n de datos|filtraci[oó]n|incidente)\b|mesa de crisis/i.test(title);
    return publication(incident ? 'incidentes' : 'actualidad', officialUrl(href, endpoint, colcertHosts), `${year}-${month}-${day}`, title,
      incident ? 'Boletín de ColCERT sobre un incidente o una exposición de datos. Consulta la publicación original para conocer qué se ha confirmado.'
        : 'Boletín del equipo colombiano de respuesta a emergencias cibernéticas. Consulta el documento original para ver el alcance y las recomendaciones.',
      { priority: 60, label: 'Colombia', brief: extractAdvisoryBrief(title, title) });
  });
}

async function colcert({ get, floor, source }) {
  return colcertItems(await (await get(source.url)).text(), source.url).filter(item => item && item.edition >= floor);
}

export function hhsItems(html) {
  const records = [...html.matchAll(/<tr\b[^>]*\bdata-rk="(\d+)"[^>]*>([\s\S]*?)<\/tr>/gi)];
  if (!records.length) throw new Error('El registro de HHS cambió de formato');
  return records.flatMap(([, id, row]) => {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(([, cell]) => plain(cell));
    const [, entity, state, , individuals, submitted, type] = cells;
    const date = submitted?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!entity || !date) return [];
    const [, month, day, year] = date;
    const count = Number(individuals.replace(/,/g, ''));
    const detail = count > 0 ? ` Personas afectadas según el registro: ${formatCount.format(count)}.` : '';
    const label = (Object.hasOwn(breachType, type) ? breachType[type] : type) || 'Brecha notificada';
    const refer = `${hhsUrl}#:~:text=${encodeURIComponent(entity).replace(/-/g, '%2D')}`;
    return [publication('incidentes', refer, `${year}-${month}-${day}`, `${entity} registra una brecha de datos sanitarios`,
      `Notificación al Departamento de Salud de Estados Unidos${state ? ` para ${state}` : ''}. ${label}.${detail}`,
      { key: id, priority: 62, label: 'Brecha notificada', brief: {
        happened: `${entity} notificó una brecha de datos sanitarios a HHS (${label}).`,
        affected: `${entity}${state ? ` · ${state}` : ''}.${detail}`,
      } })];
  });
}

async function hhs({ get, floor }) {
  const html = await (await get(hhsUrl)).text();
  return hhsItems(html).filter(item => item && item.edition >= floor);
}

async function secIndex(get, request) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await get(request, { accept: 'application/json' });
      const result = await response.json();
      if (result.timed_out || result._shards?.failed || !Array.isArray(result.hits?.hits)) {
        throw new Error('Respuesta de EDGAR incompleta');
      }
      return result.hits.hits;
    } catch (error) {
      if (attempt >= 2 || (error.status && error.status < 500 && error.status !== 408)) throw error;
      await new Promise(resolve => setTimeout(resolve, 600 * 2 ** attempt));
    }
  }
}

async function sec({ get, floor, now }) {
  const end = new Date(now).toISOString().slice(0, 10);
  const pages = [];
  const errors = [];
  for (const form of ['8-K', '8-K/A']) {
    const request = new URL('https://efts.sec.gov/LATEST/search-index');
    request.search = new URLSearchParams({ forms: form, items: '1.05', dateRange: 'custom', startdt: floor, enddt: end });
    try {
      pages.push(await secIndex(get, request));
    } catch (error) {
      errors.push(form + ': ' + error.message);
      if ([403, 429].includes(error.status)) break;
    }
  }
  if (!pages.length) throw new Error('EDGAR · ' + errors.join(' · '));
  const filings = pages.flat().flatMap(({ _id, _source: item }) => {
    const file = _id?.split(':')[1];
    const cik = item?.ciks?.[0];
    const name = plain(item?.display_names?.[0]).replace(/\s+\(.*$/, '');
    if (!item?.items?.includes('1.05') || !/^8-K(?:\/A)?$/.test(item.file_type) || !/^\d+$/.test(cik)
      || !/^\d{10}-\d{2}-\d{6}$/.test(item.adsh) || !/^[\w.-]+\.html?$/i.test(file) || !name) return [];
    const refer = `https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${item.adsh.replace(/-/g, '')}/${file}`;
    return [{ refer, item, name }];
  });
  const entries = await Promise.all(filings.map(async ({ refer, item, name }, index) => {
    let brief = { affected: name };
    if (index < 4) {
      try { brief = incidentFilingBrief(await (await get(refer)).text(), name); } catch { /* The filing index still identifies the reporting entity. */ }
    }
    return publication('incidentes', refer, item.file_date, `${name} informa un incidente de ciberseguridad`,
      'La empresa presentó un aviso de incidente material ante la SEC. El formulario oficial recoge el alcance y el impacto declarados por la empresa.',
      { key: item.adsh, priority: 70, label: 'Incidente material', brief });
  }));
  return errors.length ? { entries, warning: 'EDGAR parcial · ' + errors.join(' · ') } : entries;
}

export function githubItem(item) {
  if (item.withdrawn_at || !/^GHSA-[\w-]+$/.test(item.ghsa_id)) return null;
  const packages = [...new Map((item.vulnerabilities ?? []).filter(entry => entry.package?.name)
    .map(entry => [`${entry.package.ecosystem}/${entry.package.name}/${entry.vulnerable_version_range}`, entry])).values()];
  const affected = packages.slice(0, 3).map(entry => plain(entry.package.name));
  const releases = packages.filter(entry => entry.first_patched_version);
  const patch = releases.length === 1 && packages.length === 1
    ? ` Versión corregida indicada: ${plain(releases[0].first_patched_version)}.`
    : releases.length ? ' El aviso incluye versiones corregidas.' : '';
  const ecosystem = packages[0]?.package.ecosystem;
  const title = plain(item.summary);
  const range = packages.slice(0, 3).map(entry => `${plain(entry.package.name)}${entry.vulnerable_version_range ? ` (${entry.vulnerable_version_range})` : ''}`);
  const fixed = releases.slice(0, 3).map(entry => `${plain(entry.package.name)} ${plain(entry.first_patched_version)}`);
  return publication('software', officialUrl(item.html_url, 'https://github.com', ['github.com']), item.published_at, title,
    `${affected.length ? `Paquetes afectados: ${affected.join(', ')}${packages.length > affected.length ? ' y otros' : ''}.` : 'Aviso revisado por GitHub.'}${patch} Consulta el aviso para verificar las versiones afectadas.`,
    { key: item.ghsa_id, priority: priority[item.severity] ?? 22, label: [severity[item.severity], ecosystem].filter(Boolean).join(' · '), identifiers: [item.ghsa_id, ...cveIds(`${item.cve_id ?? ''} ${title}`)],
      brief: { happened: title, language: 'en', affected: range.join('; '), affectedLanguage: 'es',
        action: fixed.length ? `Actualizar a las versiones corregidas indicadas: ${fixed.join('; ')}.` : undefined, actionLanguage: 'es' } });
}

async function github(context) {
  try {
    return await githubApi(context);
  } catch (error) {
    if (![403, 429].includes(error.status)) throw error;
    return githubPublicList(context);
  }
}

async function githubApi({ get, start, now }) {
  const end = new Date(now).toISOString().slice(0, 10);
  const since = (start ?? daysBefore(now, 14)).slice(0, 10);
  const next = new URL('https://api.github.com/advisories');
  next.search = new URLSearchParams({ type: 'reviewed', sort: 'updated', direction: 'desc', per_page: '100', modified: `${since}..${end}` });
  const entries = [];
  const withdrawn = [];
  let url = next.href;
  for (let page = 0; url && page < 15; page += 1) {
    const response = await get(url, { accept: 'application/vnd.github+json' });
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('Respuesta de GitHub inválida');
    entries.push(...batch.map(githubItem));
    withdrawn.push(...batch.filter(item => item.withdrawn_at && /^GHSA-[\w-]+$/.test(item.ghsa_id)).map(item => item.ghsa_id));
    const href = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
    url = officialUrl(href, next, ['api.github.com']);
  }
  if (url) throw new Error('GitHub superó el límite de páginas de esta ejecución');
  return { entries, withdrawn };
}

export function githubListing(html) {
  const rows = html.split(/<div class="Box-row Box-row--focus-gray p-0 js-navigation-item"[^>]*>/i).slice(1);
  if (!rows.length) throw new Error('El listado público de GitHub cambió de formato');
  return rows.flatMap(row => {
    const heading = row.match(/<a\s+href="\/advisories\/(GHSA-[\w-]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const info = row.match(/<div class="mt-1 text-small color-fg-muted">([\s\S]*?)<relative-time datetime="([^"]+)"/i);
    if (!heading || !info) return [];
    const [, id, title] = heading;
    const [, metadata, published] = info;
    const rating = row.match(/title="Severity: (critical|high|moderate|low)"/i)?.[1];
    const level = rating === 'moderate' ? 'medium' : rating;
    const affected = plain(metadata).match(/\bwas published\s+for\s+(.+)$/i)?.[1];
    const article = publication('software', `https://github.com/advisories/${id}`, published, plain(title),
      `${affected ? `Paquete indicado: ${affected}.` : 'Aviso revisado por GitHub.'} Consulta la ficha oficial para verificar las versiones afectadas y corregidas.`,
      { key: id, priority: priority[level] ?? 22, label: severity[level], identifiers: [id, ...cveIds(metadata)],
        brief: { happened: plain(title), affected, language: 'en' } });
    return article ? [{ ...article, provisional: true }] : [];
  });
}

async function githubPublicList({ get, start, now }) {
  const floor = editionDay(start ?? daysBefore(now, 14));
  const base = 'https://github.com/advisories?sort=published';
  let url = base;
  const entries = [];
  for (let page = 0; url && page < 5; page += 1) {
    const html = await (await get(url)).text();
    const batch = githubListing(html);
    entries.push(...batch.filter(item => item.edition >= floor));
    if (batch.some(item => item.edition < floor)) break;
    const href = html.match(/rel="next"\s+href="([^"]+)"/i)?.[1];
    url = officialUrl(href && plain(href), base, ['github.com']);
    if (url && new URL(url).pathname !== '/advisories') break;
  }
  return { entries, warning: 'API de GitHub limitada. Se consultaron las publicaciones recientes del listado oficial.' };
}
