import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

const { chromium } = createRequire(resolve('package.json'))('playwright-core');
const guide = readFileSync(new URL('../06-build-and-slice-loop/keyboard-shortcuts-and-command-palette.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1].split('\n```')[0];

test('command selection, focus, composition, dismiss and remount', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  await page.setContent('<button id="start">Commands</button><input id="edit"><dialog aria-label="Commands">' +
    '<input aria-label="Search" autofocus><ul role="listbox" id="choices" aria-label="Choices"></ul>' +
    '<p role="status"></p><button>Close</button></dialog>');
  await page.evaluate(async source => {
    const { bind } = await import('data:text/javascript,' + encodeURIComponent(source));
    window.log = [];
    const get = sel => document.querySelector(sel);
    window.mount = () => bind({ trigger: get('#start'), dialog: get('dialog'), input: get('dialog input'),
      list: get('ul'), status: get('p'), close: get('dialog button') },
      ['Home','Help','Settings'].map(label => ({ id: label, label, run: () => window.log.push(label) })));
    window.dispose = window.mount();
  }, code);
  const input = page.getByRole('combobox');
  const press = key => page.keyboard.press(key);
  const modal = page.locator('dialog');
  const start = page.locator('#start');
  await page.locator('#edit').focus();
  await press('Control+k');
  assert.equal(await modal.isVisible(), false);
  await start.focus();
  await press('Meta+k');
  assert.equal(await input.evaluate(el => el === document.activeElement), true);
  await input.fill('he');
  await press('Control+k');
  assert.deepEqual(await input.evaluate(el => [el.selectionStart, el.selectionEnd]), [0, 2]);
  await input.fill('h');
  await press('ArrowDown');
  assert.equal(await input.getAttribute('aria-activedescendant'), 'choices-option-1');
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await press('Enter');
  assert.deepEqual(await page.evaluate(() => window.log), ['Help']);
  assert.equal(await start.evaluate(el => el === document.activeElement), true);
  await start.click();
  await input.fill('missing');
  await press('Enter');
  assert.equal(await input.getAttribute('aria-activedescendant'), null);
  assert.equal(await page.getByRole('status').textContent(), 'No matching commands');
  await press('Escape');
  assert.equal(await start.evaluate(el => el === document.activeElement), true);
  await page.evaluate(() => { window.dispose(); window.dispose = window.mount(); });
  await press('Control+k');
  await page.getByRole('option', { name: 'Settings' }).click();
  assert.deepEqual(await page.evaluate(() => window.log), ['Help', 'Settings']);
  await page.evaluate(() => window.dispose());
  await press('Control+k');
  assert.equal(await modal.isVisible(), false);
});
