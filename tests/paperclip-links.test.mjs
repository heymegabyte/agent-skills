import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildPaperclipIssuePayload, syncChangeToPaperclip, validateOpenSpecChange } from '../bin/openspec-paperclip-sync.ts';
import { checklist, validateDescription } from '../bin/paperclip-items.mjs';
import { audit } from '../bin/paperclip-links.mjs';

const ref = '[openspec:demo:deliver#1.1]';
const second = '[openspec:demo:deliver#1.2]';
const env = { PAPERCLIP_API_URL: 'https://board.example/api', PAPERCLIP_API_KEY: 'fixture', PAPERCLIP_RUN_ID: 'test' };
const updatedAt = '2026-10-01T00:00:00Z';
const parent = { id: 'a', projectId: 'p', companyId: 'c', description: ref, status: 'todo', updatedAt };
const child = { ...parent, id: 'b', parentId: 'a', description: 'Keep my notes.  ' };
const repair = { projectId: 'p', updatedAt, refs: [ref, second] };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'paperclip-links-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const change = join(root, 'openspec', 'changes', 'deliver');
  mkdirSync(change, { recursive: true });
  writeFileSync(join(change, 'proposal.md'), '# Deliver\n');
  writeFileSync(join(change, 'design.md'), '# Design\n');
  writeFileSync(join(change, 'tasks.md'), '- [ ] 1.1 A\n- [x] 1.2 B\n- [x] Unnumbered\n');
  const repositories = { demo: root };
  const config = { companyId: 'c', projects: { p: repositories }, repairs: { b: repair } };
  return { root, change, repositories, config };
}

test('registration generates stable exact markers for all real items and retains the title', t => {
  const { root, repositories } = fixture(t);
  const change = validateOpenSpecChange(root, 'deliver', 'demo');
  const payload = buildPaperclipIssuePayload(change);
  assert.match(payload.title, /^\[openspec:demo:deliver\] /);
  assert.deepEqual(change.itemRefs.slice(0, 2), [ref, second]);
  assert.match(change.itemRefs[2], /#t-[a-f0-9]{20}\]/);
  assert.ok(checklist('- [ ] Unnumbered', 'demo', 'deliver').has(change.itemRefs[2]));
  assert.equal(validateDescription(payload.description, repositories).count, 3);
  assert.throws(() => buildPaperclipIssuePayload({ ...change, itemRefs: [] }));
  assert.throws(() => checklist('- [ ] 1.1 X\n- [ ] 1.1 Y', 'demo', 'deliver'), /Ambiguous/);
  assert.throws(() => checklist('~~~\n- [x] example\n~~~\n<!-- - [x] hidden -->', 'demo', 'deliver'));
});

test('registration refuses stale references before generating a remote action', t => {
  const { root, change } = fixture(t);
  const snapshot = validateOpenSpecChange(root, 'deliver', 'agent-skills');
  writeFileSync(join(change, 'tasks.md'), '- [ ] 1.3 Replace old task\n');
  const result = syncChangeToPaperclip(snapshot, { dryRun: true });
  assert.equal(result.action, 'failed');
  assert.match(result.output, /Revalidate/);
});

test('missing, malformed, fenced and mixed-validity links block independent child handoff', async t => {
  const { config } = fixture(t);
  for (const description of [
    null, '[openspec:demo:deliver]', '<!--\n' + ref + '\n-->', '~~~\n' + ref + '\n~~~',
    ref + '\n[openspec:demo:deliver#2]', '[openspec:outside:deliver#1.1]', '[openspec:demo:../deliver#1.1]',
  ]) {
    const report = await audit({ ...config, repairs: {} }, { issues: [parent, { ...child, description }] });
    assert.equal(report.unresolved, 1);
    assert.equal(report.results[0].state, 'linked');
  }
});

test('historical links resolve only a unique archive and no symlinked checklist', t => {
  const { change, repositories } = fixture(t);
  const archive = join(change, '..', 'archive');
  mkdirSync(archive);
  const stored = join(archive, '2026-01-01-deliver');
  renameSync(change, stored);
  assert.equal(validateDescription(ref, repositories, true).count, 1);
  assert.ok(validateDescription(ref, repositories).error);
  symlinkSync(stored, change);
  assert.ok(validateDescription(ref, repositories, true).error);
  assert.ok(validateDescription(ref, repositories).error);
});

test('CLI gates candidate payloads offline, with no write option and no description leak', t => {
  const { root, config } = fixture(t);
  const file = join(root, 'config.json'), issues = join(root, 'issues.json');
  writeFileSync(file, JSON.stringify({ ...config, repairs: {} }));
  const run = (...flags) => spawnSync(process.execPath, [
    'bin/paperclip-links.mjs', '--config', file, '--issues', issues, ...flags,
  ], { encoding: 'utf8' });
  writeFileSync(issues, JSON.stringify([parent, child]));
  assert.equal(run().status, 1);
  assert.doesNotMatch(run().stdout, /Keep my notes/);
  assert.equal(run('--apply').status, 2);
  writeFileSync(issues, JSON.stringify([parent]));
  assert.equal(run().status, 0);
  writeFileSync(issues, '[]');
  assert.equal(run().status, 1);
});

function mock(overrides = {}) {
  let row = child;
  let writes = 0;
  const transport = async (url, options) => {
    const route = new URL(url);
    assert.equal(route.origin, 'https://board.example');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-Paperclip-Run-Id'], 'test');
    if (route.pathname === '/api/companies/c/issues') {
      assert.equal(route.searchParams.get('includeRoutineExecutions'), 'true');
      assert.equal(route.searchParams.get('includeAgentCreatedTasks'), 'true');
      const first = route.searchParams.get('offset') === '0';
      const headers = first ? { 'X-Paperclip-Has-More': 'true', 'X-Paperclip-Next-Offset': '1' }
        : { 'X-Paperclip-Has-More': 'false' };
      return Response.json([first ? parent : row], { headers: overrides.pagination ?? headers });
    }
    assert.equal(route.pathname, '/api/issues/b');
    if (options.method === 'PATCH') {
      writes++;
      const data = JSON.parse(options.body);
      assert.deepEqual(data, { description: child.description + '\n\n' + ref + '\n' + second });
      row = { ...row, ...data, updatedAt: '2026-10-02T00:00:00Z' };
      if (overrides.timeout) throw new Error('timeout');
      return Response.json(row);
    }
    return Response.json({ ...row, ...(writes ? overrides.after : overrides.before) });
  };
  return { transport, writes: () => writes };
}

test('default reads all pages, applies a reviewed description once and confirms a repeat', async t => {
  const { config } = fixture(t);
  const api = mock();
  const run = apply => audit(config, { env, transport: api.transport, apply });
  const preview = await run();
  assert.equal(preview.total, 2);
  assert.equal(preview.results[1].state, 'would-link');
  assert.equal(api.writes(), 0);
  assert.equal((await run(true)).results[1].state, 'repaired');
  assert.equal((await run(true)).unresolved, 0);
  assert.equal(api.writes(), 1);
});

test('partial or changed inventories and active issues stop writes', async t => {
  const { config } = fixture(t);
  for (const options of [
    { pagination: {} }, { pagination: { 'X-Paperclip-Has-More': 'true', 'X-Paperclip-Next-Offset': '3' } },
    { before: { updatedAt: 'changed' } }, { before: { companyId: 'other' } },
    { before: { executionRunId: 'busy' } }, { before: { description: 'concurrent edit' } },
  ]) {
    const api = mock(options);
    await assert.rejects(audit(config, { env, transport: api.transport, apply: true }));
    assert.equal(api.writes(), 0);
  }
  for (const issues of [[parent, parent], [{ ...parent, companyId: 'other' }], [parent]]) {
    await assert.rejects(audit(config, { issues }));
  }
  for (const mapping of [
    { projectId: 'other' }, { updatedAt: 'old' }, { refs: [ref, ref] }, { refs: [ref + '\ntext'] },
  ]) {
    const api = mock();
    await assert.rejects(audit({ ...config, repairs: { b: { ...repair, ...mapping } } },
      { env, transport: api.transport, apply: true }));
    assert.equal(api.writes(), 0);
  }
});

test('a lost response or mismatched readback stops without retry', async t => {
  const { config } = fixture(t);
  for (const options of [{ timeout: true }, { after: { description: 'wrong' } }, { after: { status: 'done' } }]) {
    const api = mock(options);
    await assert.rejects(audit(config, { env, transport: api.transport, apply: true }), /Unconfirmed/);
    assert.equal(api.writes(), 1);
  }
});
