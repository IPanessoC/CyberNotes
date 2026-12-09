const upsert = `INSERT INTO articles
  (id, source, section, title, summary, url, edition, published, priority, label, identifiers, revised, brief)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET section=excluded.section, title=excluded.title, summary=excluded.summary,
    url=excluded.url, priority=excluded.priority, label=excluded.label,
    identifiers=excluded.identifiers, revised=excluded.revised, brief=COALESCE(excluded.brief, articles.brief)
  WHERE excluded.revised >= articles.revised AND ? = 0`;

export async function saveArticles(db, source, items, withdrawn, now) {
  const distinct = new Map(items.filter(Boolean).map(article => [article.key, article]));
  const statements = Array.from(distinct.values(), article => db.prepare(upsert).bind(
    `${source}:${article.key}`, source, article.section, article.title, article.summary, article.url,
    article.edition, article.published, article.priority, article.label, article.identifiers, now,
    article.brief ? JSON.stringify(article.brief) : null, Number(Boolean(article.provisional)),
  ));
  for (const key of withdrawn) {
    statements.push(db.prepare(`UPDATE articles SET label = 'Aviso retirado', priority = 0, revised = ?,
      summary = 'GitHub retiró este aviso. Consulta la ficha original para verificar su estado.', brief = NULL
      WHERE id = ? AND revised <= ?`).bind(now, `${source}:${key}`, now));
  }
  for (let offset = 0; offset < statements.length; offset += 75) {
    await db.batch(statements.slice(offset, offset + 75));
  }
  return distinct.size;
}

export async function recordStatus(db, source, now, count, error = null) {
  await db.prepare(`INSERT INTO source_status (source, checked_at, ok_at, item_count, error) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source) DO UPDATE SET checked_at=excluded.checked_at,
      ok_at=COALESCE(excluded.ok_at, source_status.ok_at), item_count=excluded.item_count, error=excluded.error
    WHERE excluded.checked_at >= source_status.checked_at`)
    .bind(source, now, error ? null : now, count, error).run();
}

export async function getHealth(db) {
  const { results } = await db.prepare('SELECT * FROM source_status').all();
  return Object.fromEntries(results.map(row => [row.source, row]));
}

export async function getDailyCounts(db, asOf) {
  const { results } = await db.prepare('SELECT section, COUNT(*) AS total FROM articles WHERE edition = ? GROUP BY section').bind(asOf).all();
  return results;
}

function matchQuery({ date, section, source, sourceIds, q = '', asOf }) {
  const clauses = ['edition <= ?'];
  const values = [asOf];
  for (const [column, value] of [['edition', date], ['section', section], ['source', source]]) {
    if (value) {
      clauses.push(`${column} = ?`);
      values.push(value);
    }
  }
  if (sourceIds?.length) {
    clauses.push(`source IN (${sourceIds.map(() => '?').join(', ')})`);
    values.push(...sourceIds);
  }
  for (const word of q.split(/\s+/).filter(Boolean).slice(0, 8)) {
    clauses.push("(title || ' ' || summary || ' ' || identifiers || ' ' || COALESCE(brief, '')) LIKE ? ESCAPE '\\'");
    values.push(`%${word.replace(/[\\%_]/g, '\\$&')}%`);
  }
  return { where: clauses.join(' AND '), values };
}

export async function getArticles(db, filters, limit, offset = 0) {
  const { where, values } = matchQuery(filters);
  const { results } = await db.prepare(`SELECT * FROM articles WHERE ${where}
    ORDER BY edition DESC, priority DESC, published DESC, id LIMIT ? OFFSET ?`)
    .bind(...values, limit, offset).all();
  return results;
}

export async function getEditions(db, filters) {
  const { where, values } = matchQuery({ ...filters, date: '' });
  const { results } = await db.prepare(`SELECT edition, COUNT(*) AS total FROM articles WHERE ${where}
    GROUP BY edition ORDER BY edition DESC LIMIT 20`).bind(...values).all();
  return results;
}

export async function countArticles(db, filters) {
  const { where, values } = matchQuery(filters);
  const { results } = await db.prepare(`SELECT COUNT(*) AS total FROM articles WHERE ${where}`).bind(...values).all();
  return results[0].total;
}

export async function archiveKeys(db, asOf) {
  const { results } = await db.prepare('SELECT id, edition FROM articles WHERE edition <= ?').bind(asOf).all();
  return new Set(results.map(({ id, edition }) => JSON.stringify([id, edition])));
}

export async function getSectionLeads(db, asOf, exclude) {
  const { results } = await db.prepare(`SELECT * FROM (
    SELECT *, row_number() OVER (PARTITION BY section ORDER BY edition DESC, priority DESC, published DESC, id) AS rank
    FROM articles WHERE edition <= ? AND id != ?
  ) WHERE rank <= 4 ORDER BY section, rank`).bind(asOf, exclude ?? '').all();
  return results;
}
