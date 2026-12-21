import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { prose } from '../bin/lib/skill-advisories.mjs';

const rule = readFileSync(new URL('../rules/structural-code-tools-mastery.md', import.meta.url), 'utf8');

// Validate the documented provider choices. No installed tools or live sessions are required.
function checkRouting(markdown) {
  const text = markdown.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  const lines = prose(text.split(/\r?\n/));
  const heading = /^ {0,3}##\s+Task → provider routing\b/;
  const headings = lines.filter(line => heading.test(line));
  assert.equal(headings.length, 1, 'expected one active routing section');
  assert.match(headings[0], /short-prompt discipline/i);
  const rest = lines.slice(lines.indexOf(headings[0]) + 1);
  const end = rest.findIndex(line => /^ {0,3}#{1,2}(?:\s|$)/.test(line));
  const section = end < 0 ? rest : rest.slice(0, end);

  // Task labels may carry a qualifier. Only the first provider after the arrow is primary.
  const bullets = section.map(line => /^ {0,3}[-*+]\s+\*\*([^*]+)\*\*[^→]*→\s*(.*)$/.exec(line)).filter(Boolean);
  function route(label, provider) {
    const matches = bullets.filter(([, task]) => task.split(/\s+\+\s+/)[0] === label);
    assert.equal(matches.length, 1, label + ' needs one active route');
    const target = matches[0][2].replace(/\*\*|`/g, '');
    assert.match(target, provider, label + ' primary provider');
    return target;
  }

  route('Plain text', /^rg\b/);
  route('Text inside documents', /^rga\b/);
  const structure = route('Code structure', /^ast-grep\b/);
  assert.match(structure, /\bnpx -p @ast-grep\/cli ast-grep\b/);
  route('Symbol references', /^Serena\b/i);
  const paths = route('Call paths', /^codegraph\b/i);
  assert.match(paths, /\brecorded gap\b/i);
  assert.match(paths, /\bfall back to ast-grep\b.*\bSerena\b/i);
  const audit = route('Broad sanitized audit', /^scoped Repomix\b/i);
  assert.match(audit, /protect secrets/i);

  const hints = section.filter(line => /^\*\*Cross-file-only hint:/i.test(line));
  assert.equal(hints.length, 1);
  assert.match(hints[0], /CodeGraph\/Serena.*only when.*spans files.*single-file edit needs neither/i);
}

test('the canonical code-context rule names the primary tools and local fallbacks', () => {
  checkRouting(rule);
});

test('a final routing section works with reordered bullets and CRLF', () => {
  const section = rule.slice(rule.indexOf('## Task → provider routing')).split(/\n(?=## )/)[0];
  const bullet = /^- \*\*.*→.*$/gm;
  const bullets = section.match(bullet).reverse();
  const reordered = section.replace(bullet, () => bullets.shift());
  checkRouting(reordered.trimEnd().replace(/\r?\n/g, '\r\n'));
});

test('comments, examples, duplicate routes and incidental mentions cannot satisfy the contract', () => {
  const row = rule.match(/^- \*\*Plain text\*\*.*$/m)[0];
  for (const replacement of [
    '<!-- ' + row + ' -->',
    '~~~md\n' + row + '\n~~~',
    row + '\n' + row,
    row.replace('→', '→ wrong instead of'),
  ]) {
    assert.throws(() => checkRouting(rule.replace(row, replacement)), /Plain text/);
  }
});

test('moving fallback or prompt guidance outside its route breaks validation', () => {
  for (const text of [
    'npx -p @ast-grep/cli ast-grep',
    'recorded gap',
    'fall back to `ast-grep`',
    'protect secrets',
    'single-file edit needs neither',
  ]) {
    const changed = rule.replace(text, 'omitted') + '\n## Elsewhere\n' + text;
    assert.throws(() => checkRouting(changed), assert.AssertionError, text);
  }
});
