import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const skills = {
  'mcp-estate-control-plane': ['MCP inventory', 'OpenClaw'],
  'openclaw-integration': ['OpenClaw', 'product'],
  'paperclip-operations': ['Paperclip', 'stage verdict'],
  'paperclip-stage-verdict': ['Paperclip', 'active', 'reviewer', 'approver'],
};

const read = id => readFileSync(new URL('../' + id + '/SKILL.md', import.meta.url), 'utf8');

for (const [id, terms] of Object.entries(skills)) {
  test(id + ' names its scope before loading the body', () => {
    const [header] = read(id).split('\n---\n');
    const description = header.match(/^description: (.+)$/m)?.[1];
    assert.ok(description?.includes('Use when '));
    for (const term of terms) assert.ok(description.includes(term), term);
    assert.ok(description.length <= 1024);
  });
}

test('OpenClaw distinguishes status, contract checks, manual dispatch and writes', () => {
  const text = read('openclaw-integration');
  assert.doesNotMatch(text, /GitHub dispatches one loop/);
  assert.match(text, /workflow_dispatch.*explicit one-off/);
  assert.match(text, /status.*fixed company/);
  assert.match(text, /promptfoo-eval.*local telemetry/);
  assert.match(text, /cloudflare-harden.*authorization/);
  assert.match(text, /cloudflare-telemetry-worker.*source.*without deploying/);
});

test('MCP verification distinguishes registration from permission and execution', () => {
  const text = read('mcp-estate-control-plane');
  assert.match(text, /registration.*authorization/);
  assert.match(text, /2026-07-28.*initialization handshake/);
  assert.match(text, /isError.*successful/);
});

test('Paperclip claims and ambiguous decision writes require readback before retries', () => {
  const operations = read('paperclip-operations');
  assert.match(operations, /checkout.*409.*owner/);
  assert.match(operations, /paperclip-stage-verdict\/SKILL\.md/);
  const verdict = read('paperclip-stage-verdict');
  assert.match(verdict, /active stage.*assignment/);
  assert.match(verdict, /timeout.*persisted decision.*retry/i);
  assert.match(verdict, /preserve the review gate/);
});
