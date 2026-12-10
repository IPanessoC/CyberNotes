import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createApp } from '../src/app.js';
import { editionDay, validDay } from '../src/editorial.js';
import { refresh } from '../src/ingest.js';
import { browserBundle } from './browser-assets.mjs';
import { migrateSQLite, sqliteAdapter } from './sqlite.mjs';

const columns = ['id', 'source', 'section', 'title', 'summary', 'url', 'edition', 'published', 'priority', 'label', 'identifiers', 'revised', 'brief'];
const statusColumns = ['source', 'checked_at', 'ok_at', 'item_count', 'error'];

export function pagesBasePath(value = '') {
  const path = value.replace(/\/$/, '');
  if (path && !/^\/(?!\.{1,2}$)[\w.-]+$/.test(path)) throw new Error('DIARIO_BASE_PATH debe ser /nombre-del-repositorio o estar vacío');
  return path;
}

function seed(database, snapshot) {
  if (snapshot.version !== 1 || !Array.isArray(snapshot.articles) || !Array.isArray(snapshot.status)) throw new Error('El archivo histórico tiene un formato incompatible');
  const importRows = (table, keys, rows) => {
    const statement = database.prepare(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`);
    for (const row of rows) statement.run(...keys.map(key => row[key] ?? null));
  };
  if (snapshot.articles.some(item => !validDay(item.edition) || new URL(item.url).protocol !== 'https:')) throw new Error('El archivo contiene publicaciones sin fecha o sin enlace HTTPS');
  database.exec('BEGIN IMMEDIATE');
  try {
    importRows('articles', columns, snapshot.articles);
    importRows('source_status', statusColumns, snapshot.status);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

async function saveSnapshot(path, snapshot) {
  await mkdir(dirname(path), { recursive: true });
  const pending = `${path}.${process.pid}.tmp`;
  await writeFile(pending, `${JSON.stringify(snapshot)}\n`);
  await rename(pending, path);
}

export async function buildPages({ database, now = new Date(), root = 'dist/pages', basePath = '', snapshotPath }) {
  const DB = sqliteAdapter(database);
  const [stylesheet, cover, animations, client, theme, favicon] = await Promise.all([
    readFile('assets/diario.css', 'utf8'), readFile('assets/portada.jpg'),
    browserBundle('src/animations/index.js'), browserBundle('src/archive-client.js'),
    browserBundle('src/theme.js', 'iife'), readFile('assets/favicon.png'),
  ]);
  await mkdir(root, { recursive: true });
  const app = createApp({ stylesheet, cover, animations, theme, favicon });
  const articles = database.prepare('SELECT * FROM articles ORDER BY edition DESC, priority DESC, published DESC, id').all();
  const visible = articles.filter(item => item.edition <= editionDay(now));
  const snapshot = { version: 1, articles, status: database.prepare('SELECT * FROM source_status ORDER BY source').all() };
  for (const lang of ['es', 'en']) {
    for (const path of ['/', '/archivo', '/fuentes', '/region']) {
      const folder = join(root, lang === 'en' ? 'en' : '', path.slice(1));
      await mkdir(folder, { recursive: true });
      const request = new Request(`https://diario.local${path}?lang=${lang}`);
      const response = await app(request, { DB }, { now, pages: true, basePath });
      if (!response.ok) throw new Error(`No se pudo generar ${lang}${path}: HTTP ${response.status}`);
      await writeFile(join(folder, 'index.html'), await response.text());
    }
  }
  await Promise.all([
    writeFile(join(root, '.nojekyll'), ''), writeFile(join(root, 'animations.js'), animations),
    writeFile(join(root, 'theme.js'), theme), writeFile(join(root, 'favicon.png'), favicon),
    writeFile(join(root, 'archive-client.js'), client), writeFile(join(root, 'archivo-data.json'), JSON.stringify(visible)),
    copyFile('assets/diario.css', join(root, 'diario.css')), copyFile('assets/portada.jpg', join(root, 'portada.jpg')),
  ]);
  if (snapshotPath) await saveSnapshot(snapshotPath, snapshot);
  return visible.length;
}

if (process.argv[1] && /[/\\]pages\.mjs$/.test(process.argv[1])) {
  const { values } = parseArgs({ options: { snapshot: { type: 'string' }, refresh: { type: 'boolean' } } });
  const basePath = pagesBasePath(process.env.DIARIO_BASE_PATH);
  const snapshotPath = values.snapshot ? resolve(values.snapshot) : null;
  await mkdir('data', { recursive: true });
  const database = new DatabaseSync(snapshotPath ? ':memory:' : 'data/diario.sqlite');
  const now = new Date();
  try {
    migrateSQLite(database);
    const previous = snapshotPath && existsSync(snapshotPath) ? JSON.parse(await readFile(snapshotPath, 'utf8')) : null;
    if (previous) seed(database, previous);
    if (values.refresh) {
      const result = await refresh(sqliteAdapter(database), { now });
      console.log(JSON.stringify(result));
      if (result.every(item => item.error)) throw new Error('Fallaron todas las fuentes. Se conserva la última edición publicada.');
      const current = new Map(database.prepare('SELECT id, edition FROM articles').all().map(({ id, edition }) => [id, edition]));
      if (!current.size) throw new Error('Ninguna fuente entregó publicaciones y el archivo está vacío');
      if (previous?.articles.some(({ id, edition }) => current.get(id) !== edition)) {
        throw new Error('Faltan publicaciones del archivo anterior o cambió su fecha. Se conserva la última edición publicada.');
      }
    }
    const count = await buildPages({ database, now, basePath, snapshotPath });
    console.log(`GitHub Pages: dist/pages · ${count} publicaciones`);
  } finally {
    database.close();
  }
}
