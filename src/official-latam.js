import { publication } from './article.js';
import { extractAdvisoryBrief, normalizeBrief } from './brief.js';
import { clip, cveIds, officialUrl, plain, validDay } from './editorial.js';

const cmf = 'https://www.cmfchile.cl/portal/principal/623/w4-propertyvalue-48784.html';
const certar = 'https://www.argentina.gob.ar/ciberseguridad/certar/informes';
const certmx = 'https://www.gob.mx/gncertmx/archivo/articulos';

export const additionalRegionalSources = [
  { id: 'cmf-chile', name: 'CMF Chile', country: 'cl', url: cmf,
    description: { es: 'Alertas de fraude financiero digital de la Comisión para el Mercado Financiero.', en: 'Digital financial fraud alerts from Chile’s Financial Market Commission.' }, load: loadCMF },
  { id: 'cert-ar', name: 'CERT.ar', country: 'ar', url: certar, lookbackDays: 600,
    description: { es: 'Informes periódicos sobre incidentes del Sector Público Nacional argentino.', en: 'Periodic incident reports covering Argentina’s national public sector.' }, load: loadArgentina },
  { id: 'cert-mx', name: 'CERT-MX · Guardia Nacional', country: 'mx', url: certmx,
    description: { es: 'Avisos y recomendaciones de seguridad digital del archivo de publicaciones de CERT-MX.', en: 'Digital safety advisories and recommendations from the CERT-MX publication archive.' }, load: loadMexico },
];

function requireDated(items, title) {
  if (!items.length) throw new Error(`No se encontraron publicaciones fechadas en ${title}`);
  return items;
}

export function cmfItems(html) {
  const records = new Map();
  const alerts = html.split(/<div\b[^>]*\bid="alertas"[^>]*>/i)[1]?.split(/<div\b[^>]*\bid="advertencias"[^>]*>/i)[0] ?? '';
  for (const [, row] of alerts.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cell = label => row.match(new RegExp(`<td data-label="${label}"[^>]*>([\\s\\S]*?)<\\/td>`, 'i'))?.[1] ?? '';
    const date = cell('Fecha').match(/<time datetime="(\d{4}-\d{2}-\d{2})/i)?.[1];
    const url = officialUrl(cell('Comunicados').match(/href="([^"]+)"/i)?.[1], cmf, ['www.cmfchile.cl', 'cmfchile.cl']);
    const channel = plain(cell('URL Entidad'));
    const type = plain(cell('Tipo'));
    if (!validDay(date) || !url || !/https?:\/\/|\bwww\./i.test(channel) || !type) continue;
    if (!records.has(url)) records.set(url, { date, types: new Set(), entities: new Set() });
    const group = records.get(url);
    group.types.add(type);
    group.entities.add(plain(cell('Nombre entidad')));
  }
  return requireDated([...records].map(([url, { date, types, entities }]) => publication('actualidad', url, date,
    `Alerta de fraude digital de la CMF: ${clip([...types].join(', '), 120)}`,
    `El registro oficial vincula este comunicado con ${entities.size} ${entities.size === 1 ? 'entidad o aplicación' : 'entidades o aplicaciones'}. Consulta la alerta de la CMF para conocer los antecedentes y las medidas de protección.`,
    { priority: 55, label: 'Alerta de fraude digital', brief: {
      happened: `La CMF emitió un comunicado de fraude digital sobre ${[...types].join(', ')}.`,
      affected: `El listado relaciona ${entities.size} ${entities.size === 1 ? 'entidad o aplicación' : 'entidades o aplicaciones'} con este comunicado.`,
    } })), 'CMF Chile');
}

async function loadCMF({ get, floor }) {
  return cmfItems(await (await get(cmf)).text()).filter(item => item.edition >= floor);
}

export function certArReport(html, url) {
  const date = html.match(/<meta property="article:published_time" content="(\d{4}-\d{2}-\d{2})/i)?.[1];
  const report = html.match(/<a\b[^>]*href="([^"]+\.pdf)"[^>]*aria-label="Descargar archivo:\s*([^"\n]+)"[^>]*>/i);
  const title = plain(report?.[2]);
  if (!validDay(date) || !/\binforme\b.*\bincidentes\b/i.test(title)) return null;
  const pdf = officialUrl(report[1], certar, ['www.argentina.gob.ar', 'argentina.gob.ar']);
  if (!pdf) return null;
  return publication('incidentes', url, date, title,
    'CERT.ar publicó un informe agregado sobre incidentes de seguridad informática del Sector Público Nacional. La ficha oficial enlaza al informe y sus estadísticas.',
    { priority: 61, label: 'Informe de incidentes', brief: { happened: title, affected: 'Sector Público Nacional de Argentina.' } });
}

async function loadArgentina({ get, floor }) {
  const html = await (await get(certar)).text();
  const links = [...html.matchAll(/href="(\/ciberseguridad\/certar\/informes\/\d{4})"/gi)]
    .map(([, path]) => new URL(path, certar).href);
  const years = [...new Set(links)].sort().reverse().slice(0, 3);
  const reports = await Promise.all(years.map(async url => certArReport(await (await get(url)).text(), url)));
  return requireDated(reports.filter(Boolean), 'CERT.ar').filter(item => item.edition >= floor);
}

function mexicoMarkup(body) {
  // Gob.mx returns its public archive as HTML fragments embedded in a JavaScript response.
  return body.replace(/\\(["'/])/g, '$1').replace(/\\[nr]/g, ' ');
}

export function certMxItems(body) {
  const html = mexicoMarkup(body);
  const records = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)];
  const dated = records.flatMap(([, article]) => {
    const date = article.match(/<time (?:datetime|date)="(\d{4}-\d{2}-\d{2})/i)?.[1];
    const title = plain(article.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1]);
    const url = officialUrl(article.match(/href="(\/gncertmx\/(?:es\/)?articulos\/[^"]+)"/i)?.[1], certmx, ['www.gob.mx']);
    if (!validDay(date) || !url || !title) return [];
    const canonical = new URL(url);
    canonical.search = '';
    return [{ date, title, url: canonical.href }];
  });
  requireDated(dated, 'CERT-MX');
  const entries = dated.filter(({ title }) => /fraud|estafa|phishing|suplantaci[oó]n|malware|vulnerab|ransomware|\bCVE-|brecha de datos/i.test(title));
  return {
    oldest: dated.map(item => item.date).sort()[0],
    hasNext: /\brel="next"/i.test(html),
    items: entries.map(({ date, title, url }) => publication(/vulnerab|\bCVE-/i.test(title) ? 'software' : 'actualidad', url, date, title,
      'Publicación de CERT-MX sobre amenazas o fraude digital. La página de la Guardia Nacional incluye las indicaciones preventivas del organismo.',
      { priority: 55, label: 'Aviso oficial', identifiers: cveIds(title), brief: extractAdvisoryBrief(title, '') })),
  };
}

export function certMxBrief(title, html) {
  const article = html.match(/<div\b[^>]*class="article-body"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? '';
  const paragraphs = [...article.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(([, content]) => plain(content));
  const relevant = paragraphs.filter(text => text.length >= 65 && !/síguenos|has sido víctima|descarga la infograf[ií]a/i.test(text));
  const brief = extractAdvisoryBrief(title, relevant.join(' '));
  const list = [...article.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(([, content]) => plain(content))
    .filter(text => /^(?:evita|verifica|no (?:abras|compartas|entregues|descargues)|mant[eé]n|activa|desconf[ií]a|consulta|utiliza|usa|reporta|denuncia|comprueba|revisa)\b/i.test(text));
  const headlineAdvice = /^(?:realiza|verifica|evita|comprueba|revisa|utiliza|usa)\b/i.test(title) ? title : undefined;
  return normalizeBrief({ ...brief, action: brief.action ?? (list.length ? list.slice(0, 2).join(' ') : headlineAdvice) });
}

async function loadMexico({ get, floor }) {
  const entries = [];
  for (let page = 1; page <= 5; page += 1) {
    const url = page === 1 ? certmx : `${certmx}?order=DESC&page=${page}`;
    const batch = certMxItems(await (await get(url)).text());
    entries.push(...batch.items.filter(item => item.edition >= floor));
    if (batch.oldest < floor || !batch.hasNext) break;
  }
  return Promise.all(entries.map(async (article, index) => {
    if (index >= 5) return article;
    try {
      const detail = await (await get(article.url)).text();
      return { ...article, brief: certMxBrief(article.title, detail) };
    } catch {
      return article;
    }
  }));
}
