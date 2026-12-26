import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const run = (script, ...args) => execFileSync(process.execPath, [script, ...args], { stdio: 'inherit' });
for (const name of ['inputs', 'angular']) rmSync(`packages/${name}/dist`, { recursive: true, force: true });

run('node_modules/typescript/bin/tsc', '-p', 'packages/inputs/tsconfig.build.json');
const bundle = 'packages/inputs/dist/bundle.min.js';
await build({
  entryPoints: ['packages/inputs/dist/index.js'], outfile: bundle,
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
  banner: { js: '/*! MizanUI inputs, MIT. Includes Maskito (Apache-2.0), https://github.com/taiga-family/maskito */' },
});
run('node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js', '-p', 'packages/angular/tsconfig.json');

mkdirSync('demo/dist', { recursive: true });
copyFileSync(bundle, 'demo/dist/mizanui-inputs.js');

const size = gzipSync(readFileSync(bundle), { level: 9 }).length;
console.log(`Bundle: ${size} bytes gzipped`);
if (size > 10_240) throw new Error('The bundle is over its 10 KB budget.');
