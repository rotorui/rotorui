import { build } from 'esbuild';

export default async function setup(): Promise<void> {
  await build({
    entryPoints: ['e2e/angular-app.ts', 'e2e/components-app.ts', 'e2e/date-app.ts'], outdir: 'test-results',
    bundle: true, format: 'iife', logLevel: 'warning',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },
  });
}
