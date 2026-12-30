import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const read = path => readFileSync(resolve(import.meta.dirname, '..', path), 'utf8');
const contract = read('AGENTS.md').split('\n').find(line => line.startsWith('**Paperclip and LiteLLM.**')).split(' See `docs/')[0];

test('every supported client starts with the same issue and workload constraints', () => {
  const dirs = JSON.parse(read('.claude-plugin/plugin.json')).skills;
  assert.equal(new Set(dirs).size, 58);
  assert.ok(contract.includes('[openspec:<repo>:<change>#<task>]'));
  assert.ok(contract.includes('local-only'));
  for (const path of [...dirs.map(dir => dir + '/SKILL.md'), 'CLAUDE.md', 'GEMINI.md', 'CODEX.md']) {
    const source = read(path);
    assert.equal(source.split(contract).length, 2, path);
    assert.ok(source.indexOf(contract) < 4000, path);
  }
});
