import { refresh } from './ingest.js';
import { getHealth } from './store.js';
import { brand } from './brand.js';

const tools = [
  { name: 'actualizar_edicion', description: 'Consulta las fuentes oficiales del periódico y guarda las publicaciones en el archivo.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'consultar_estado', description: 'Comprueba las últimas lecturas de las fuentes oficiales del periódico.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true } },
];

export async function mcp(request, db) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
  let input;
  try { input = await request.json(); } catch { return new Response(null, { status: 400 }); }
  if (!input || Array.isArray(input) || input.jsonrpc !== '2.0') return new Response(null, { status: 400 });
  if (input.id == null) return new Response(null, { status: 202 });
  const reply = body => Response.json({ jsonrpc: '2.0', id: input.id, ...body }, { headers: { 'cache-control': 'no-store' } });
  const capabilities = { tools: {} };
  if (input.method === 'server/discover') return reply({ result: { supportedVersions: ['2026-07-28'], capabilities } });
  if (input.method === 'initialize') return reply({ result: { protocolVersion: input.params?.protocolVersion ?? '2026-07-28', capabilities, serverInfo: { name: brand, version: '1.0.0' } } });
  if (input.method === 'ping') return reply({ result: {} });
  if (input.method === 'tools/list') return reply({ result: { tools } });
  if (input.method !== 'tools/call') return reply({ error: { code: -32601, message: 'Método desconocido' } });
  const name = input.params?.name;
  if (!tools.some(tool => tool.name === name)) return reply({ error: { code: -32602, message: 'Herramienta desconocida' } });
  try {
    const data = name === 'actualizar_edicion' ? await refresh(db) : await getHealth(db);
    const failed = Array.isArray(data) && data.some(item => item.error);
    return reply({ result: { content: [{ type: 'text', text: JSON.stringify(data) }], ...(failed ? { isError: true } : {}) } });
  } catch (error) {
    console.error('Error guardando la edición', error);
    return reply({ result: { isError: true, content: [{ type: 'text', text: 'Error accediendo al archivo persistente.' }] } });
  }
}
