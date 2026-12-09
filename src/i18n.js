import { timezone } from './editorial.js';

export const regionalCountries = ['co', 'ar', 'cl', 'cr', 'ec', 'mx', 'pe', 'uy'];
export const regions = ['latam', ...regionalCountries, 'us', 'global'];

const dictionaries = {
  es: {
    locale: 'es-CO', sections: { actualidad: 'Actualidad', incidentes: 'Incidentes y brechas', software: 'Seguridad de software' },
    countries: { latam: 'Latinoamérica', co: 'Colombia', ar: 'Argentina', cl: 'Chile', cr: 'Costa Rica', ec: 'Ecuador', mx: 'México', pe: 'Perú', uy: 'Uruguay', us: 'Estados Unidos', global: 'Global' },
    description: 'Periódico de ciberseguridad con fuentes oficiales y archivo por fecha.', subtitle: 'Actualidad, brechas y seguridad de software',
    home: 'Portada', archive: 'Archivo', sources: 'Fuentes', navigation: 'Secciones', skip: 'Saltar al contenido',
    search: 'Buscar', searchArchive: 'Buscar en el archivo', searchNews: 'Buscar noticia o CVE', methodology: 'Fuentes y metodología',
    language: 'Cambiar a inglés', darkMode: 'Modo oscuro', live: (good, total) => `${good} de ${total} fuentes al día`, edition: 'Edición del día',
    checked: 'Última revisión', pending: 'Primera recopilación pendiente', browse: 'Consultar archivo', today: 'Publicaciones del día',
    onFront: 'En portada', latest: 'Último titular', other: 'En otras secciones', image: 'Imagen ilustrativa',
    official: 'Fuente oficial', readOfficial: 'Leer en la fuente oficial',
    whatHappened: 'Qué pasó', whoAffected: 'A quién afecta', officialAction: 'Medidas recomendadas por la fuente',
    unknownImpact: 'La información recopilada no identifica a quién afecta.', unknownAction: 'La información recopilada no incluye medidas específicas.',
    archiveUnavailable: 'No se pudo cargar el índice del archivo. Recarga la página para reintentar.',
    noStories: 'Los titulares aparecerán tras la próxima recopilación.', noSection: 'Aún no hay publicaciones en esta sección.',
    noEdition: 'La portada se llenará con la primera recopilación. En Fuentes puedes consultar el estado de cada canal.',
    regional: 'Colombia y Latinoamérica', regionalArchive: 'Abrir archivo regional', countryArchive: 'Ver avisos', moreCountries: 'Explorar todos los países',
    filter: 'Filtrar publicaciones', query: 'Titular o CVE', date: 'Fecha',
    section: 'Sección', source: 'Fuente', geography: 'País o región', all: 'Todas', everyRegion: 'Todos', apply: 'Aplicar filtros', reset: 'Limpiar',
    topics: 'Temas del archivo', allTopics: 'Todos los temas', activeFilters: 'Filtros activos', advanced: 'Más filtros',
    removeFilter: 'Quitar filtro', resultCount: n => n === 1 ? '1 publicación' : `${n} publicaciones`,
    results: 'Resultados de búsqueda', recent: 'Publicaciones recientes', noResults: 'No hay publicaciones para esta consulta. Prueba con otra fecha o amplía los filtros.',
    pages: 'Páginas de resultados', previous: 'Anterior', page: 'Página', next: 'Siguiente', recentEditions: 'Ediciones recientes',
    noDates: 'Aún no hay ediciones guardadas.', editorial: 'Transparencia editorial', partial: 'Lectura parcial', broken: 'Error de lectura',
    current: 'Al día', checkPending: 'Pendiente de revisión', unchecked: 'Sin consultar', lastSuccess: 'Última lectura exitosa',
    articles: 'Ver publicaciones', globalSources: 'Fuentes internacionales', process: 'Cómo se prepara la edición',
    method: 'El diario consulta fuentes públicas y prepara fichas breves. Un aviso de vulnerabilidad o una campaña preventiva se distingue de una brecha confirmada. CISA KEV indica explotación confirmada.',
    archiveMethod: 'El archivo usa la fecha oficial de publicación, incorporación a KEV o notificación. Las horas se muestran en Bogotá. Si un canal falla, sus publicaciones previas siguen disponibles.',
    original: 'El selector cambia el idioma de la interfaz. Los titulares, los resúmenes archivados y los avisos enlazados conservan su idioma.',
    notFound: 'Página no encontrada', unavailable: 'El archivo no está disponible en este momento.',
  },
  en: {
    locale: 'en-US', sections: { actualidad: 'News', incidentes: 'Incidents and breaches', software: 'Software security' },
    countries: { latam: 'Latin America', co: 'Colombia', ar: 'Argentina', cl: 'Chile', cr: 'Costa Rica', ec: 'Ecuador', mx: 'Mexico', pe: 'Peru', uy: 'Uruguay', us: 'United States', global: 'Global' },
    description: 'Cybersecurity newspaper with official sources and a date-based archive.', subtitle: 'Cybersecurity news, breaches and software security',
    home: 'Front page', archive: 'Archive', sources: 'Sources', navigation: 'Sections', skip: 'Skip to content',
    search: 'Search', searchArchive: 'Search the archive', searchNews: 'Search articles or CVEs', methodology: 'Sources and methodology',
    language: 'Switch to Spanish', darkMode: 'Dark mode', live: (good, total) => `${good} of ${total} sources up to date`, edition: 'Daily edition',
    checked: 'Last checked', pending: 'First collection pending', browse: 'Browse the archive', today: 'Today’s publications',
    onFront: 'Top story', latest: 'Latest headline', other: 'In other sections', image: 'Illustrative image',
    official: 'Official source', readOfficial: 'Read the official source',
    whatHappened: 'What happened', whoAffected: 'Who is affected', officialAction: 'Official recommendations',
    unknownImpact: 'The collected information does not identify who is affected.', unknownAction: 'The collected information does not include specific measures.',
    archiveUnavailable: 'The archive index could not load. Reload the page to retry.',
    noStories: 'Headlines will appear after the next collection.', noSection: 'There are no publications in this section yet.',
    noEdition: 'The front page will populate after the first collection. Visit Sources for the status of each feed.',
    regional: 'Colombia and Latin America', regionalArchive: 'Open regional archive', countryArchive: 'View advisories', moreCountries: 'Explore all countries',
    filter: 'Filter publications', query: 'Headline or CVE', date: 'Date',
    section: 'Section', source: 'Source', geography: 'Country or region', all: 'All', everyRegion: 'All', apply: 'Apply filters', reset: 'Clear',
    topics: 'Archive topics', allTopics: 'All topics', activeFilters: 'Active filters', advanced: 'More filters',
    removeFilter: 'Remove filter', resultCount: n => n === 1 ? '1 publication' : `${n} publications`,
    results: 'Search results', recent: 'Recent publications', noResults: 'No publications match this search. Try a different date or broaden the filters.',
    pages: 'Result pages', previous: 'Previous', page: 'Page', next: 'Next', recentEditions: 'Recent editions',
    noDates: 'There are no saved editions yet.', editorial: 'Editorial transparency', partial: 'Partial coverage', broken: 'Feed error',
    current: 'Up to date', checkPending: 'Awaiting a check', unchecked: 'Not checked', lastSuccess: 'Last successful check',
    articles: 'Browse publications', globalSources: 'International sources', process: 'How the edition is prepared',
    method: 'The newspaper reads public sources and prepares short briefs. Vulnerability advisories and preventive campaigns are distinguished from confirmed breaches. CISA KEV indicates confirmed exploitation.',
    archiveMethod: 'The archive uses the official publication, KEV addition or notification date. Times are shown in Bogotá time. Previously archived articles remain available if a feed fails.',
    original: 'The language switch changes the interface. Headlines, archived summaries and linked advisories retain their language.',
    notFound: 'Page not found', unavailable: 'The archive is currently unavailable.',
  },
};

const labels = {
  'Explotación confirmada': 'Confirmed exploitation', 'Aviso oficial': 'Official advisory', Colombia: 'Colombia',
  'Boletín oficial': 'Official bulletin', 'Brecha notificada': 'Reported breach', 'Incidente material': 'Material incident',
  'Aviso retirado': 'Withdrawn advisory', Crítica: 'Critical', Alta: 'High', Media: 'Moderate', Baja: 'Low',
  'Informe de incidentes': 'Incident report', 'Alerta de fraude digital': 'Digital fraud alert',
};

export function preference(request, query) {
  const requested = query.get('lang');
  const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)diario_lang=(es|en)(?:;|$)/)?.[1];
  return ['es', 'en'].includes(requested) ? requested : cookie ?? 'es';
}

export function language(lang) {
  const t = dictionaries[lang];
  const date = new Intl.DateTimeFormat(t.locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone });
  const number = new Intl.NumberFormat(t.locale);
  return {
    lang, t, day: value => date.format(new Date(`${value}T12:00:00Z`)),
    time: value => time.format(new Date(value)), number: value => number.format(value),
    label: value => lang === 'en' ? value.split(' · ').map(part => labels[part] ?? part).join(' · ') : value,
  };
}
