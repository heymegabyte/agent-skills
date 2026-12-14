import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const consumer = createRequire(resolve(process.cwd(), 'package.json'));
const { chromium } = consumer('playwright-core');
const doc = readFileSync(new URL('../06-build-and-slice-loop/empty-states-and-loading.md', import.meta.url), 'utf8');
const snippets = doc.split('```js\n').slice(1).map(x => x.split('\n```')[0]);
const [model, checks] = await Promise.all(snippets.map(x => import('data:text/javascript,' + encodeURIComponent(x))));

test('empty posts require an action even when loading succeeds', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.setContent('<p role="status"></p><section aria-label="Posts"></section>');
  await page.addStyleTag({ content: doc.split('```css\n')[1].split('\n```')[0] });
  let rendered = Promise.resolve();
  const reader = model.listReader(view => {
    rendered = rendered.then(() => page.evaluate(state => {
      const region = document.querySelector('section');
      region.setAttribute('aria-busy', String(state.busy));
      document.querySelector('p').textContent = state.message;
      region.replaceChildren();
      region.className = '';
      if (state.action) {
        const button = document.createElement('button');
        button.textContent = state.action;
        region.append(button);
      } else region.className = 'posts-placeholder';
    }, view));
  });
  const data = Promise.withResolvers();
  const pending = reader.load(() => data.promise);
  await rendered;
  assert.equal(await page.locator('section').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await checks.checkList(page, async () => {
    data.resolve([]);
    await pending;
    await rendered;
  });
  await page.getByRole('button').focus();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Create post');
  const again = Promise.withResolvers();
  const next = reader.load(() => again.promise);
  await rendered;
  await assert.rejects(checks.checkList(page, async () => {
    again.resolve([]);
    await next;
    await rendered;
    await page.getByRole('button').evaluate(el => el.remove());
  }), /Timeout 3000ms exceeded/);
});
