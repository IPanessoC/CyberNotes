import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { browserBundle } from './browser-assets.mjs';

const cover = './assets/portada.jpg';
const [animations, theme] = await Promise.all([
  browserBundle('src/animations/index.js'), browserBundle('src/theme.js', 'iife'),
]);
await build({
  stdin: {
    resolveDir: process.cwd(), sourcefile: 'worker-entry.js',
    contents: `import { createApp } from './src/app.js';
      import stylesheet from './assets/diario.css';
      import favicon from './assets/favicon.png';
      ${existsSync(cover) ? `import cover from '${cover}';` : 'const cover = null;'}
      const app = createApp({ stylesheet, cover, favicon, animations: ${JSON.stringify(animations)}, theme: ${JSON.stringify(theme)} });
      export default { fetch(request, env) { return app(request, env, { hosted: true }); } };`,
  },
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
  outfile: 'dist/server/index.js', loader: { '.css': 'text', '.jpg': 'binary', '.png': 'binary' },
});
