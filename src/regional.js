import { publication } from './article.js';
import { extractAdvisoryBrief } from './brief.js';
import { clip, cveIds, officialUrl, plain, validDay } from './editorial.js';
import { additionalRegionalSources } from './official-latam.js';

const months = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const bulletin = 'Boletín oficial';
const incident = /(?:confirma(?:n|da|do)?|notifica(?:n|da|do)?|reporta(?:n|da|do)?)\s+(?:un[ao]?\s+)?(?:incidente|brecha|filtraci[oó]n)|(?:filtraci[oó]n|brecha|incidente)\s+confirmad[oa]/i;
const technical = /vulnerab|\bCVE-\d{4}-|(?:actualizaci[oó]n|parche) de seguridad|ejecuci[oó]n remota/i;

export const regionalSources = [
  { id: 'csirt-salud', name: 'CSIRT Salud', country: 'co', url: 'https://csirtsalud.gov.co/boletines/',
    description: { es: 'Alertas y avisos para el sector salud colombiano.', en: 'Alerts and advisories for the Colombian health sector.' }, load: loadSalud },
  { id: 'csirt-ponal', name: 'CSIRT-PONAL', country: 'co', url: 'https://cc-csirt.policia.gov.co/alertas-tips',
    description: { es: 'Alertas y boletines de la Policía Nacional de Colombia.', en: 'Alerts and bulletins from the Colombian National Police.' }, load: onePage(ponalItems) },
  { id: 'ecucert', name: 'EcuCERT · ARCOTEL', country: 'ec', url: 'https://www.ecucert.gob.ec/alertas/',
    description: { es: 'Alertas de seguridad publicadas por el equipo de respuesta de ARCOTEL.', en: 'Security alerts issued by the ARCOTEL response team.' }, load: onePage(ecucertItems) },
  { id: 'cnsd', name: 'CNSD · PCM', country: 'pe', url: 'https://www.gob.pe/institucion/pcm/colecciones/791-alerta-integrada-de-seguridad-digital',
    description: { es: 'Alertas integradas de seguridad digital publicadas por Perú.', en: 'Peru’s integrated digital security alerts.' },
    load: paginated(cnsdItems, 'sheet', 1) },
  { id: 'certuy', name: 'CERTuy · Agesic', country: 'uy', url: 'https://www.gub.uy/centro-nacional-respuesta-incidentes-seguridad-informatica/comunicacion/noticias',
    description: { es: 'Avisos de vulnerabilidades y alertas del equipo nacional uruguayo.', en: 'Vulnerability advisories and alerts from Uruguay’s national response team.' },
    load: paginated(certuyItems, 'page', 0) },
  { id: 'csirt-cr', name: 'CSIRT-CR · MICITT', country: 'cr', url: 'https://t.me/s/csirtcostarica',
    description: { es: 'Alertas públicas del CSIRT de Costa Rica en el canal que referencia MICITT.', en: 'Public alerts from Costa Rica’s CSIRT on the channel referenced by MICITT.' }, load: onePage(costaRicaItems) },
  ...additionalRegionalSources,
];

function iso(year, month, day) {
  const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return validDay(value) ? value : '';
}

function spanishDate(value) {
  const date = value.toLowerCase().replace('setiembre', 'septiembre');
  const numeric = date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (numeric) return iso(numeric[3], numeric[2], numeric[1]);
  const dayFirst = date.match(/^(\d{1,2})(?: de )?([a-z]+)(?: de )?(\d{2}|\d{4}):?$/);
  const monthFirst = date.match(/^([a-z]+) (\d{1,2}) de (\d{4})$/);
  if (dayFirst) return iso(dayFirst[3].length === 2 ? `20${dayFirst[3]}` : dayFirst[3], months.findIndex(month => month.startsWith(dayFirst[2])) + 1, dayFirst[1]);
  if (monthFirst) return iso(monthFirst[3], months.indexOf(monthFirst[1]) + 1, monthFirst[2]);
  return '';
}

function categorize(text) {
  return incident.test(text) ? 'incidentes' : technical.test(text) ? 'software' : 'actualidad';
}

function checked(items, source) {
  const parsed = items.filter(Boolean);
  if (!parsed.length) throw new Error(`No se encontraron avisos con fecha en ${source}`);
  return parsed;
}

function onePage(parse) {
  return async ({ get, floor, source }) => parse(await (await get(source.url)).text(), source.url).filter(item => item.edition >= floor);
}

function paginated(parse, query, first) {
  return async ({ get, floor, source }) => {
    const result = [];
    const url = new URL(source.url);
    for (let page = first; page < first + 5; page += 1) {
      if (page !== first) url.searchParams.set(query, page);
      const html = await (await get(url)).text();
      const items = parse(html, source.url);
      result.push(...items.filter(item => item.edition >= floor));
      if (items.some(item => item.edition < floor) || !/<a\b[^>]*\brel="next"/i.test(html)) break;
    }
    return result;
  };
}

async function loadSalud({ get, floor, source }) {
  let items;
  try {
    items = saludItems(await (await get(source.url)).text(), source.url);
  } catch (pageError) {
    // El sitio puede mostrar una portada de mantenimiento incluso con HTTP 200.
    try {
      const api = new URL('/wp-json/wp/v2/pages?slug=boletines&_fields=link,content', source.url);
      const pages = await (await get(api.href)).json();
      const page = pages.find(entry => entry.link === source.url && entry.content?.protected === false);
      if (!page?.content.rendered) throw new Error('Boletines públicos no disponibles');
      items = saludItems(page.content.rendered, source.url);
    } catch (apiError) {
      throw new Error(`CSIRT Salud · web: ${pageError.message} · API: ${apiError.message}`);
    }
  }
  return items.filter(item => item.edition >= floor);
}

export function saludItems(html, base) {
  const articles = Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), ([, row]) => {
    const cells = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), ([, cell]) => cell);
    const href = cells[1]?.match(/href="([^"\s]+\.pdf)"/i)?.[1];
    const id = plain(cells[1]).match(/CSIRTSALUD-(?:AL|AV|IN|AD|BO)-\d{8}-\d+/i)?.[0];
    if (!id || !href) return null;
    const digits = id.split('-')[2];
    const title = plain(cells[4]);
    const type = plain(cells[3]);
    const details = `${title} ${type} ${href}`;
    return publication(categorize(details), officialUrl(href, base, ['csirtsalud.gov.co']), iso(digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)),
      title || id, `CSIRT Salud publicó el documento ${id} para el sector salud colombiano. El PDF oficial contiene el alcance y las recomendaciones.`,
      { key: id, priority: 63, label: bulletin, identifiers: cveIds(details), brief: extractAdvisoryBrief(title || id, title) });
  });
  return checked(articles, 'CSIRT Salud');
}

export function ponalItems(html, base) {
  const articles = Array.from(html.matchAll(/<div class="entry-title">\s*<h2><a href="(\/alertas-tips\/[^"\s]+)">([\s\S]*?)<\/a><\/h2>\s*<\/div>\s*<ul class="entry-meta clearfix">\s*<li>[\s\S]*?<span>([^<]+)<\/span>(?:\s*<\/li>\s*<\/ul>\s*<div class="entry-content">([\s\S]*?)<\/div>)?/gi), ([, href, name, date, excerpt]) => {
    const title = plain(name);
    return publication(categorize(title), officialUrl(href, base, ['cc-csirt.policia.gov.co']), spanishDate(plain(date)), title,
      'El CSIRT de la Policía Nacional de Colombia publicó este boletín. Consulta la alerta oficial para conocer su alcance y las medidas preventivas.',
      { priority: 61, label: bulletin, brief: extractAdvisoryBrief(title, excerpt) });
  });
  return checked(articles, 'CSIRT-PONAL');
}

export function ecucertItems(html, base) {
  const articles = Array.from(html.matchAll(/<h5\b[^>]*>\s*<span\b[^>]*>([^<]+)<\/span>\s*<a\b[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi), ([, date, href, excerpt]) => {
    const url = officialUrl(href, base, ['www.ecucert.gob.ec', 'ecucert.gob.ec']);
    if (!url) return null;
    const file = decodeURIComponent(new URL(url).pathname.split('/').at(-1));
    const title = file.replace(/^al-\d{4}-\d+[.-]?/i, '').replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
    const ids = cveIds(`${file} ${plain(excerpt)}`);
    return publication(categorize(title), url, spanishDate(plain(date)), title,
      `Alerta pública de EcuCERT sobre ${clip(title, 115)}. El documento de ARCOTEL recoge el alcance, las referencias y las recomendaciones.`,
      { priority: 61, label: bulletin, identifiers: ids, brief: extractAdvisoryBrief(title, excerpt) });
  });
  return checked(articles, 'EcuCERT');
}

export function cnsdItems(html, base) {
  const records = /<div class="border-b border-gray-700 pb-2 font-medium mb-3">([^<]+)<\/div>\s*<a\b[^>]*href="(\/institucion\/pcm\/informes-publicaciones\/\d+-alerta-integrada[^"\s]+)"[^>]*>([^<]+)<\/a>/gi;
  const articles = Array.from(html.matchAll(records), ([, date, href, title]) => publication('actualidad', officialUrl(href, base, ['www.gob.pe']),
    spanishDate(plain(date)), plain(title), 'Compendio oficial del CNSD de Perú con análisis y avisos sobre seguridad digital. Consulta la ficha de la PCM y el boletín adjunto para conocer los temas tratados.',
    { priority: 57, label: bulletin }));
  return checked(articles, 'CNSD');
}

export function certuyItems(html, base) {
  const articles = [];
  for (const [, href, card] of html.matchAll(/<article about="(\/centro-nacional-respuesta-incidentes-seguridad-informatica\/comunicacion\/noticias\/[^"\s]+)"[^>]*>([\s\S]*?)<\/article>/gi)) {
    const topic = plain(card.match(/<span class="Media-subtitle">([^<]+)<\/span>/i)?.[1]);
    const title = plain(card.match(/<h3 class="Media-title">\s*<a\b[^>]*>([\s\S]*?)<\/a>/i)?.[1]);
    const date = spanishDate(plain(card.match(/<span class="Box-info">([^<]+)<\/span>/i)?.[1]));
    if (!/vulnerab|alerta|incidente/i.test(`${topic} ${title}`)) continue;
    const reference = cveIds(plain(card));
    const excerpt = card.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
    articles.push(publication(categorize(`${title} ${topic}`), officialUrl(href, base, ['www.gub.uy']), date, title,
      'Aviso del Centro Nacional de Respuesta a Incidentes de Seguridad Informática de Uruguay. Consulta la publicación para revisar productos afectados y recomendaciones.',
      { priority: 63, label: bulletin, identifiers: reference, brief: extractAdvisoryBrief(title, excerpt) }));
  }
  return checked(articles, 'CERTuy');
}

export function costaRicaItems(html, base) {
  const messages = html.split('<div class="tgme_widget_message_wrap js-widget_message_wrap">').slice(1);
  if (!messages.length) throw new Error('No se encontraron publicaciones en el canal de CSIRT-CR');
  return messages.flatMap(message => {
    const meta = message.match(/class="tgme_widget_message_date" href="(https:\/\/t\.me\/csirtcostarica\/\d+)"[^>]*><time datetime="([^"]+)"/i);
    const preview = plain(message.match(/class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/i)?.[1]);
    if (!meta || !/esta alerta|vulnerabilidades cr[ií]ticas|\bCVE-\d{4}-|incidente confirmado/i.test(preview)) return [];
    const [, href, timestamp] = meta;
    const topic = preview.replace(/^Estimadas personas colaboradoras,\s*/i, '');
    const title = clip(topic.split(/(?<=[.!?])\s/)[0], 130);
    return [publication(categorize(topic), officialUrl(href, base, ['t.me']), timestamp, title,
      'Comunicado público del CSIRT de Costa Rica. El mensaje original contiene las advertencias y recomendaciones del equipo.',
      { priority: 52, label: 'Aviso oficial', identifiers: cveIds(topic), brief: extractAdvisoryBrief(title, topic) })];
  }).filter(Boolean);
}
