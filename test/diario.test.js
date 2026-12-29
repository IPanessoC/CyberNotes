import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrateSQLite, sqliteAdapter } from '../scripts/sqlite.mjs';
import { filterPublicArchive } from '../src/archive-client.js';
import { edgeFromPointer } from '../src/animations/direction.js';
import { createApp } from '../src/app.js';
import { articleBrief, extractAdvisoryBrief, incidentFilingBrief, kevAction } from '../src/brief.js';
import { editionDay } from '../src/editorial.js';
import { refresh } from '../src/ingest.js';
import { certArReport, certMxBrief, certMxItems, cmfItems } from '../src/official-latam.js';
import { ecucertItems, ponalItems, regionalSources } from '../src/regional.js';
import { colcertItems, githubItem, hhsItems, sources } from '../src/sources.js';
import { getHealth, saveArticles } from '../src/store.js';

const now = new Date('2026-12-08T12:00:00Z');

test('CSIRT Salud usa la página pública de WordPress solo si falla la tabla principal', async () => {
  const source = regionalSources.find(item => item.id === 'csirt-salud');
  const row = date => `<tr><td></td><td><a href="/aviso.pdf">CSIRTSALUD-AV-${date}-53</a></td>
    <td></td><td>Aviso de vulnerabilidad</td><td>Actualización de seguridad</td></tr>`;
  const html = row('20261207') + row('20261101');
  const options = { source, floor: '2026-12-01' };
  const calls = [];
  const direct = await source.load({ ...options, get: async url => {
    calls.push(url);
    return new Response(html);
  } });
  assert.deepEqual(calls, [source.url]);
  const fallback = await source.load({ ...options, get: async url => {
    if (url === source.url) return new Response('<title>Coming Soon</title>');
    assert.equal(url, 'https://csirtsalud.gov.co/wp-json/wp/v2/pages?slug=boletines&_fields=link,content');
    return Response.json([{ link: source.url, content: { protected: false, rendered: html } }]);
  } });
  assert.deepEqual(fallback, direct);
  assert.deepEqual(fallback.map(item => item.edition), ['2026-12-07']);
  assert.equal(fallback[0].url, 'https://csirtsalud.gov.co/aviso.pdf');
  await assert.rejects(source.load({ ...options, get: async url => {
    if (url === source.url) throw new Error('HTTP 503');
    return Response.json([]);
  } }), /HTTP 503.*API: Boletines públicos no disponibles/);
});

test('La fecha de edición usa la hora de Bogotá', () => {
  assert.equal(editionDay('2026-12-08T03:00:00Z'), '2026-12-07');
});

test('Los adaptadores conservan la fecha y el enlace oficial', () => {
  const hhs = '<tr data-rk="123"><td></td><td>Entidad &amp; Asociados</td><td>CA</td><td>Provider</td><td>501</td><td>12/04/2026</td><td>Hacking/IT Incident</td></tr>';
  const [notice] = hhsItems(hhs);
  assert.equal(notice.edition, '2026-12-04');
  assert.match(notice.title, /Entidad & Asociados/);
  assert.match(notice.summary, /501/);
  assert.match(notice.url, /^https:\/\/ocrportal\.hhs\.gov\//);
  const colcert = '<a href="w3-article-1.html">Otra página</a><div><a href="w3-article-2.html">Alerta: exposición de datos</a></div><h6 class="fecha iso8601-20261205T1333000500">Diciembre</h6>';
  const [alert] = colcertItems(colcert, 'https://colcert.gov.co/800/w3-propertyvalue-412601.html');
  assert.equal(alert.section, 'incidentes');
  assert.equal(alert.url, 'https://colcert.gov.co/800/w3-article-2.html');
  assert.equal(githubItem({ ghsa_id: 'GHSA-f00d-f00d-f00d', html_url: 'https://ejemplo.org/falso', published_at: now, summary: 'Falso' }), null);
});

test('Una actualización repetida es idempotente y un fallo conserva el histórico', async () => {
  const database = new DatabaseSync(':memory:');
  migrateSQLite(database);
  const DB = sqliteAdapter(database);
  const load = async () => Response.json({ vulnerabilities: [{ cveID: 'CVE-2026-12345', dateAdded: '2026-12-06', vendorProject: 'Ejemplo', product: 'Servicio' }] });
  await refresh(DB, { load, now, selected: ['cisa-kev'] });
  await refresh(DB, { load, now, selected: ['cisa-kev'] });
  await refresh(DB, { load: async () => { throw new Error('Sin conexión'); }, now: new Date('2026-12-09T12:00:00Z'), selected: ['cisa-kev'] });
  const row = (await getHealth(DB))['cisa-kev'];
  assert.equal(row.error, 'Sin conexión');
  assert.equal(row.ok_at, now.toISOString());
  assert.equal(database.prepare('SELECT count(*) AS count FROM articles').get().count, 1);

  const app = createApp({ stylesheet: '' });
  const history = await app(new Request('http://localhost/archivo?fecha=2026-12-06&q=CVE-2026-12345'), { DB }, { now });
  assert.equal(history.status, 200);
  assert.match(await history.text(), /Ejemplo Servicio: CVE-2026-12345/);
  const noMatches = await app(new Request('http://localhost/archivo?fecha=2026-12-08&q=%25'), { DB }, { now });
  assert.match(await noMatches.text(), /No hay publicaciones/);
  const malicious = await app(new Request('http://localhost/archivo?q=%3Cscript%3E'), { DB }, { now });
  assert.doesNotMatch(await malicious.text(), /<script>/);
  database.close();
});

test('La actualización programada informa cuántas publicaciones anteriores conserva', async context => {
  const database = new DatabaseSync(':memory:');
  context.after(() => database.close());
  migrateSQLite(database);
  const DB = sqliteAdapter(database);
  const advisory = { cveID: 'CVE-2026-12345', vendorProject: 'Ejemplo', product: 'Servicio' };
  await refresh(DB, { now, selected: ['cisa-kev'], load: async () => Response.json({
    vulnerabilities: [{ ...advisory, dateAdded: '2026-12-07' }],
  }) });
  context.mock.method(globalThis, 'fetch', async url => new URL(url).pathname.includes('known_exploited_vulnerabilities')
    ? Response.json({ vulnerabilities: [{ ...advisory, cveID: 'CVE-2026-12346', dateAdded: '2026-12-08' }] })
    : new Response(null, { status: 503 }));

  const app = createApp({ stylesheet: '' });
  const updated = await app(new Request('https://diario.test/api/edicion', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"verifyArchive":true}',
  }), { DB }, { now, hosted: true });
  assert.equal(updated.status, 207);
  assert.deepEqual((await updated.json()).archive, { before: 1, after: 2, retained: 1, missing: 0 });
});

test('El listado alternativo de GitHub conserva las versiones corregidas ya guardadas', async () => {
  const database = new DatabaseSync(':memory:');
  migrateSQLite(database);
  const DB = sqliteAdapter(database);
  const advisory = {
    ghsa_id: 'GHSA-f00d-f00d-f00d', html_url: 'https://github.com/advisories/GHSA-f00d-f00d-f00d',
    summary: 'Aviso de ejemplo', published_at: now.toISOString(),
    vulnerabilities: [{ package: { ecosystem: 'npm', name: 'ejemplo' }, first_patched_version: '1.2.3' }],
  };
  await refresh(DB, { now, selected: ['github'], load: async () => Response.json([advisory]) });
  const html = '<div class="Box-row Box-row--focus-gray p-0 js-navigation-item"><a href="/advisories/GHSA-f00d-f00d-f00d">Aviso alternativo</a><div class="mt-1 text-small color-fg-muted">CVE-2026-12345 was published for <span>ejemplo</span> (npm)<relative-time datetime="2026-12-08T12:00:00Z">Dec 8</relative-time></div></div>';
  const [result] = await refresh(DB, { now: new Date('2026-12-09T12:00:00Z'), selected: ['github'], load: async url => {
    if (new URL(url).hostname === 'api.github.com') throw Object.assign(new Error('HTTP 403'), { status: 403 });
    return new Response(html);
  } });
  assert.equal(result.count, 1);
  assert.match(result.warning, /listado oficial/);
  assert.match(database.prepare('SELECT summary FROM articles').get().summary, /1\.2\.3/);
  database.close();
});

test('Los avisos regionales conservan fecha, enlace y el tipo publicado', () => {
  const ponal = '<div class="entry-title"><h2><a href="/alertas-tips/2026/alerta">Vulnerabilidad en un servidor</a></h2></div><ul class="entry-meta clearfix"><li><span>octubre 21 de 2026</span></li></ul>';
  const [warning] = ponalItems(ponal, 'https://cc-csirt.policia.gov.co/alertas-tips');
  assert.equal(warning.edition, '2026-10-21');
  assert.equal(warning.section, 'software');
  assert.equal(warning.url, 'https://cc-csirt.policia.gov.co/alertas-tips/2026/alerta');
  const pdf = '<h5><span>13Nov26:&nbsp;</span><a href="https://www.ecucert.gob.ec/wp-content/uploads/Al-2026-060-Notifica-una-brecha.pdf">Aviso oficial</a></h5>';
  const [notice] = ecucertItems(pdf, 'https://www.ecucert.gob.ec/alertas/');
  assert.equal(notice.edition, '2026-11-13');
  assert.equal(notice.section, 'incidentes');
});

test('El archivo conserva filtros y fecha al cambiar el idioma y distingue las regiones', async () => {
  const database = new DatabaseSync(':memory:');
  migrateSQLite(database);
  const DB = sqliteAdapter(database);
  const article = { key: '1', section: 'software', summary: 'Resumen', edition: '2026-12-06', published: '2026-12-06T12:00:00.000Z', priority: 20, label: 'Boletín oficial', identifiers: 'CVE-2026-12345' };
  await saveArticles(DB, 'csirt-salud', [{ ...article, title: 'Aviso regional de ejemplo', url: 'https://csirtsalud.gov.co/aviso.pdf' }], [], now.toISOString());
  await saveArticles(DB, 'github', [{ ...article, title: 'Aviso global de ejemplo', url: 'https://github.com/advisories/GHSA-f00d-f00d-f00d' }], [], now.toISOString());
  const app = createApp({ stylesheet: '' });
  const request = new Request('https://diario.test/archivo?region=co&fecha=2026-12-06&seccion=software&q=CVE-2026-12345&lang=en');
  const response = await app(request, { DB }, { now });
  assert.equal(response.headers.get('content-language'), 'en');
  assert.match(response.headers.get('set-cookie'), /diario_lang=en/);
  const body = await response.text();
  assert.match(body, /<html lang="en">/);
  assert.match(body, /Switch to Spanish/);
  assert.match(body, /name="region" value="co"/);
  assert.match(body, /name="fecha" value="2026-12-06"/);
  assert.match(body, /Aviso regional de ejemplo/);
  assert.match(body, /Remove filter · Colombia/);
  assert.match(body, /1 publication/);
  assert.doesNotMatch(body, /Aviso global de ejemplo/);
  const remembered = await app(new Request('https://diario.test/', { headers: { cookie: 'diario_lang=en' } }), { DB }, { now });
  assert.match(await remembered.text(), /Daily edition/);
  database.close();
});

test('Las fuentes de Chile, Argentina y México publican enlaces fechados y deduplicables', () => {
  const row = '<tr><td data-label="Fecha"><time datetime="2026-11-18T00:00:00-0300"></time></td><td data-label="URL Entidad">https://example.org/</td><td data-label="Tipo">Créditos fraudulentos</td><td data-label="Nombre entidad">Ejemplo</td><td data-label="Comunicados"><a href="/portal/prensa/625/w4-article-115043.html">Comunicado</a></td></tr>';
  const chile = cmfItems(`<div id="alertas">${row}${row}</div><div id="advertencias">${row}</div>`);
  assert.equal(chile.length, 1);
  assert.equal(chile[0].edition, '2026-11-18');
  assert.doesNotMatch(chile[0].url, /example\.org/);
  assert.match(chile[0].summary, /con 1 entidad/);

  const arg = '<meta property="article:published_time" content="2026-09-08T17:47:02-03:00"><a href="https://www.argentina.gob.ar/sites/default/files/informe.pdf" aria-label="Descargar archivo: Informe anual de incidentes de seguridad 2025">Informe</a>';
  const report = certArReport(arg, 'https://www.argentina.gob.ar/ciberseguridad/certar/informes/2025');
  assert.equal(report.edition, '2026-09-08');
  assert.equal(report.label, 'Informe de incidentes');

  const mx = String.raw`<article>\n <time date=\"2026-09-04 17:26:00\">04 de septiembre<\/time>\n <h2>Aviso de fraude digital<\/h2>\n <a href=\"/gncertmx/articulos/aviso?idiom=es\">Leer<\/a><\/article><a rel=\"next\">Siguiente<\/a>`;
  const result = certMxItems(mx);
  assert.equal(result.items[0].edition, '2026-09-04');
  assert.equal(result.items[0].url, 'https://www.gob.mx/gncertmx/articulos/aviso');
  assert.equal(result.hasNext, true);
});

test('Las fichas distinguen alcance y medidas, y conservan los rangos oficiales', () => {
  const item = githubItem({ ghsa_id: 'GHSA-f00d-f00d-f00d', html_url: 'https://github.com/advisories/GHSA-f00d-f00d-f00d',
    summary: 'Aviso de ejemplo', published_at: now.toISOString(), vulnerabilities: [
      { package: { ecosystem: 'npm', name: 'ejemplo' }, vulnerable_version_range: '>= 1.0, < 1.2', first_patched_version: '1.2.0' },
      { package: { ecosystem: 'npm', name: 'ejemplo' }, vulnerable_version_range: '>= 2.0, < 2.1', first_patched_version: '2.1.0' },
    ] });
  assert.match(item.brief.affected, />= 1\.0, < 1\.2/);
  assert.match(item.brief.affected, />= 2\.0, < 2\.1/);
  assert.match(item.brief.action, /ejemplo 1\.2\.0; ejemplo 2\.1\.0/);
  const publicBrief = extractAdvisoryBrief('Aviso', 'La vulnerabilidad afecta a Example Product. Se recomienda aplicar la actualización oficial.');
  assert.equal(publicBrief.affected, 'Example Product');
  assert.match(publicBrief.action, /actualización oficial/);
  const filingBrief = incidentFilingBrief('<h2>Item 1.05. Material Cybersecurity Incidents.</h2><p>Example detected unauthorized access to its billing systems.</p><p>Example notified authorities.</p><h2>Item 9.01</h2>', 'Example');
  assert.match(filingBrief.happened, /unauthorized access/);
  assert.match(filingBrief.affected, /billing systems/);
  assert.equal(filingBrief.action, undefined);
  const old = articleBrief({ source: 'github', title: 'Aviso', summary: 'Paquetes afectados: ejemplo.com/uno. Versión corregida indicada: 1.2.3.' });
  assert.equal(old.affected, 'ejemplo.com/uno');
  assert.match(old.action, /1\.2\.3/);
  const kev = kevAction('Apply mitigations in accordance with vendor instructions, follow BOD 26-04 and Forensics Triage Requirements, or discontinue use if mitigations are unavailable.');
  assert.match(kev.action, /mitigaciones del fabricante.*BOD 26-04.*triaje forense.*Dejar de usar/);
  assert.equal(kev.actionLanguage, 'es');
  const cert = certMxBrief('Aviso de malware que afecta la plataforma WhatsApp Web',
    '<div class="article-body"><p>La Guardia Nacional advirtió de una campaña que distribuye archivos maliciosos.</p><ul><li>Evita abrir archivos que no esperabas.</li><li>Desconf&iacute;a de mensajes urgentes.</li></ul></div>');
  assert.match(cert.affected, /WhatsApp Web/);
  assert.match(cert.action, /Evita abrir.*Desconfía/);
});

test('La migración conserva archivos previos y el índice estático aplica la consulta', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(readFileSync('drizzle/0000_diario.sql', 'utf8'));
  database.prepare(`INSERT INTO articles (id, source, section, title, summary, url, edition, published, priority, identifiers, revised)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run('anterior', 'csirt-salud', 'software', 'Ejemplo regional', 'Resumen anterior',
      'https://csirtsalud.gov.co/boletines/', '2026-12-06', now.toISOString(), 30, 'CVE-2026-12345', now.toISOString());
  migrateSQLite(database);
  migrateSQLite(database);
  const records = database.prepare('SELECT * FROM articles').all();
  assert.equal(records[0].summary, 'Resumen anterior');
  assert.equal(records[0].brief, null);
  const filters = { q: 'CVE-2026-12345', asOf: '2026-12-08', date: '2026-12-06', sourceIds: ['csirt-salud'] };
  assert.equal(filterPublicArchive(records, filters, 1).total, 1);
  assert.equal(filterPublicArchive(records, { ...filters, sourceIds: ['github'] }, 1).total, 0);
  database.close();
});

test('Las interacciones distinguen el lado de entrada del puntero', () => {
  const element = { getBoundingClientRect: () => ({ left: 100, top: 50, width: 240, height: 48 }) };
  assert.equal(edgeFromPointer(element, { clientX: 101, clientY: 73 }).origin, 'left center');
  assert.equal(edgeFromPointer(element, { clientX: 338, clientY: 74 }).origin, 'right center');
  assert.equal(edgeFromPointer(element, { clientX: 220, clientY: 51 }).origin, 'center top');
  assert.equal(edgeFromPointer(element, { clientX: 220, clientY: 97 }).origin, 'center bottom');
});

const edgar = sources.find(source => source.id === 'sec');
const filing = {
  _id: '0000000123-26-000001:notice.htm',
  _source: { items: ['1.05'], file_type: '8-K', file_date: '2026-12-07', ciks: ['123'],
    adsh: '0000000123-26-000001', display_names: ['Example Inc.'] },
};

test('EDGAR reintenta un HTTP 500 y conserva solo los avisos del apartado 1.05', async () => {
  let calls = 0;
  const items = await edgar.load({ now, floor: '2026-12-01', get: async url => {
    if (typeof url === 'string') return new Response('');
    if (++calls === 1) throw Object.assign(new Error('HTTP 500'), { status: 500 });
    const hits = url.searchParams.get('forms') === '8-K'
      ? [filing, { ...filing, _source: { ...filing._source, items: ['5.03'] } }] : [];
    return Response.json({ hits: { hits } });
  } });
  assert.equal(calls, 3);
  assert.deepEqual(items.map(item => item.key), [filing._source.adsh]);
});

test('EDGAR conserva la cobertura parcial y distingue una caída total', async () => {
  const blocked = () => { throw Object.assign(new Error('HTTP 403'), { status: 403 }); };
  const result = await edgar.load({ now, floor: '2026-12-01', get: async url => {
    if (typeof url === 'string') return new Response('');
    if (url.searchParams.get('forms') === '8-K/A') blocked();
    return Response.json({ hits: { hits: [filing] } });
  } });
  assert.equal(result.entries.length, 1);
  assert.match(result.warning, /EDGAR parcial.*8-K\/A: HTTP 403/);
  await assert.rejects(edgar.load({ now, floor: '2026-12-01', get: blocked }), /EDGAR.*HTTP 403/);
});
