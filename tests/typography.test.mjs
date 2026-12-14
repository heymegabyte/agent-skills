import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const brand = { heading: 'Inter', source: 'extracted' };
function check(t, files, fonts = brand, flat = false) {
  const root = mkdtempSync(join(tmpdir(), 'families-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = flat ? root : join(root, 'dist');
  if (!flat) mkdirSync(out);
  writeFileSync(join(root, '_brand.json'), JSON.stringify({ fonts }));
  for (const [file, text] of Object.entries(files)) writeFileSync(join(out, file), text);
  if (!flat) {
    writeFileSync(join(root, 'unused.css'), 'b{font-family:Inter}');
    symlinkSync(join(root, 'unused.css'), join(out, 'linked.css'));
  }
  return spawnSync(process.execPath, ['15-site-generation/validate-typography.mjs', root], {
    encoding: 'utf8',
  });
}

test('reject unrelated text and longer names in emitted files', (t) => {
  const result = check(t, {
    'a.css': '/*font-family:Inter*/b{font-family:International}i{content:"font-family: Inter"}',
    'a.js': '"font-family:Inter"',
    'a.html': '<!--<style>b{font-family:Inter}</style>--><script>"font-family:Inter"</script>',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /heading.*Inter/);
});

test('missing or invalid names and a missing extracted logo fail', (t) => {
  for (const fonts of [
    {},
    { logo: 'Inter', logo_source: 'extracted' },
    { heading: ' ' },
    { body: 1 },
  ])
    assert.equal(check(t, { 'a.css': '' }, fonts).status, 1);
});

test('parse shorthand, quoted stacks, escaped names and inline styles', (t) => {
  const result = check(
    t,
    {
      'a.html':
        '<style>b{font:italic 16px/2 Open Sans, serif}</style><i style="font-family:&quot;A,B&quot;, sans-serif"></i>',
      'a.css': '@font-face{font-family:I\\6eter;src:url(local.woff2)}',
    },
    { ...brand, heading: 'open sans', body: 'A,B', logo: 'Inter' },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
});

test('read repeated CSS2 requests and legacy imports offline', (t) => {
  const result = check(
    t,
    {
      'a.html':
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400&amp;family=Open%20Sans">',
      'a.css': '@import url("https://fonts.googleapis.com/css?family=Sora|DM+Sans:700");',
    },
    { ...brand, body: 'Open Sans', logo: 'DM Sans' },
    true,
  );
  assert.equal(result.status, 0, result.stderr);
});

test('exclude unrelated URLs and non-stylesheet links', (t) => {
  assert.equal(
    check(t, {
      'a.html': '<link rel="preconnect" href="https://fonts.googleapis.com/css?family=Inter">',
      'a.css': '@import "https://example.org/Inter.css";',
    }).status,
    1,
  );
});

test('distinguish family tokens from unrelated properties and warn on inferred fonts', (t) => {
  const result = check(
    t,
    { 'a.css': ':root{--font-heading: Inter;--label: Sora}' },
    { heading: 'Inter', heading_source: 'extracted', body: 'Sora' },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /body.*Sora/);
  assert.doesNotMatch(result.stdout, /preserved/);
});
