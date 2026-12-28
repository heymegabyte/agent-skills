import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = '_source_screenshot.png';
const rebuilt = '_rebuild_screenshot.png';
const logo = '_source_logo.png';
const brand = {
  primary: '#FF0000',
  secondary: '#000000',
  color_source: 'logo_vision_extraction',
  confidence: 0.7,
  logo: { original_url: 'https://example.invalid/logo' },
};
const html =
  '<head><meta content="#ff0000" name="theme-color"><link color="#ff0000" href="icon.svg" rel="mask-icon"></head>';
const passing = {
  logo_match: true,
  color_match: 7,
  typography_match: 7,
  hero_structure: 7,
  overall_fidelity: 8,
  missing_elements: [],
  notes: 'Matching colors',
};

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'visual evidence '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (name, data) => writeFileSync(join(dir, name), data);
  put('_brand.json', JSON.stringify(brand));
  put('index.html', html);
  writeFileSync(
    join(dir, 'codex'),
    `#!/usr/bin/env node
const fs = require('node:fs'), args = process.argv.slice(2);
const after = key => args[args.indexOf(key)+1];
const schema = JSON.parse(fs.readFileSync(after('--output-schema')));
if (args[0] !== 'exec' || after('--sandbox') !== 'read-only' || !args.includes('forced_login_method="chatgpt"')
 || process.env.OPENAI_API_KEY || !schema.required.includes('logo_match')
 || args.filter(x=>x==='--image').length!==2) process.exit(3);
fs.writeFileSync(after('--output-last-message'), process.env.FAKE_RESPONSE);
`,
    { mode: 0o700 },
  );
  function png(name, pixels = [255, 0, 0, 255]) {
    put(name, PNG.sync.write({ data: Buffer.from(pixels), width: pixels.length / 4, height: 1 }));
  }
  function run(script, response = passing) {
    const env = {
      ...process.env,
      PATH: dir + ':' + process.env.PATH,
      FAKE_RESPONSE: JSON.stringify(response),
    };
    delete env.OPENAI_API_KEY;
    return spawnSync(
      process.execPath,
      [join(root, '15-site-generation', 'validate-' + script + '.mjs'), dir],
      { env, encoding: 'utf8', timeout: 15000 },
    );
  }
  return {
    put,
    png,
    colors: () => run('brand-colors'),
    compare: (response) => run('source-fidelity', response),
  };
}

test('source review requires both PNGs, equal dimensions and a complete live verdict', (t) => {
  const { put, png, compare } = fixture(t);
  assert.equal(compare().status, 1);
  png(source);
  assert.equal(compare().status, 1);
  put(rebuilt, 'no image');
  assert.equal(compare().status, 1);
  png(rebuilt, [0, 0, 0, 255, 0, 0, 0, 255]);
  assert.equal(compare().status, 1);
  png(rebuilt);
  const good = compare();
  assert.equal(good.status, 0, good.stderr);
  assert.deepEqual(JSON.parse(good.stdout), passing);
  put('.source-fidelity-cache.json', JSON.stringify(passing));
  for (const patch of [
    { logo_match: false },
    { color_match: '9' },
    { hero_structure: 11 },
    { typography_match: 6 },
    { overall_fidelity: 7 },
    { notes: '' },
    { missing_elements: ['Navigation'] },
    { extra: 1 },
    { color_match: null },
  ]) {
    assert.equal(compare({ ...passing, ...patch }).status, 1, JSON.stringify(patch));
  }
});

test('pixel review ignores transparent pixels and rejects unsupported or missing evidence', (t) => {
  const { put, png, colors } = fixture(t);
  put('index.html', '<head><meta name="theme-color" content="#ff0000"></head>');
  assert.equal(colors().status, 1);
  put('index.html', html);
  png(logo, [0, 0, 255, 0, 255, 0, 0, 255]);
  const good = colors();
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /ΔE00=0/);
  for (const pixels of [
    [0, 0, 255, 255],
    [255, 0, 0, 0],
  ]) {
    png(logo, pixels);
    assert.equal(colors().status, 1);
  }
  png(logo);
  put('_brand.json', JSON.stringify({ ...brand, source_primary: '#ff0101' }));
  assert.equal(colors().status, 0);
  for (const patch of [
    { confidence: '1' },
    { confidence: 1.1 },
    { source_primary: '#111111' },
    { color_source: 'industry_default' },
  ]) {
    put('_brand.json', JSON.stringify({ ...brand, ...patch }));
    assert.equal(colors().status, 1);
  }
});

test('brand metadata must match across the head, excluding comments and template examples', (t) => {
  const { put, png, colors } = fixture(t);
  png(logo);
  for (const bad of [
    '<!--' + html + '-->',
    '<template>' + html + '</template>',
    html.replace('color="#ff', 'color="#00'),
    html.replace('</head>', '<meta name="theme-color" content="#000000"></head>'),
    '<body>' + html.slice(6),
  ]) {
    put('index.html', bad);
    assert.equal(colors().status, 1, bad);
  }
});

test('active guides do not assign text review to image generation models', () => {
  const stale =
    /\bgpt[ -]image[ -]2(?:\.\d+)?[ -]+(?:vision|judge|critiques?|scores?|analy[sz]es)\b/i;
  assert.ok(stale.test('GPT Image 2 vision'));
  assert.ok(stale.test('gpt-image-2 scores the UI'));
  assert.ok(!stale.test('GPT Image 2 generates art'));
  const files = ['README.md'];
  for (const dir of readdirSync(root).filter((name) =>
    /^(?:\d\d-|(?:agents|reference|rules|commands)$)/.test(name),
  )) {
    for (const name of readdirSync(join(root, dir), { recursive: true })) {
      if (name.endsWith('.md')) files.push(join(dir, name));
    }
  }
  assert.deepEqual(
    files.filter((file) => stale.test(readFileSync(join(root, file), 'utf8'))),
    [],
  );
});

test('dominant clusters use opacity and stop at the three highest weights', async () => {
  const { dominantColors } = await import('../15-site-generation/_visual-evidence.mjs');
  const data = [255, 0, 0, 1, 255, 0, 0, 1, 0, 0, 255, 255, 0, 255, 0, 200, 255, 255, 255, 100];
  assert.deepEqual(
    dominantColors({ data }).map(({ r, g, b }) => [r, g, b]),
    [
      [0, 0, 1],
      [0, 1, 0],
      [1, 1, 1],
    ],
  );
});
