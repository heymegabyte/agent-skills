import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const rule = name => read('rules/' + name + '.md');
const reference = read('reference/prompt-cache-strategy.md');
const examples = [...reference.matchAll(/^```json\n([\s\S]+?)\n```$/gm)].map(match => JSON.parse(match[1]));

test('cache illustration separates reusable context from the changing question', () => {
  const [request] = examples;
  const blocks = [...request.system, ...request.messages.flatMap(message => message.content)];
  const markers = blocks.filter(block => block.cache_control).map(block => block.cache_control);
  assert.deepEqual(markers, [{ type: 'ephemeral', ttl: '1h' }, { type: 'ephemeral', ttl: '5m' }]);
  assert.equal(blocks.at(-1).cache_control, undefined);
  assert.equal(request.cache_control, undefined);
  assert.equal(request.tools, undefined);
});

test('documented savings include cold writes and unchanged ordinary input', () => {
  const [, sample] = examples;
  const { readRate, ordinary, prefix, scenarios } = sample;
  assert.ok(ordinary > 0 && prefix > 0);
  assert.equal(readRate, 0.1);
  assert.deepEqual(scenarios.map(row => row.writeRate), [1.25, 2]);
  for (const { writeRate, reads, savedPercent } of scenarios) {
    const baseline = (reads + 1) * (ordinary + prefix);
    const cost = ordinary * (reads + 1) + prefix * (writeRate + reads * readRate);
    assert.equal(Number((100 * (1 - cost / baseline)).toFixed(2)), savedPercent);
    assert.ok(writeRate + reads * readRate < reads + 1);
    assert.ok(writeRate + (reads - 1) * readRate >= reads);
  }
});

test('cache guidance avoids legacy beta headers and unsupported billing shortcuts', () => {
  const guidance = [rule('prompt-cache'), rule('prompt-cache-strategy'), reference].join('\n');
  assert.doesNotMatch(guidance, /token-efficient-tools-2025|98\.6%|ANTHROPIC_API_KEY|pad with ruleset/i);
  for (const field of ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']) {
    assert.ok(guidance.includes('`' + field + '`'), field);
  }
  assert.match(guidance, /automatic.*slot/i);
  assert.match(guidance, /max_tokens: 0/);
});

test('client guidance distinguishes instruction loading from verified session state', () => {
  const clients = rule('agent-neutrality');
  for (const entry of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'agy login --status']) {
    assert.ok(clients.includes(entry), entry);
  }
  assert.match(rule('agent-self-manages-context'), /timeout.*worker/i);
  assert.match(rule('delegate-when-saturated'), /one owner/i);
  assert.doesNotMatch(rule('context-spillover'), /randomSnapshot|same calendar week/);
});
