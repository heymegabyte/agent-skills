import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const consumer = createRequire(resolve('package.json'));
const guide = readFileSync(new URL('../07-quality-and-verification/e2e-accumulation.md', import.meta.url), 'utf8');
const [reporter, config] = guide.split('```js\n').slice(1).map(x => x.split('\n```')[0]);

test('Playwright runs the extracted reporter on complete and filtered project sets', t => {
  const root = mkdtempSync(resolve('matrix-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, data) => writeFileSync(resolve(root, file), data);
  put('coverage.mjs', reporter);
  put('playwright.config.mjs', config);
  mkdirSync(resolve(root, 'e2e/journeys'), { recursive: true });
  put('e2e/journeys/e2e.spec.mjs', `import { test, expect } from '@playwright/test';
    for (const title of ['save','empty','retry']) test(title, async ({}, info) => {
      expect(['desktop','mobile']).toContain(info.project.name);
    });`);
  const run = (...args) => spawnSync(process.execPath, [consumer.resolve('@playwright/test/cli'), 'test', ...args],
    { cwd: root, encoding: 'utf8', timeout: 45000, env: { ...process.env, NO_COLOR: '1' } });
  const complete = run();
  assert.equal(complete.status, 0, complete.stdout + complete.stderr);
  assert.match(complete.stdout, /6 passed/);
  const partial = run('--project=desktop');
  assert.equal(partial.status, 1, partial.stdout + partial.stderr);
  assert.match(partial.stderr + partial.stdout, /Missing case.*mobile/);
});
