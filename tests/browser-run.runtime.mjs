import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const consumer = createRequire(resolve(process.cwd(), 'package.json'));
const { default: puppeteer } = await import(consumer.resolve('puppeteer-core'));
const doc = readFileSync(new URL('../05-architecture-and-stack/cf-browser-rendering.md', import.meta.url), 'utf8');
const code = doc.split('```js\n')[2].split('\n```')[0];
const { capture } = await import('data:text/javascript,' + encodeURIComponent(code));

test('local Chromium captures a fixture and releases each browser', async () => {
  for (const status of [200, 404]) {
    const browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN, headless: 'shell' });
    try {
      const run = capture(async () => ({
        close: () => browser.close(),
        async newPage() {
          const page = await browser.newPage();
          await page.setRequestInterception(true);
          page.on('request', request => request.respond({
            status, contentType: 'text/html', body: '<h1>Local fixture</h1>',
          }));
          return page;
        },
      }), {});
      if (status === 200) {
        const { image, document, heading } = await run;
        assert.equal(heading, 'Local fixture');
        const bytes = Buffer.from(image);
        assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 630]);
        assert.equal(Buffer.from(document).subarray(0, 5).toString(), '%PDF-');
      } else await assert.rejects(run, /http/);
      assert.equal(browser.connected, false);
    } finally {
      if (browser.connected) await browser.close();
    }
  }
});
