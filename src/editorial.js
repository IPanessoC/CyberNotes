export const timezone = 'America/Bogota';
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: timezone });

export function editionDay(value = new Date()) {
  return dayFormat.format(new Date(value));
}

export function daysBefore(value, days) {
  return new Date(new Date(value).getTime() - days * 86_400_000).toISOString();
}

export function validDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', eacute: 'é', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', iexcl: '¡', iquest: '¿' };

export function plain(value = '') {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] !== '#') return entities[entity] ?? match;
      const code = entity[1].toLowerCase() === 'x' ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '';
    })
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function clip(value, limit) {
  if (value.length <= limit) return value;
  const boundary = value.lastIndexOf(' ', limit - 1);
  return `${value.slice(0, boundary > limit / 2 ? boundary : limit - 1).trimEnd()}…`;
}

export function officialUrl(value, base, hosts) {
  if (!value || !String(value).trim()) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !hosts.includes(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function cveIds(text) {
  return [...new Set(text.match(/\bCVE-\d{4}-\d{4,}\b/gi)?.map(id => id.toUpperCase()) ?? [])];
}
