import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(
  new URL('../15-site-generation/validate-color-contrast.mjs', import.meta.url),
);
function check(t, css, status) {
  const root = mkdtempSync(join(tmpdir(), 'site-contrast-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  if (css) writeFileSync(join(root, 'screen.css'), css);
  const r = spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
  assert.equal(r.status, status, css + ' ' + r.stdout + r.stderr);
  if (status === 2) assert.match(r.stderr, /incomplete/i);
  if (status === 1) assert.match(r.stderr, /below/);
  if (status === 0) assert.match(r.stdout, /measured/);
}
test('empty and unresolved pairs cannot pass', (t) => {
  for (const css of [
    '',
    '.x{color:red}',
    '.x{color:#000;background:#ffffffe0}',
    '.ok{color:black;background:white}.x{color:var(--unknown);background:#fff}',
    '.x{color:#000;background:linear-gradient(red,blue)}',
    '.x{color:black;background:white;opacity:0.2}',
  ])
    check(t, css, 2);
});
test('normal and large thresholds follow declared sizes', (t) => {
  for (const selector of ['.hero', 'h1', '[data-display]'])
    check(t, selector + '{color:#777;background:#fff;font-size:16px}', 1);
  for (const size of ['24px', '18pt', '14pt;font-weight:bold', '18.67px;font-weight:700'])
    check(t, '.label{color:#777;background:#fff;font-size:' + size + '}', 0);
  check(t, '.label{color:#777;background:white;font-size:18px;font-weight:700}', 1);
});
test('hex and RGB transparency, variables, priority and minified declarations', (t) => {
  for (const color of ['#0004', '#00000040', 'rgb(0 0 0 / 20%)', 'rgba(0,0,0,0.3)', 'transparent'])
    check(t, '.t{color:' + color + ';background:white}', 1);
  check(
    t,
    ':root{--i:var(--dark);--dark:#000}.t{color:var(--i);background:var(--paper, rgb(100% 100% 100%))}',
    0,
  );
  check(t, '/* .bad{color:white;background:white} */ .t{color:#ccc;color:#000;background:#fff}', 0);
  check(t, '.t{color:#ccc !important;color:black;background:white}', 1);
  check(t, '.t{color:#000;background:white;color:#eee}', 1);
  check(t, '.t{color:#000;background:white;background-image:url(test.png)}', 2);
});

test('inherited aliases resolve before child overrides in both directions', (t) => {
  check(
    t,
    ':root{--ink:#aaa;--label:var(--ink)}.t{--ink:black;color:var(--label);background:white}',
    1,
  );
  check(
    t,
    ':root{--ink:black;--label:var(--ink)}.t{--ink:#aaa;color:var(--label);background:white}',
    0,
  );
  check(
    t,
    ':root{--label:var(--missing,#aaa)}.t{--missing:black;color:var(--label);background:white}',
    1,
  );
  check(
    t,
    ':root{--ink:black;--label:var(--ink)}.t{--ink:var(--label);color:var(--ink);background:white}',
    0,
  );
});

test('ambiguous root aliases and cycles cannot supply a passing color', (t) => {
  check(t, ':root{--a:var(--b);--b:var(--a)}.t{--b:black;color:var(--a);background:white}', 2);
  check(t, ':root{--a:black}:root{--a:white}.t{color:var(--a);background:white}', 2);
  check(t, ':root{--a:black}.t{--a:#aaa;--b:var(--a);color:var(--b);background:white}', 1);
});

test('font shorthand resets size and weight with declaration priority', (t) => {
  const checkFont = (font, code, color = '#777') =>
    check(t, `.t{color:${color};background:white;${font}}`, code);
  checkFont('font-size:24px;font:12px sans-serif', 2);
  checkFont('font-size:14pt!important;font-weight:bold;font:12px sans-serif', 2);
  checkFont('font:12px sans-serif!important;font-size:24px', 2);
  checkFont('font-size:24px!important;font:12px sans-serif', 0);
  checkFont('font:12px sans-serif;font-size:24px', 0);
  checkFont('font:24px sans-serif;font-size:12px', 1);
  checkFont('font:24px sans-serif', 1, '#eee');
  checkFont('font:12px sans-serif', 0, 'black');
});
