import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const consumer = createRequire(resolve(process.cwd(), 'package.json'));
const { chromium } = consumer('playwright-core');
const doc = readFileSync(new URL('../06-build-and-slice-loop/internationalization.md', import.meta.url), 'utf8');
const snippets = doc.split('```js\n').slice(1).map(x => x.split('\n```')[0]);
const [model, checks] = await Promise.all(snippets.map(x => import('data:text/javascript,' + encodeURIComponent(x))));

test('reviewed headings, canonical URLs, directions and keyboard navigation', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage({ locale: 'en-US' });
  const routes = model.pages(model.editions, 'en', ['en', 'es', 'ar']);
  const links = routes.map(x => '<a lang="' + x.lang + '" href="' + x.canonical + '">' + x.label + '</a>').join('');
  await page.route('**/*', route => {
    const x = routes.find(r => r.canonical === route.request().url());
    if (!x) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: 'text/html; charset=utf-8',
      body: '<html lang="' + x.lang + '" dir="' + x.dir + '"><head><link rel="canonical" href="' +
        x.canonical + '"></head><body><h1>' + x.title + '</h1>' + links + '</body></html>' });
  });
  for (const [lang, dir, title, slug] of [
    ['en', 'ltr', 'Help', 'help'], ['es', 'ltr', 'Ayuda', 'ayuda'], ['ar', 'rtl', 'مساعدة', 'مساعدة'],
  ]) {
    const url = new URL('/' + lang + '/' + slug, 'https://example.org').href;
    await checks.checkEdition(page, { url, lang, dir, title });
  }
  await page.getByRole('link', { name: 'Español' }).press('Enter');
  await page.waitForURL('https://example.org/es/ayuda', { timeout: 3000 });
  assert.equal(await page.getByRole('heading').innerText(), 'Ayuda');
  await assert.rejects(checks.checkEdition(page, { url: page.url(), lang: 'en' }), /Unexpected language/);
  await assert.rejects(checks.checkEdition(page, {
    url: page.url(), lang: 'es', dir: 'ltr', title: 'Help!',
  }), /Timeout 3000ms exceeded/);
});
