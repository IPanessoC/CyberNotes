import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.js';
import { brand } from '../src/brand.js';
import { refresh } from '../src/ingest.js';
import { migrateSQLite, sqliteAdapter } from './sqlite.mjs';
import { browserBundle } from './browser-assets.mjs';

if (process.argv[1] && new URL(import.meta.url).pathname.endsWith('/local.mjs') && /[/\\]local\.mjs$/.test(process.argv[1])) {
  mkdirSync('data', { recursive: true });
  const database = new DatabaseSync('data/diario.sqlite');
  database.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  migrateSQLite(database);
  const DB = sqliteAdapter(database);
  if (process.argv.includes('--update')) {
    const result = await refresh(DB, { backfill: process.argv.includes('--backfill') });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.some(item => item.error) ? 1 : 0;
    database.close();
  } else {
    const stylesheet = readFileSync('assets/diario.css', 'utf8');
    const favicon = readFileSync('assets/favicon.png');
    const cover = existsSync('assets/portada.jpg') ? readFileSync('assets/portada.jpg') : null;
    const [animations, theme] = await Promise.all([
      browserBundle('src/animations/index.js'), browserBundle('src/theme.js', 'iife'),
    ]);
    const app = createApp({ stylesheet, cover, animations, theme, favicon });
    const port = Number(process.env.DIARIO_PORT ?? 4070);
    const hostname = '127.0.0.1';
    createServer(async (request, response) => {
      try {
        const url = new URL(request.url, `http://${hostname}:${port}`);
        const result = await app(new Request(url, { method: request.method }), { DB });
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(Buffer.from(await result.arrayBuffer()));
      } catch (error) {
        console.error(error);
        response.writeHead(500).end('Error local');
      }
    }).listen(port, hostname, () => console.log(`${brand} · http://${hostname}:${port}`));
  }
}
