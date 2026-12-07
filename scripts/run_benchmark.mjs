import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const requireFromFrontend = createRequire(resolve(currentDir, '../frontend/package.json'));
const esbuild = requireFromFrontend('esbuild');

const entryFile = resolve(currentDir, '../tests/benchmark/searchBenchmark.ts');

const result = await esbuild.build({
  entryPoints: [entryFile],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

const code = result.outputFiles[0].text;
const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
await import(dataUrl);
