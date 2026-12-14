import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../15-site-generation/', import.meta.url));
const guide = readFileSync(join(site, 'research-pipeline.md'), 'utf8');
function example(name) {
  const block = guide.split('### `_' + name + '.json`\n')[1]?.split('\n### ')[0];
  const data = block?.match(/```json\n([\s\S]*?)\n```/);
  assert.ok(data, 'missing example for ' + name);
  return JSON.parse(data[1]);
}

function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'research-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'dist'));
  const set = (name, data) => writeFileSync(join(root, '_' + name + '.json'), JSON.stringify(data));
  const page = (html) => writeFileSync(join(root, 'dist/index.html'), html);
  function run(tool, status) {
    const result = spawnSync(process.execPath, [join(site, 'validate-' + tool + '.mjs'), root], {
      encoding: 'utf8',
    });
    assert.equal(result.status, status, result.stderr + result.stdout);
    return result.stdout + result.stderr;
  }
  return { set, page, run };
}

test('verify the public service area and reject a missing phone', (t) => {
  const { set, page, run } = project(t);
  const research = example('research');
  const business = research.business;
  assert.equal(business.service_area_only, true);
  assert.ok(!business.address && !business.formatted_address);
  set('research', research);
  const identity = '<p>' + business.name + '</p><p>' + business.service_area + '</p>';
  page(identity + '<p>' + business.phone + '</p>');
  assert.match(run('nap-consistency', 0), /Verified public contact/);
  page(identity);
  assert.match(run('nap-consistency', 1), /missing public phone/);
});

test('check the extracted font and approved color examples', (t) => {
  const { set, page, run } = project(t);
  const brand = example('brand');
  set('brand', brand);
  const head = '<head><meta name="theme-color" content="' + brand.primary + '"></head>';
  page(
    head +
      '<p style="font-family:' +
      brand.fonts.heading +
      '">Heading</p><p style="font-family:' +
      brand.fonts.body +
      '">Body</p>',
  );
  run('brand-colors', 0);
  run('typography', 0);
  page(head.replace(brand.primary, '#FFFFFF'));
  assert.match(run('brand-colors', 1), /theme-color/);
  assert.match(run('typography', 1), /Missing heading/);
});

test('check the cited source and reject a mismatched year', (t) => {
  const { set, page, run } = project(t);
  const refs = example('citations');
  const ref = refs['ref-1'];
  set('citations', refs);
  page(
    '<p><a href="#ref-1">(Bray, 2017)</a></p><ol id="references"><li id="ref-1">' +
      ref.apa_formatted +
      '</li></ol>',
  );
  assert.match(run('citations', 0), /1 unique inline cites/);
  ref.year++;
  set('citations', refs);
  assert.match(run('citations', 1), /mismatched/);
});

test('compare distinct retained and planned paths with overlap', async () => {
  const code = guide.match(/```js\n([\s\S]*?)\n```/);
  assert.ok(code);
  const { pageGap } = await import('data:text/javascript,' + encodeURIComponent(code[1]));
  const plan = pageGap(['/', '/archive', '/archive'], ['/', '/contact', '/contact']);
  assert.deepEqual(plan.missing_routes, ['/contact']);
  assert.deepEqual(plan.extra_routes, ['/archive']);
  assert.deepEqual(plan.planned_routes, ['/', '/archive', '/contact']);
});

test('all examples parse and validation commands ship with the catalog', () => {
  for (const [, block] of guide.matchAll(/```json\n([\s\S]*?)\n```/g)) JSON.parse(block);
  for (const [file] of guide.matchAll(/validate-[\w-]+\.m?js/g)) readFileSync(join(site, file));
  assert.doesNotMatch(guide, /findplacefromtext|no extra API cost|hreflang-only stubs|10\.xxxx/i);
  for (const item of [
    'places:searchText',
    'X-Goog-FieldMask',
    'has_bilingual_staff',
    'canonical_floor_routes',
    'full_route_alt',
    '_pdf_facts.json',
    '_url_inventory.json',
  ])
    assert.ok(guide.includes(item), item);
});
