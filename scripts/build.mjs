import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const run = (script, ...args) => execFileSync(process.execPath, [script, ...args], { stdio: 'inherit' });
for (const name of ['inputs', 'angular', 'css']) rmSync(`packages/${name}/dist`, { recursive: true, force: true });

run('node_modules/typescript/bin/tsc', '-p', 'packages/inputs/tsconfig.build.json');
const bundle = 'packages/inputs/dist/bundle.min.js';
await build({
  entryPoints: ['packages/inputs/dist/index.js'], outfile: bundle,
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
  banner: { js: '/*! RotorUI inputs, MIT. Includes Maskito (Apache-2.0), https://github.com/taiga-family/maskito */' },
});
run('node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js', '-p', 'packages/angular/tsconfig.json');

mkdirSync('demo/dist', { recursive: true });
copyFileSync(bundle, 'demo/dist/rotorui-inputs.js');

const css = readFileSync('packages/css/src/rotor.css', 'utf8');
const physical = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[\w-]*\b(left|right|width|height|top|bottom)\b(?=[\w-]*\s*[:;])/g)?.filter((name) => name !== 'line-height');
if (physical?.length) throw new Error(`Use logical properties in rotor.css, not ${physical.join(', ')}`);
mkdirSync('packages/css/dist', { recursive: true });
writeFileSync('packages/css/dist/rotor.css', css);
await build({ entryPoints: ['packages/css/src/rotor.css'], outfile: 'packages/css/dist/rotor.min.css', minify: true });
copyFileSync('packages/css/dist/rotor.min.css', 'demo/dist/rotor.min.css');

for (const [name, file, limit] of [['Inputs', bundle, 10], ['RotorCSS', 'packages/css/dist/rotor.min.css', 5]]) {
  const size = gzipSync(readFileSync(file), { level: 9 }).length;
  console.log(`${name}: ${size} bytes gzipped`);
  if (size > limit * 1024) throw new Error(`${name} is over its ${limit} KB budget.`);
}
