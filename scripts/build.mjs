import { build } from 'esbuild';
import { browserBundle } from './browser-assets.mjs';

const [animations, theme, globe] = await Promise.all([
  browserBundle('src/animations/index.js'), browserBundle('src/theme.js', 'iife'), browserBundle('src/animations/globe.js'),
]);
await build({
  stdin: {
    resolveDir: process.cwd(), sourcefile: 'worker-entry.js',
    contents: `import { createApp } from './src/app.js';
      import stylesheet from './assets/diario.css';
      import favicon from './assets/favicon.png';
      const app = createApp({ stylesheet, globe: ${JSON.stringify(globe)}, favicon, animations: ${JSON.stringify(animations)}, theme: ${JSON.stringify(theme)} });
      export default { fetch(request, env) { return app(request, env, { hosted: true }); } };`,
  },
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
  outfile: 'dist/server/index.js', loader: { '.css': 'text', '.png': 'binary' },
});
