import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const consumer = createRequire(resolve('package.json'));
const { chromium } = consumer('playwright-core');
const guide = readFileSync(new URL('../07-quality-and-verification/ui-completeness-sweep.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('a successful click alone cannot pass the details check', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<button>Show details</button><button disabled>Save</button>' +
    '<button aria-disabled="false">Edit</button><section aria-label="Details" hidden>Data</section>');
  await api.exercise(page, 'Save', false, async () => assert.equal(await page.locator('button').nth(1).isDisabled(), true));
  await api.exercise(page, 'Edit', true, async () => assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Edit'));
  await assert.rejects(api.checkDetails(page), /Timeout 3000ms exceeded/);
  await page.evaluate(() => document.querySelector('button').addEventListener('click', () => {
    document.querySelector('section').hidden = false;
  }));
  await api.checkDetails(page);
});
