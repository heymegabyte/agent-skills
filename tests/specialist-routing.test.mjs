import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cases = [
  ['design', '10', 'design review', '22'],
  ['ui', '10', 'ui review', '22'],
  ['theme', '10', 'theme review', '22'],
  ['motion', '11', 'motion review', '22'],
  ['brand', '09', 'brand search', '23'],
  ['copy', '09', 'page copy', '23'],
  ['content', '09', 'content audit', '23'],
  ['build', '21', 'user journey', '24'],
  ['test', '07', 'performance test', '25'],
  ['deploy', '08', 'production deployment', '26'],
  ['rollback', '08', 'rollback plan', '26'],
  ['cloudflare', '05', 'cloudflare hosting', '26'],
  ['cloudflare', '05', 'cloudflare services', '28'],
  ['media', '12', 'media integration', '28'],
  ['analytics', '13', 'analytics integration', '28'],
  ['site generation', '15', 'site generation pipeline', '28'],
];

test('general prompts, specialist tasks and explicit skill names route independently', t => {
  const state = mkdtempSync(join(tmpdir(), 'specialist-routing-'));
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const env = { ...process.env, AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: state,
    EMDASH_ROUTER_BUDGET: '200000', AGENT_SKILLS_DISABLE_EMBEDDINGS: '1' };
  delete env.AGENT_SKILLS_TELEMETRY_PATH;
  const result = spawnSync('python3', ['-B', '-c', `
import json, os, runpy, sys
router = runpy.run_path('bin/eval-skill-router.py')['load_router']()
catalog = {row['id'][:2]: row for row in router.discover_skills() if row['type'] == 'skill'}
def direct(prompt):
    result = router.cmd_route(prompt, cwd=os.getcwd(), offline=True)
    assert result['dependency_errors'] == []
    return [row['id'] for row in result['selected'] if row['reason'] == 'trigger-match']
checks = []
for general, owner, specific, specialist in json.load(sys.stdin):
    target = catalog[specialist]
    checks.append([catalog[owner]['id'], target['id'], direct(general), direct(specific), direct('$' + target['name'])])
print(json.dumps(checks))
`], { cwd: root, env, input: JSON.stringify(cases), encoding: 'utf8', timeout: 60_000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const checks = JSON.parse(result.stdout);
  assert.equal(checks.length, cases.length);
  for (const [index, [owner, specialist, general, specific, explicit]] of checks.entries()) {
    const [phrase, , task] = cases[index];
    assert.ok(general.includes(owner), phrase + ' should match ' + owner);
    assert.equal(general.includes(specialist), phrase === 'site generation', phrase + ' sharing with ' + specialist);
    assert.ok(specific.includes(specialist), task + ' should match ' + specialist);
    assert.ok(explicit.includes(specialist), 'explicit selection of ' + specialist);
  }
});
