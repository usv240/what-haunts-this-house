// Bundles the haunted-records MCP server into the power, so the power runs with Node.js alone (spec 05 design section 5).
// Usage: node packages/mcp/build.ts [--check]. With --check, it fails if the committed bundle differs from a fresh build.
import { readFileSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const out = fileURLToPath(new URL('../../powers/haunted-records/server/haunted-records-mcp.mjs', import.meta.url));
const check = process.argv.includes('--check');
const before = check && existsSync(out) ? readFileSync(out, 'utf8') : null;

const banner =
  '// The haunted-records MCP server, bundled from packages/mcp by `npm run build:mcp`. Apache-2.0.\n' +
  '// Source: https://github.com/usv240/what-haunts-this-house/tree/main/packages/mcp';

if (!check) rmSync(out, { force: true });
const result = await build({
  input: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
  platform: 'node',
  write: !check,
  output: { file: out, format: 'esm', sourcemap: false, codeSplitting: false, banner },
});
if (check) {
  const fresh = result.output[0].code;
  if (before !== fresh) {
    console.error('powers/haunted-records/server/haunted-records-mcp.mjs is not the build of packages/mcp. Run npm run build:mcp and commit it.');
    process.exit(1);
  }
  console.log('The MCP bundle in the power matches packages/mcp.');
} else {
  console.log('Built powers/haunted-records/server/haunted-records-mcp.mjs');
}
