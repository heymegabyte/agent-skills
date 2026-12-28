import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { measure } from './measure.js';

function fixture(t: TestContext): string {
  const root = mkdtempSync(join(tmpdir(), 'gateway budget #'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'rules'));
  return root;
}

test('compact tool JSON and all first pages agree with an independent stdio client', async t => {
  const root = fixture(t);
  const rule = '# Feature flags\n\nDeploy Cloudflare Workers.\n';
  const skill = '---\nname: architecture-and-stack\n---\n# Stripe payments\n' + '🌊'.repeat(32_000);
  mkdirSync(join(root, '05-design'));
  writeFileSync(join(root, 'rules', 'feature-flags.md'), rule);
  writeFileSync(join(root, '05-design', 'SKILL.md'), skill);
  const report = await measure(root);
  assert.equal(report.before.allMarkdown.bytes, Buffer.byteLength(rule + skill));
  assert.equal(report.before.metadata.bytes, Buffer.byteLength(rule + '{"name":"architecture-and-stack"}'));
  const { after, reduction } = report;
  assert.equal(after.probes.length, 4);
  assert.deepEqual(after.probes.map(p => p.name), ['search_skills', 'search_skills', 'find_rule', 'load_skill']);
  assert.equal(after.perCall.search_skills, after.probes[0]);
  assert.equal(after.perCall.load_skill.hasNextPage, true);

  const client = new Client({ name: 'measure-test', version: '1.0' });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('./index.js', import.meta.url))],
    env: { SKILLS_GATEWAY_ROOT: root, SKILLS_GATEWAY_WATCH: '0', SKILLS_GATEWAY_NO_CACHE: '1' },
    stderr: 'ignore',
  }));
  const bytes = Buffer.byteLength(JSON.stringify((await client.listTools()).tools));
  assert.deepEqual(after.toolDefinitions, { bytes, tokens: Math.ceil(bytes / 4) });
  for (const probe of after.probes) {
    const reply = await client.callTool({ name: probe.name, arguments: probe.input });
    assert.ok(!reply.isError);
    const [{ text }] = reply.content as Array<{ text: string }>;
    assert.equal(probe.status, 'hit');
    assert.equal(probe.bytes, Buffer.byteLength(text));
    assert.equal(probe.tokens, Math.ceil(probe.bytes / 4));
  }
  const expected = after.toolDefinitions.tokens + after.perCall.search_skills.tokens;
  assert.equal(after.typicalTurnTokens, expected);
  assert.equal(reduction.tokensSavedPerSession, report.before.metadata.tokens - expected);
  assert.ok((reduction.typicalTurnVsMetadataPct ?? 0) < 0);
});

test('empty and unrelated catalogs flag misses instead of claiming savings', async t => {
  const root = fixture(t);
  for (const value of ['', 'unrelated '.repeat(2000)]) {
    writeFileSync(join(root, 'rules', 'else.md'), value);
    const report = await measure(root);
    assert.equal(report.after.probes.every(probe => probe.status === 'miss'), true);
    assert.equal(report.reduction.typicalTurnVsMetadataPct, null);
    assert.equal(report.reduction.typicalTurnVsAllMarkdownPct, null);
    assert.equal(report.reduction.tokensSavedPerSession, null);
    assert.equal(report.reduction.constantVsMetadataPct === null, !value);
  }
});

test('CLI keeps stdout and file reports identical and fails on bad arguments or output', t => {
  const root = fixture(t);
  const output = join(root, 'result.json');
  const script = fileURLToPath(new URL('./measure.js', import.meta.url));
  const run = (...args: string[]) => spawnSync(process.execPath, [script, '--root', root, ...args],
    { encoding: 'utf8', timeout: 15000 });
  const result = run('--json', '--out', output);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(output, 'utf8'), result.stdout);
  assert.equal(JSON.parse(result.stdout).entries.total, 0);
  const human = run();
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /unavailable/);
  assert.doesNotMatch(human.stdout, /Infinity|NaN/);
  for (const flag of ['--unknown', '--out=', '--out=' + root]) {
    const failure = run('--json', flag);
    assert.equal(failure.status, 1);
    assert.equal(failure.stdout, '');
    assert.ok(failure.stderr);
  }
});
