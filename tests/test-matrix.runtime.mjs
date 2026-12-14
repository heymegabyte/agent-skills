import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { chromium } = createRequire(resolve(process.cwd(), 'package.json'))('playwright-core');
const guide = readFileSync(new URL('../07-quality-and-verification/testing-matrices.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('image check passes across six viewports and rejects a broken source', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage();
  for (const [width, height] of api.sizes) {
    await page.setViewportSize({ width, height });
    await page.setContent('<img alt="Sample" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22/%3E">');
    await api.checkImages(page);
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight]), [width, height]);
  }
  await page.setContent('<img alt="Missing" src="data:image/png,broken">');
  await assert.rejects(api.checkImages(page), /decode|EncodingError/);
  await page.setContent('<p>Missing</p>');
  await assert.rejects(api.checkImages(page), /Expected images/);
});
