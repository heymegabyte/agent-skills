import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const consumer = createRequire(resolve('package.json'));
const { chromium } = consumer('playwright-core');
const guide = readFileSync(new URL('../07-quality-and-verification/chrome-and-browser-workflows.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];
const api = await import('data:text/javascript,' + encodeURIComponent(code));

test('local axe scan and browser events detect defective documents', async t => {
  const { AxeBuilder } = consumer('@axe-core/playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const page = await context.newPage();
  const origin = 'https://example.org/';
  await page.route('**/*', route => {
    const url = route.request().url();
    const broken = url.endsWith('/broken');
    return route.fulfill({ status: url.endsWith('/error') ? 500 : 200, contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Help</title><main><h1>Help</h1>' +
        (broken ? '<button></button><script>console.error("fixture")</script>' : '<button>Return</button>') +
        '</main></html>' });
  });
  const run = path => api.audit(page, origin + path, 'Help', AxeBuilder);
  const good = await run('good');
  api.requireClean(good);
  const broken = await run('broken');
  assert.ok(broken.violations.some(x => x.id === 'button-name'));
  assert.ok(broken.errors.includes('console error'));
  assert.throws(() => api.requireClean(broken));
  await assert.rejects(run('error'), /document/);
});
