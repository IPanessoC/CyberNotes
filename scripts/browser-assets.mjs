import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

export async function browserBundle(path, format = 'esm') {
  const entry = fileURLToPath(new URL(path, new URL('../', import.meta.url)));
  const result = await build({ entryPoints: [entry], bundle: true, write: false, minify: true,
    format, platform: 'browser', target: 'es2022', legalComments: 'inline' });
  return result.outputFiles[0].text;
}
