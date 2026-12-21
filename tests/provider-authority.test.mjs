import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function guidance(file) {
  return readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    .split('<!-- EMDASH:POLICY:BEGIN')[0];
}

test('client guidance points to the existing discovery matrix', () => {
  assert.match(guidance('CONVENTIONS.md'), /^## Project instruction discovery$/m);
  assert.match(guidance('CODEX.md'), /AGENTS\.override\.md.*AGENTS\.md/);
  assert.match(guidance('GEMINI.md'), /\/memory show/);
  assert.match(guidance('CLAUDE.md'), /\/memory\b/);
});

for (const file of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CODEX.md']) {
  test(file + ' keeps repository guidance within user and client authority', () => {
    const text = guidance(file);
    assert.doesNotMatch(text, /unrestricted control|never self-restrict|Skill 01 > all|top-level system prompt rule/i);
    assert.match(text, /CONVENTIONS\.md#project-instruction-discovery/);
    assert.match(text, /user authorization and platform constraints/);
    assert.doesNotMatch(text, /Every prompt touching a site/i);
    assert.match(text, /authorized (?:site|release)/i);
  });
}

test('stack defaults agree while retaining existing machine identity contracts', () => {
  const auth = guidance('CONVENTIONS.md').match(/^- \*\*Auth\*\* .+$/m)?.[0];
  assert.ok(auth?.includes('Better Auth') && auth.includes('Clerk M2M'));
  assert.ok(guidance('CLAUDE.md').split('\n').includes(auth));
  for (const file of ['AGENTS.md', 'GEMINI.md', 'CODEX.md']) {
    assert.match(guidance(file), /^CF Workers .*\| Better Auth \|/m);
  }
});
