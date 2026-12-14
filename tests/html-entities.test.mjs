import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

function check(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'entity-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, data] of Object.entries(files)) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
  }
  symlinkSync(root, join(root, 'linked'));
  return spawnSync(process.execPath, ['15-site-generation/validate-html-entities.mjs', root], {
    encoding: 'utf8',
  });
}

test('decode HTML before checking text, alternatives and labels', (t) => {
  const result = check(t, {
    'dist/index.html':
      '<title>A &amp; B</title><p>A &copy; &#169;</p><img alt="You&apos;re here"><code>&amp;amp;</code><script>"&amp;"</script>',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 files/);
});

test('direct export catches named, decimal and hex references left after parsing', (t) => {
  const result = check(t, {
    'blog/a.htm':
      '<p>News &amp;copy;</p>\n<img alt="&amp;#39;">\n<button aria-label="&amp;#x2026;">X</button>',
  });
  assert.equal(result.status, 1);
  for (const [i, value] of ['&copy;', '&#39;', '&#x2026;'].entries()) {
    assert.ok(result.stderr.includes('blog/a.htm:' + (i + 1)), result.stderr);
    assert.ok(result.stderr.includes(value), result.stderr);
  }
});

test('accept JSX text and comments without inspecting generated libraries', (t) => {
  const result = check(t, {
    'src/Page.tsx':
      '/* "&amp;" */ const title: string = "R&D"; export const A=()=> <a title="A &amp; B">A &amp; B</a>',
    'dist/vendor.js': 'const parser={"&amp;":"&"};',
    'public/a.html': '<pre>&amp;apos;</pre>',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('check cooked strings, JSX expressions, templates and double-encoded JSX text', (t) => {
  const result = check(t, {
    'src/a.ts': 'export const names=["Joe&apos;s", "\\u0026mdash;"];',
    'src/b.jsx': 'const C = () => <div>{"&nbsp;"}&amp;ldquo;</div>;',
    'src/c.js': 'export const label = `a &amp; ${item}`',
  });
  assert.equal(result.status, 1);
  for (const value of ['&apos;', '&mdash;', '&nbsp;', '&ldquo;', '&amp;'])
    assert.ok(result.stderr.includes(value), result.stderr);
});

test('empty input and syntax errors cannot pass', (t) => {
  for (const files of [{}, { 'src/a.tsx': 'const title = <x>' }])
    assert.equal(check(t, files).status, 1);
});

test('inspect nested exports even with a public folder and ignore unknown names', (t) => {
  const result = check(t, {
    'public/label.html': '<p>&amp;notable;</p>',
    'archive/detail.html': '<p>&amp;trade;</p>',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /archive\/detail.html/);
  assert.doesNotMatch(result.stderr, /label.html/);
});
