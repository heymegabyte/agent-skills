// Run from a consumer with Playwright and its Chromium binary installed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('static results agree with Chromium text and accessible names', async (t) => {
  const { chromium } = createRequire(resolve('package.json'))('playwright');
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const dir = mkdtempSync(join(tmpdir(), 'entity-browser-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = fileURLToPath(
    new URL('../15-site-generation/validate-html-entities.mjs', import.meta.url),
  );
  for (const [source, rendered, expected] of [
    ['A &amp; B', 'A & B', 0],
    ['A &amp;amp; B', 'A &amp; B', 1],
    ['&#x2019;', '’', 0],
    ['&amp;#x2019;', '&#x2019;', 1],
  ]) {
    const html = '<p>' + source + '</p><button aria-label="' + source + '">Go</button>';
    await page.setContent(html);
    assert.equal(await page.locator('p').innerText(), rendered);
    assert.equal(await page.getByRole('button', { name: rendered, exact: true }).count(), 1);
    writeFileSync(join(dir, 'index.html'), html);
    const result = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
    assert.equal(result.status, expected, result.stderr);
  }
});
