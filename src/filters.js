import { validDay } from './editorial.js';
import { regionalCountries, regions } from './i18n.js';
import { sources, sourcesById } from './sources.js';

export const archiveLimit = 18;

export function archiveFilters(query, locale, asOf) {
  const requestedDate = query.get('fecha');
  const section = query.get('seccion');
  const source = query.get('fuente');
  const region = regions.includes(query.get('region')) ? query.get('region') : '';
  const areas = region === 'latam' ? regionalCountries : [region];
  return {
    date: validDay(requestedDate) ? requestedDate : '',
    section: Object.hasOwn(locale.t.sections, section) ? section : '',
    source: Object.hasOwn(sourcesById, source) ? source : '',
    region,
    sourceIds: region ? sources.filter(entry => areas.includes(entry.country)).map(entry => entry.id) : undefined,
    q: (query.get('q') ?? '').trim().slice(0, 120), asOf,
  };
}

export function archivePage(query) {
  return Math.min(10_000, Math.max(1, Number.parseInt(query.get('pagina'), 10) || 1));
}
