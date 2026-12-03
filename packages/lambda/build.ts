// Bundles the function URL handler into packages/lambda/dist/index.mjs for infra/template.json (spec 04 task 4.3).
// Everything, the AWS SDK included, goes into the one file, so the deployed code does not depend on the
// SDK version in the Lambda runtime.
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
rmSync(dist, { recursive: true, force: true });

await build({
  input: fileURLToPath(new URL('./src/handler.ts', import.meta.url)),
  platform: 'node',
  output: {
    file: `${dist}index.mjs`,
    format: 'esm',
    sourcemap: true,
    // The SDK loads some parts with import(); keep them in the one file.
    codeSplitting: false,
  },
});
console.log('Built packages/lambda/dist/index.mjs');
