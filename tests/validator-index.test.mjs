import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const site = fileURLToPath(new URL('../15-site-generation/', import.meta.url));
const index = readFileSync(join(site, 'quality-gates.md'), 'utf8')
  .split('## Universal build validators\n')[1]
  .split('\n## ')[0];

test('every indexed script ships with the guide', () => {
  const commands = new Set(index.match(/[\w-]+\.mjs/g));
  const absent = [...commands].filter((file) => !existsSync(join(site, file)));
  assert.deepEqual(absent, []);
  for (const command of [
    'validate-html-entities.mjs',
    'validate-page-set-completeness.mjs',
    'validate-brand-colors.mjs',
    'validate-assets.mjs',
    'build-image-redirects.mjs',
  ]) {
    assert.ok(commands.has(command), command);
  }
});

test('browser, publishing and editorial evidence remains explicit', () => {
  for (const term of [
    'transcript',
    'enclosure',
    'captions',
    'gallery',
    'lightbox',
    'focus return',
    'Stripe',
    'keyboard',
    'social',
    'hreflang',
    '301',
    'Location',
    '404',
    '410',
    'canonical_floor_routes',
    'publication',
    'search',
    'rights',
    'source',
    '300-word',
    '50ch',
  ]) {
    assert.ok(index.includes(term), term);
  }
  assert.doesNotMatch(index, /entity\.literal_in_jsx|routes\.missing_jewel/);
});

test('a fixed page count cannot substitute for a planned route', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'inventory-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = () =>
    spawnSync(process.execPath, [join(site, 'validate-page-set-completeness.mjs'), '--dir', root], {
      encoding: 'utf8',
    });
  const write = (name, value) => writeFileSync(join(root, name + '.json'), JSON.stringify(value));
  const report = () => JSON.parse(readFileSync(join(root, '_route_inventory_gap.json'), 'utf8'));
  assert.equal(run().status, 2);
  write('_org_type', { org_type: 'portfolio' });
  write('_url_inventory', [{ url: '/', classification: 'keep' }]);
  write('_page_set_gap', { canonical_floor_routes: ['/about'] });
  const out = join(root, 'dist');
  mkdirSync(out);
  writeFileSync(join(out, 'index.html'), '<h1>Home</h1>');
  for (let n = 0; n < 11; n++) writeFileSync(join(out, 'work-' + n + '.html'), '<h1>Work</h1>');
  assert.equal(run().status, 1);
  assert.deepEqual(report().missing, ['/about']);
  const count = report().summary.deployed_count;
  rmSync(join(out, 'work-0.html'));
  writeFileSync(join(out, 'about.html'), '<h1>About</h1>');
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(report().summary.deployed_count, count);
  assert.equal(report().pass_fail, 'pass');
});
