import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '../openspec');

// Check visible prose without requiring the OpenSpec CLI in an offline checkout.
function initialPurpose(source) {
  let fence;
  const prose = [];
  for (const line of source.replace(/<!--[\s\S]*?(?:-->|$)/g, '').split(/\r?\n/)) {
    if (fence) {
      if (fence.test(line)) fence = undefined;
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}\\s*$');
      continue;
    }
    prose.push(line);
  }
  const start = prose.findIndex(line => /^##\s+Purpose\s*$/i.test(line));
  if (start < 0) return '';
  const body = [];
  for (const line of prose.slice(start + 1)) {
    if (/^##\s/.test(line)) break;
    if (/^#\s/.test(line)) return '';
    body.push(line.trim());
  }
  const visible = body.join('\n').trim();
  // A capitalized word like Spanish "Todo" is prose unless marked as a placeholder.
  if (/^(?:TBD|TODO)(?![\p{L}\p{N}\p{M}_])/u.test(visible) ||
      /^(?:tbd|todo)(?=[ \t]*(?:$|\n|[:.,;()\[\]{}–—-]))/iu.test(visible)) return '';
  const text = body.join(' ').trim();
  const startMarker = text.indexOf('TBD - created by archiving change ');
  if (startMarker >= 0 && text.includes('. Update Purpose after archive.', startMarker)) return '';
  return text.length >= 50 ? text : '';
}

test('examples, hidden headings and generated placeholders cannot supply a purpose', () => {
  const example = '## Purpose\nPreserve the public contract across supported client installations.';
  for (const source of [
    '<!--\n' + example + '\n-->', '~~~md\n' + example + '\n~~~',
    '## Purpose\n\n```\n' + example + '\n```', '## Purpose\nToo short\n## ADDED Requirements\n' + example,
    '## Purpose\nTBD - created by archiving change example. Update Purpose after archive.',
    example + '\n# Accidental title',
  ]) assert.equal(initialPurpose(source), '');
  assert.equal(initialPurpose('# Title\r\n' + example + '\n## ADDED Requirements'), example.split('\n')[1]);
});

function purposeIssues(baselines, deltas) {
  const purposes = new Map();
  const issues = [];
  for (const [path, source] of deltas) {
    const key = path.split(/[\\/]/).slice(2).join('/');
    if (baselines.has(key)) continue;
    const purpose = initialPurpose(source);
    if (!purpose) issues.push(path + ' needs a descriptive purpose before archive');
    else if (purposes.has(key) && purposes.get(key) !== purpose) issues.push(path + ' conflicts with another initial purpose');
    else purposes.set(key, purpose);
  }
  return issues;
}

test('existing baselines, nested capabilities and competing purposes are distinguished', () => {
  const first = 'changes/first/specs/web/login/spec.md';
  const second = 'changes/second/specs/web/login/spec.md';
  const text = '## Purpose\nHelp returning users sign in to the correct workspace.';
  const deltas = [[first, text], [second, text + ' Different scope.']];
  assert.deepEqual(purposeIssues(new Set(['specs/web/login/spec.md']), [[first, '']]), []);
  assert.deepEqual(purposeIssues(new Set(), [[first, text], [second, text]]), []);
  assert.deepEqual(purposeIssues(new Set(['specs/login/spec.md']), deltas), [
    second + ' conflicts with another initial purpose',
  ]);
});

test('active changes describe each new capability consistently', () => {
  const baselines = new Set(globSync('specs/**/spec.md', { cwd: root }).map(path => path.replaceAll('\\', '/')));
  const paths = globSync('changes/*/specs/**/spec.md', { cwd: root, exclude: ['changes/archive/**'] });
  assert.ok(baselines.size || paths.length, 'No specifications found');
  const deltas = paths.map(path => [path, readFileSync(resolve(root, path), 'utf8')]);
  assert.deepEqual(purposeIssues(baselines, deltas), []);
});

test('authored prose cannot conceal a generated archive placeholder', () => {
  const prose = 'Describe how users can inspect the outcome of a completed operation.';
  const generated = 'TBD - created by archiving change example. Update Purpose after archive.';
  assert.equal(initialPurpose('## Purpose\n' + prose + '\n' + generated), '');
  assert.equal(initialPurpose('## Purpose\n' + prose + '\n~~~\n' + generated + '\n~~~'), prose);
});

test('ordinary words and multilingual sentences are distinct from unfinished markers', () => {
  const prose = 'Todo el equipo puede consultar el historial de cambios del proyecto.';
  for (const text of [prose, 'TODOs are tracked separately from verified changes to the catalog.'])
    assert.equal(initialPurpose('## Purpose\n' + text), text);
  for (const marker of ['TODO', 'TBD', 'todo:', 'Tbd —', 'todo\n'])
    assert.equal(initialPurpose('## Purpose\n' + marker + ' ' + prose), '');
});
