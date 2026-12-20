// Trigger test for the §2/§3 code-context provider routing doctrine
// (adopt-engineering-standards-kit task 2.6). Asserts the canonical structural-tools
// rule routes each provider by task AND carries the "load heavy cross-file providers
// ONLY for cross-file work" hint, so system prompts stay short. Real content-contract
// test — passes now, blocks regression of the routing doctrine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const rule = readFileSync(
  fileURLToPath(new URL('../rules/structural-code-tools-mastery.md', import.meta.url)),
  'utf8',
);

test('routing section exists and is prompt-length conscious', () => {
  assert.match(rule, /## Task → provider routing/, 'missing the task→provider routing section');
  assert.match(rule, /short-prompt discipline/i, 'routing section must state the short-prompt intent');
});

// Scope to the routing section only (the toolbelt section above also mentions
// "code structure" etc., which would collide with a whole-file line search).
const section = (rule.match(/## Task → provider routing[\s\S]*?(?=\n## )/) ?? [''])[0];

test('every code-context provider is routed to its task', () => {
  // Key each bullet by its unique TASK label (left of the arrow); assert the right
  // provider is named on that line. Order-independent, punctuation-robust.
  const bullet = (taskLabel) =>
    section.split('\n').find((l) => new RegExp(taskLabel, 'i').test(l)) ?? '';
  const routes = (taskLabel, providerRe, label) =>
    assert.match(bullet(taskLabel), providerRe, `${label} (bullet: ${JSON.stringify(bullet(taskLabel))})`);

  routes('Plain text', /\brg\b/, 'rg not routed for plain text');
  routes('Text inside documents', /\brga\b/i, 'rga not routed for in-document text');
  routes('Code structure', /ast-grep/i, 'ast-grep not routed for code structure');
  routes('Symbol references', /Serena/i, 'Serena not routed for references/edits');
  routes('Call paths', /codegraph/i, 'codegraph not routed for call-paths/impact');
  routes('Broad sanitized audit', /Repomix/i, 'Repomix not routed for broad audits');
});

test('on-demand ast-grep fallback (no global install) is documented', () => {
  assert.match(
    rule,
    /npx -p @ast-grep\/cli ast-grep/,
    'ast-grep must be invokable on demand (npx -p form), not require a global install',
  );
});

test('absent codegraph is a recorded gap with a fallback, never a blind install', () => {
  assert.match(rule, /codegraph[\s\S]*?(gap|supply-chain|fall back|fallback)/i,
    'codegraph must be framed as a recorded gap with a fallback');
});

test('cross-file-only hint keeps heavy providers out of single-file prompts', () => {
  // The distinctive goal requirement: name CodeGraph/Serena ONLY for cross-file work.
  assert.match(rule, /cross-file-only hint/i, 'missing the explicit cross-file-only hint');
  assert.match(rule, /single-file[^\n]*(needs neither|neither)/i,
    'the hint must say a single-file edit needs neither heavy provider');
});
