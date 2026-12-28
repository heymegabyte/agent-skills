import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const guide = read('reference/litellm-gateway.md');
const policy = read('rules/agent-provider-policy.md');

test('operator guide names existing policy and launcher artifacts', () => {
  const paths = [...guide.matchAll(/`((?:rules|bin)\/[\w./-]+)`/g)].map((match) => match[1]);
  for (const path of paths) assert.ok(read(path).length);
  for (const path of ['rules/agent-provider-policy.md', 'bin/opencode-deepseek.sh']) {
    assert.ok(paths.includes(path), path);
  }
});

test('documented model selections match the provider policy', () => {
  const routes = [...guide.matchAll(/opencode-deepseek\.sh run -m (\S+)/g)].map((match) => match[1]);
  assert.deepEqual(routes.sort(), ['litellm/deepseek-v4-pro', 'litellm/hybrid-coder']);
  for (const route of routes) assert.ok(policy.includes(route), route);
  assert.ok(guide.includes('paperclip/auto') && policy.includes('paperclip/auto'));
});

test('internal traffic and credentials stay inside the approved boundary', () => {
  assert.ok(guide.includes('Never route internal requests through Cloudflare AI Gateway'));
  assert.ok(!/cf-aig-authorization|Authorization: Bearer <MASTER>/i.test(guide));
  assert.ok(guide.includes('LITELLM_API_KEY') && guide.includes('scoped virtual key'));
  assert.ok(guide.includes('Discovery does not prove inference'));
});
