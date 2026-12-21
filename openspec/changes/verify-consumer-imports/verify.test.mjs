import assert from 'node:assert/strict';
import test from 'node:test';
import { imports, matchesOrigin, packageSymbols, isSource, summarize, verifyCopilot } from './verify.mjs';

test('bind the full GitHub origin before reading a clone', () => {
  for (const url of ['https://github.com/a/tools.git', 'git@github.com:a/tools.git', 'ssh://git@github.com/A/tools']) {
    assert.ok(matchesOrigin(url, 'a/tools'));
    assert.ok(!matchesOrigin(url, 'b/tools'));
  }
  assert.ok(!matchesOrigin('https://example.org/a/tools.git', 'a/tools'));
  assert.ok(!matchesOrigin('https://github.com/fake/a/tools', 'a/tools'));
});

test('nested imports, aliases and type re-exports preserve the original name and path', () => {
  const path = 'apps/app/frontend/src/main.tsx';
  assert.ok(isSource(path));
  for (const excluded of ['test/x.ts', 'app/tests/a.ts', 'x.test.ts', 'dist/index.js', 'a.d.ts', 'vendor/x.ts']) {
    assert.ok(!isSource(excluded));
  }
  const rows = imports(path, [
    '// import { Phantom } from "@theme.tools/ui";',
    'import { Other } from "another";',
    'import { Button as Local, type Props } from "@theme.tools/ui/button";',
    'export type { Props as Renamed } from "@theme.tools/ui";',
    'export { Action as DefaultAction } from "@theme-tools/shared-utils";',
    'export const example = "import { Foo } from \'@theme.tools/ui\'";',
    'import * as widgets from "@theme.tools/widgets";',
    'export * from "@theme.tools/ui";',
    'import { X } from "@themeXtools/ui";',
  ].join('\n'));
  assert.deepEqual(rows.map(r => [r.line, r.kind, r.specifier, r.name, r.typeOnly]), [
    [3, 'import', '@theme.tools/ui/button', 'Button', false],
    [3, 'import', '@theme.tools/ui/button', 'Props', true],
    [4, 'export', '@theme.tools/ui', 'Props', true],
    [5, 'export', '@theme-tools/shared-utils', 'Action', false],
  ]);
  assert.deepEqual(packageSymbols(rows), { '@theme-tools/shared-utils': ['Action'], '@theme.tools/ui': ['Button', 'Props'] });
  assert.throws(() => imports(path, 'import { x, } from "@theme.tools/ui"; const broken = ;'), /parse/);
});

test('provider-only references never inflate consumer counts', () => {
  const rows = imports('x.ts', 'import { A } from "@theme.tools/ui";');
  const summary = summarize([
    { repo: 'heymegabyte/theme.tools', status: 'scanned', rows, files: 1 },
    { repo: 'a/tools', status: 'origin-mismatch' },
    { repo: 'b/tools', status: 'missing' },
  ]);
  assert.equal(summary.consumers, 0);
  assert.equal(summary.pairs, 0);
  assert.equal(summary.mismatched, 1);
  assert.equal(summary.missing, 1);
});

test('a type-only provider cannot satisfy a value re-export', () => {
  const barrel = 'export * from "./gitlink-copilot-actions.ts";';
  const rows = imports('x.ts', 'export { Action } from "@theme.tools/agent-ui";');
  const value = 'export class Action {}';
  assert.deepEqual(verifyCopilot(barrel, value, rows), ['Action']);
  assert.throws(() => verifyCopilot(barrel, 'export interface Action {}', rows), /incompatible/);
  assert.throws(() => verifyCopilot('', value, rows), /barrel/);
  assert.throws(() => verifyCopilot(barrel, value, []), /Missing/);
});
