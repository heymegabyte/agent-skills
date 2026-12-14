import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { chromium } = createRequire(resolve('package.json'))('playwright-core');
const guide = readFileSync(new URL('../06-build-and-slice-loop/easter-eggs.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];

test('motion preference, resize, pause and frame cleanup', { timeout: 50000 }, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(3000);
  await page.setContent('<button id="start">Stars</button><dialog aria-label="Stars" style="width:80vw">' +
    '<canvas style="display:block;width:100%;height:60dvh" aria-hidden="true"></canvas>' +
    '<button id="pause">Pause</button><button id="exit">Close</button></dialog>');
  await page.evaluate(async source => {
    const { show } = await import('data:text/javascript,' + encodeURIComponent(source));
    const get = sel => document.querySelector(sel);
    const ctx = get('canvas').getContext('2d');
    const fill = ctx.fillRect.bind(ctx);
    window.draws = 0;
    ctx.fillRect = (...args) => { window.draws++; fill(...args); };
    get('#start').onclick = () => {
      window.dispose = show({ dialog: get('dialog'), canvas: get('canvas'),
        pause: get('#pause'), close: get('#exit') });
    };
  }, code);
  const start = page.locator('#start');
  const pause = page.locator('#pause');
  const canvas = page.locator('canvas');
  const draws = () => page.evaluate(() => window.draws);
  const still = async () => {
    const before = await draws();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await draws(), before);
  };
  await start.click();
  await page.waitForFunction(() => window.draws >= 2);
  assert.equal(await pause.isVisible(), false);
  await still();
  const oldWidth = await canvas.evaluate(el => el.width);
  await page.setViewportSize({ width: 1000, height: 780 });
  await page.waitForFunction(width => document.querySelector('canvas').width > width, oldWidth);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(n => window.draws > n + 3, await draws());
  if (process.env.OBSERVE_MOTION === '1') {
    const initial = await draws();
    await new Promise(done => setTimeout(done, 30000));
    assert.ok(await draws() > initial + 30);
  }
  await pause.click();
  assert.equal(await pause.textContent(), 'Resume');
  await still();
  await pause.click();
  await page.waitForFunction(n => window.draws > n + 2, await draws());
  await page.keyboard.press('Escape');
  await still();
  assert.equal(await start.evaluate(el => el === document.activeElement), true);
  for (const target of [canvas, page.locator('#exit')]) {
    await start.click();
    await target.click();
    assert.equal(await page.locator('dialog').isVisible(), false);
    await still();
  }
  await start.click();
  await page.evaluate(() => { window.dispose(); document.querySelector("#start").click(); });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await page.locator("dialog").isVisible(), true);
  await page.evaluate(() => window.dispose());
  await still();
});
