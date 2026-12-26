import { build } from 'esbuild';

export default async function setup(): Promise<void> {
  await build({
    entryPoints: ['e2e/angular-app.ts'], outfile: 'test-results/angular-app.js',
    bundle: true, format: 'iife', logLevel: 'warning',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },
  });
}
