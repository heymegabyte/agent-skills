import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  projectProductInstructions,
  withdrawProductInstructions,
} from '../bin/lib/product-instructions.mjs';

const base = '---\r\nname: example\r\n---\r\n# Keep this policy exactly  \r\n';
test('Every role gets shared ownership and only CEOs get the decision procedure', () => {
  for (const role of ['engineer', 'qa', 'security', 'general', 'design', 'devops', 'ceo']) {
    const result = projectProductInstructions(base, role);
    assert.ok(result.startsWith(base));
    assert.equal(result.split('swarml-shared-product.v1 begin').length, 2);
    assert.match(result, /heymegabyte\/theme\.tools/);
    assert.equal(result.includes('swarml-ceo-maturity.v1 begin'), role === 'ceo');
    assert.equal(projectProductInstructions(result, role), result);
    assert.equal(withdrawProductInstructions(result, role), base);
  }
});
test('Roles and profiles cannot acquire or lose authority through silent rewrites', () => {
  const from = projectProductInstructions(base, 'ceo');
  for (const bad of [
    from.slice(0, -10),
    from + from,
    from + 'extra',
    from.replace('heymegabyte/theme.tools', 'other'),
    base + 'swarml-shared-product.v2',
    base + 'swarml-ceo-maturity.v1',
  ]) {
    assert.throws(() => projectProductInstructions(bad, 'ceo'));
    assert.throws(() => withdrawProductInstructions(bad, 'ceo'));
  }
  assert.throws(() => projectProductInstructions(from, 'engineer'));
  assert.throws(() => projectProductInstructions('', 'general'));
  assert.throws(() => projectProductInstructions(base, ''));
  assert.throws(() => withdrawProductInstructions(base, 'ceo'));
});

import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import {
  buildFleetPlan,
  CANONICAL_FLEET,
  OPENCLAW_PROJECT_AGENTS,
} from '../bin/sync-paperclip-fleet.mjs';

test('All shipped profiles cover shared code and every generated assignment has one policy', () => {
  const dir = new URL('../agents/', import.meta.url);
  const paths = readdirSync(dir).filter((x) => x.endsWith('.md'));
  const sources = new Set(paths.map((x) => realpathSync(new URL(x, dir))));
  assert.ok(paths.length >= 55 && sources.size >= 49);
  for (const path of sources) {
    const source = readFileSync(path, 'utf8');
    assert.match(source, /potentially reusable application code.*heymegabyte\/theme\.tools/i);
    assert.match(source, /typed json-render/i);
  }
  const plan = buildFleetPlan();
  assert.equal(plan.agents.length, CANONICAL_FLEET.length);
  assert.equal(plan.runtimes.length, CANONICAL_FLEET.length + OPENCLAW_PROJECT_AGENTS.length);
  assert.equal(plan.agents.filter((a) => a.role === 'ceo').length, 1);
  for (const runtime of plan.runtimes) {
    const agent = plan.agents.find((a) => a.openclawId === runtime.id);
    const entry = agent ? runtime.files['AGENTS.md'] : runtime.files['IDENTITY.md'];
    if (agent) assert.equal(entry, agent.content);
    assert.equal(entry.split('swarml-shared-product.v1 begin').length, 2);
    assert.equal(entry.includes('swarml-ceo-maturity.v1 begin'), agent?.role === 'ceo');
    assert.equal(projectProductInstructions(entry, agent?.role ?? 'general'), entry);
    assert.equal(
      projectProductInstructions(
        withdrawProductInstructions(entry, agent?.role ?? 'general'),
        agent?.role ?? 'general',
      ),
      entry,
    );
  }
  assert.deepEqual(buildFleetPlan(), plan);
});

test('Both installable archives contain all policy fragments and their renderer', () => {
  for (const name of ['package.json', 'jsr.json']) {
    const pkg = JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'));
    const published = name === 'jsr.json' ? pkg.publish.include : pkg.files;
    for (const file of ['policies/shared-product.md', 'policies/ceo-maturity.md', 'bin/**'])
      assert.ok(published.includes(file), name + ' needs ' + file);
  }
  for (const marker of [
    '<!-- swarml-shared-product',
    '<!-- swarml-ceo-maturity',
    '<!-- SWARML-CEO-MATURITY   end -->',
  ]) {
    assert.throws(() => projectProductInstructions(base + marker, 'qa'));
  }
});

test('role receipts are specific even when the shared policy is identical', () => {
  const original = projectProductInstructions(base, 'engineer');
  assert.throws(() => projectProductInstructions(original, 'qa'));
  assert.throws(() => withdrawProductInstructions(original, 'qa'));
});
