// node scripts/version.mjs 0.2.0           sets the version of every package
// node scripts/version.mjs --check v0.2.0  fails unless every package has that version
import { readFileSync, writeFileSync } from 'node:fs';

const check = process.argv[2] === '--check';
const version = (check ? process.argv[3] : process.argv[2])?.replace(/^v/, '');
if (!/^\d+\.\d+\.\d+(-[0-9a-z.]+)?$/.test(version ?? '')) throw new Error('Give a version such as 0.2.0 or 0.2.0-beta.1');

for (const name of ['inputs', 'angular', 'css']) {
  const file = `packages/${name}/package.json`;
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const own = '@rotorui/inputs';
  if (check) {
    if (pkg.version !== version) throw new Error(`${file} is ${pkg.version}, not ${version}`);
    if (name === 'angular' && pkg.dependencies[own] !== version) throw new Error(`${file} needs ${own} ${pkg.dependencies[own]}, not ${version}`);
  } else {
    pkg.version = version;
    if (name === 'angular') pkg.dependencies[own] = version;
    writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  }
}
console.log(`${check ? 'Checked' : 'Set'} ${version}`);
