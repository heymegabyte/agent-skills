import assert from 'node:assert/strict';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const releaseCount = discoverSkills(root).length;
function run(name, ...args) {
  const result = spawnSync(process.execPath, [join(root, 'bin/skill-' + name + '.mjs'), ...args], {
    encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.ifError(result.error);
  return result;
}
function report(name, ...args) {
  const result = run(name, ...args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('budget covers named extensions and uses actual membership like quality', () => {
  const all = report('token-budget');
  assert.match(all, new RegExp('Skills scanned: ' + releaseCount + '\\b'));
  assert.match(all, /openclaw-integration/);
  for (const cli of ['token-budget', 'quality-scores']) {
    const selected = report(cli, '--pack', 'frontend');
    assert.match(selected, /Skills scanned: 2\b/);
    assert.match(selected, /10-experience-and-design-system/);
    assert.match(selected, /11-motion-and-interaction-system/);
    assert.match(report(cli, '--pack', 'ai'), /Skills scanned: 0\b/);
  }
});

test('DOT and text limit counts, nodes and labels to the requested pack', () => {
  const expected = readFileSync(join(root, '_packs/frontend.yml'), 'utf8')
    .split('\n').filter(line => line.startsWith('  - ')).map(line => line.slice(4)).sort();
  const graph = report('dep-graph', '--pack', 'frontend', '--dot');
  assert.match(graph, /^strict graph /);
  const nodes = [...graph.matchAll(/^  "([^"]+)" \[/gm)].map(m => m[1]);
  assert.deepEqual(nodes.sort(), expected);
  const edges = [...graph.matchAll(/^  "([^"]+)" -- "([^"]+)";/gm)].map(m => m.slice(1));
  assert.deepEqual(edges, expected.flatMap((a, i) => expected.slice(i + 1).map(b => [a, b])));
  const text = report('dep-graph', '--pack', 'frontend');
  assert.match(text, /1 pack, 14 unique members/);
  assert.doesNotMatch(text, /\[in: (?!frontend\])/);
});

test('invalid options never silently widen selection', () => {
  for (const cli of ['token-budget', 'quality-scores', 'dep-graph']) {
    for (const args of [['--pack'], ['--pack', 'missing-pack'], ['--typo'], ['--pack=core', '--pack=ai']]) {
      const result = run(cli, ...args);
      assert.notEqual(result.status, 0, cli + ' ' + args);
      assert.equal(result.stdout, '');
    }
  }
});

test('budgets and quality agree on fenced, malformed and duplicate markers', async () => {
  const { budgetReport } = await import('../bin/skill-token-budget.mjs');
  const { scoreSkill } = await import('../bin/skill-quality-scores.mjs');
  const packs = new Map([['core', ['01-demo']], ['other', ['01-demo']]]);
  const marker = '<!-- budget: ~9007199254740993 -->';
  const skill = { dir: '01-demo', description: 'Demo', packs: [...packs.keys()], metadataScore: 0 };
  const reportFor = body => budgetReport({ packs, skills: [{ ...skill, body }] });
  for (const body of ['~~~\n' + marker + '\n~~~', '    ' + marker, 'Example ' + marker]) {
    assert.match(reportFor(body), /Skills without budget marker: 1/);
    assert.equal(scoreSkill({ ...skill, body }).budgetScore, 0);
  }
  for (const body of [marker + '\n' + marker, '<!-- budget: ~0 -->', '<!-- budget: ~3.5 -->']) {
    assert.match(reportFor(body), /Invalid or duplicate markers: 1/);
    assert.equal(scoreSkill({ ...skill, body }).budgetScore, 0);
  }
  const body = '~~~\n' + marker + '\n~~~\r\n' + marker;
  const out = reportFor(body);
  assert.equal(scoreSkill({ ...skill, body }).budgetScore, 3);
  assert.match(out, /Grand total budget: 9007199254740993 tokens/);
  for (const pack of packs.keys()) assert.ok(out.includes('Pack total ' + pack + ': 9007199254740993'));
});

test('overlap produces one unordered edge, no loops and keeps singletons', async () => {
  const { adjacency, dotGraph } = await import('../bin/skill-dep-graph.mjs');
  const packs = new Map([['one', ['rules/a', 'rules/b']], ['two', ['rules/b', 'rules/a']], ['three', ['rules/c']]]);
  const dot = dotGraph(adjacency(packs), packs);
  assert.equal(dot.match(/ -- /g).length, 1);
  assert.match(dot, /"rules\/a" -- "rules\/b"/);
  assert.match(dot, /"rules\/c" \[/);
});
