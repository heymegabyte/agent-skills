import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const rule = readFileSync(new URL('../rules/openspec-operating-contract.md', import.meta.url), 'utf8');

test('bootstrap carries ownership through all four planning artifacts', () => {
  assert.equal(rule.match(/^openspec init --tools claude,codex,gemini,opencode,agents$/gm)?.length, 1);
  const examples = [...rule.matchAll(/^```yaml\nrules:\n([\s\S]*?)^```$/gm)];
  assert.equal(examples.length, 1);
  for (const artifact of ['proposal', 'specs', 'design', 'tasks']) {
    const rows = examples[0][1].match(new RegExp('^  ' + artifact + ': .*owner.*$', 'gm'));
    assert.equal(rows?.length, 1, artifact);
  }
  assert.match(rule, /openspec update --dry-run --json/);
  assert.match(rule, /preserve existing/i);
});
