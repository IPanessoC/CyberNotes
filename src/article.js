import { clip, cveIds, editionDay, validDay } from './editorial.js';
import { normalizeBrief } from './brief.js';

export function publication(section, url, when, title, summary, details = {}) {
  if (!url || !title || !when) return null;
  const dateOnly = validDay(when);
  const date = new Date(dateOnly ? `${when}T12:00:00Z` : when);
  if (!Number.isFinite(date.getTime())) return null;
  return {
    key: details.key ?? url,
    section, url,
    title: clip(title, 240), summary: clip(summary, 300),
    edition: dateOnly ? when : editionDay(date), published: date.toISOString(),
    priority: details.priority ?? 30, label: details.label ?? null,
    identifiers: (details.identifiers ?? cveIds(title)).join(' '),
    brief: normalizeBrief(details.brief),
  };
}
