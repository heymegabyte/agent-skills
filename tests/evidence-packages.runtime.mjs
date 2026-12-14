import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { chromium } = createRequire(resolve(process.cwd(), 'package.json'))('playwright-core');
const guide = readFileSync(new URL('../07-quality-and-verification/evidence-collection.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('recording is readable after closure and failure releases the context', async t => {
  const dir = mkdtempSync(resolve(tmpdir(), 'recording-'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(async () => { await browser.close(); rmSync(dir, { recursive: true, force: true }); });
  const { image, path } = await api.record(browser, dir, async page => {
    await page.setContent('<h1>Fixture</h1>');
    assert.equal(await page.getByRole('heading').textContent(), 'Fixture');
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  });
  assert.equal(image.subarray(1, 4).toString(), 'PNG');
  assert.equal(readFileSync(path).subarray(0, 4).toString('hex'), '1a45dfa3');
  await assert.rejects(api.record(browser, dir, async () => { throw Error('stop'); }), /stop/);
  assert.equal(browser.contexts().length, 0);
});
