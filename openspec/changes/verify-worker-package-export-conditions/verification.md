# Worker and browser export verification

## Hosted checks

The [validation job](https://github.com/heymegabyte/agent-skills/actions/runs/46145162146/job/140979505780) and [cross-platform synchronization job](https://github.com/heymegabyte/agent-skills/actions/runs/46145162146/job/140979716264) both succeeded for commit `dd92f1f98ebdd42f993f4aaa0b61c743f8c0aaea`. Five publication jobs were skipped. These results cover the original guidance and generated files.

## Reproduce the resolution check

In a disposable consumer, install the trusted packed candidate under `node_modules/@theme.tools/crawl-research`. Use a fresh Node 24 shell without extra loader or condition flags. This example checks a specific package contract. For another package, use its own expected subpaths and targets.

```bash
set -eu
for mode in browser workerd; do
  node --conditions=browser --conditions="$mode" --input-type=module - "$mode" <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync('node_modules/@theme.tools/crawl-research');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
assert.equal(pkg.name, '@theme.tools/crawl-research');
const pairs = Object.entries(pkg.exports).filter(([, target]) => target?.workerd && target.browser);
assert.equal(pairs.length, 12, 'Reconcile the expected inventory if the package changes');
for (const [key, target] of pairs) {
  const specifier = pkg.name + key.slice(1);
  const expected = process.argv[2] === 'workerd' ? target.import : './dist/server-only-browser-denial.js';
  assert.notEqual(target.import, target.browser, specifier);
  const actual = fileURLToPath(import.meta.resolve(specifier));
  assert.equal(realpathSync(actual), realpathSync(resolve(root, expected)), specifier);
}
JS
done
```

[Conditional exports](https://nodejs.org/api/packages.html#conditional-exports) use manifest key order. Adding conditions to Node is a preliminary check. Record the actual bundler versions and active conditions. Build a Worker that imports a server symbol and calls it, then exercise the emitted Worker in a local runtime. Build a separate browser consumer that imports the denial symbol and verify the server implementation stays out of that bundle.

## Packed consumer result

- At theme.tools `bf40d1227`, importing `ResearchServiceBindingAuthorityError` from the service binding authority subpath failed in the Worker build. Vite selected the denial module.
- The [corrected candidate](https://github.com/heymegabyte/theme.tools/commit/f2dbf40262e8b029370d359aea3a72438b65b8fb) kept the same archive paths. Only the manifest key order changed. Vite 7.3.8 selected the intended targets for all twelve pairs in both configurations.
- Cloudflare Vite plugin 1.70.2 enabled `workerd`, `worker`, `module`, `browser` and the development or production condition. The emitted Worker returned the expected test code in local workerd. The browser build exported the denial marker.
- These local checks apply to the tested candidate. Requalify the new archive before publication. Existing registry versions, deployed applications and other bundlers require their own evidence.
