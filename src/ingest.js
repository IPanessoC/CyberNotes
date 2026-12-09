import { daysBefore, editionDay } from './editorial.js';
import { brand } from './brand.js';
import { regionalSources } from './regional.js';
import { sources } from './sources.js';
import { getHealth, recordStatus, saveArticles } from './store.js';

async function get(url, headers = {}) {
  const response = await fetch(url, {
    headers: { 'user-agent': `${brand}/1.0 (lector de noticias y avisos públicos)`, ...headers },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
  return response;
}

export async function refresh(db, { load = get, now = new Date(), selected, backfill = false } = {}) {
  const timestamp = now.toISOString();
  const history = await getHealth(db);
  const today = editionDay(now);
  return Promise.all(sources.filter(source => !selected || selected.includes(source.id)).map(async source => {
    try {
      const regional = regionalSources.includes(source);
      const last = backfill ? null : history[source.id]?.ok_at;
      const start = last ? daysBefore(last, regional ? 14 : 2) : null;
      const baseline = daysBefore(now, source.lookbackDays ?? (regional ? 180 : ['colcert', 'hhs'].includes(source.id) ? 90 : 35));
      const floor = editionDay(source.id === 'hhs' ? baseline : start ?? baseline);
      const result = await source.load({ get: load, floor, start, now, source });
      const items = Array.isArray(result) ? result : result.entries;
      const count = await saveArticles(db, source.id, items.filter(item => item && item.edition <= today), result.withdrawn ?? [], timestamp);
      const warning = result.warning ?? null;
      await recordStatus(db, source.id, timestamp, count, warning);
      return warning ? { source: source.id, count, warning } : { source: source.id, count };
    } catch (error) {
      const message = `${error?.message ?? error}`.slice(0, 150);
      await recordStatus(db, source.id, timestamp, 0, message);
      return { source: source.id, error: message };
    }
  }));
}
