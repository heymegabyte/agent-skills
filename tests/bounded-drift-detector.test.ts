import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { linkSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, type TestContext } from 'node:test';

import { detectBoundedDrift, type DriftManifest } from '../bin/bounded-drift-detector.ts';
import { canonicalSourceRevision, projectManagedPolicy } from '../bin/manage-policy-blocks.ts';

const revision = '89e5c7d747db31572768c0c449701f5b4a80d5b9';
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'bounded-drift-')); const installed = join(root, 'installed');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'policies'), { recursive: true }); mkdirSync(join(root, 'generated'), { recursive: true }); mkdirSync(join(root, 'publish'), { recursive: true }); mkdirSync(installed);
  const canonical = '---\npolicy_id: fixture-policy\npolicy_version: 1.0.0\n---\n\n> Fixture compact core.\n';
  writeFileSync(join(root, 'policies/policy.md'), canonical);
  const target = projectManagedPolicy('user-owned prefix\nuser-owned suffix\n', canonical, canonicalSourceRevision(canonical)).content;
  writeFileSync(join(root, 'generated/AGENTS.md'), target); writeFileSync(join(root, 'publish/output.md'), target); writeFileSync(join(installed, 'CODEX.md'), target);
  const manifest: DriftManifest = { schemaVersion: 1, baselineRevision: revision, canonicalPath: 'policies/policy.md', targets: [
    { id: 'canonical', class: 'canonical', targetPath: 'policies/policy.md', mode: 'canonical-digest', expectedDigest: `sha256:${awaitHash(canonical)}` },
    { id: 'generated', class: 'generated', targetPath: 'generated/AGENTS.md', mode: 'managed-block' },
    { id: 'installed', class: 'installed', targetPath: 'CODEX.md', mode: 'managed-block', sourceRevision: revision, optional: true },
    { id: 'publish', class: 'publish', targetPath: 'publish/output.md', mode: 'managed-block' },
  ] };
  return { root, installed, canonical, manifest };
}
import { createHash } from 'node:crypto';
function awaitHash(value: string) { return createHash('sha256').update(value).digest('hex'); }

describe('bounded drift detector', () => {
  it('covers canonical, generated, installed, and publish outputs read-only', t => {
    const f = fixture(t); const result = detectBoundedDrift({ sourceRoot: f.root, sourceRevision: revision, installedRoot: f.installed, manifest: f.manifest });
    assert.equal(result.status, 'PASS'); assert.deepEqual(result.findings.map(({ class: kind }) => kind), ['canonical', 'generated', 'installed', 'publish']);
  });
  it('does not report drift when only the selected Git revision advances', t => {
    const f = fixture(t);
    const laterRevision = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const result = detectBoundedDrift({ sourceRoot: f.root, sourceRevision: laterRevision, installedRoot: f.installed, manifest: f.manifest });
    assert.equal(result.status, 'PASS');
    assert.equal(result.findings.find((item) => item.id === 'generated')?.repair.sourceRevision, laterRevision);
  });
  it('preserves unmanaged content and detects only managed-block drift', t => {
    const f = fixture(t); const path = join(f.root, 'generated/AGENTS.md');
    writeFileSync(path, readFileSync(path, 'utf8').replace('user-owned prefix', 'new user-owned prefix'));
    assert.equal(detectBoundedDrift({ sourceRoot: f.root, sourceRevision: revision, installedRoot: f.installed, manifest: f.manifest }).findings.find((item) => item.id === 'generated')?.status, 'PASS');
    writeFileSync(path, readFileSync(path, 'utf8').replace('Fixture compact core.', 'drifted managed core'));
    const finding = detectBoundedDrift({ sourceRoot: f.root, sourceRevision: revision, installedRoot: f.installed, manifest: f.manifest }).findings.find((item) => item.id === 'generated')!;
    assert.equal(finding.status, 'DRIFT'); assert.equal(finding.classification, 'managed-block-drift');
    assert.deepEqual({ sourceRoot: finding.repair.sourceRoot, sourceRevision: finding.repair.sourceRevision, target: finding.repair.target, mutatesUnmanagedContent: finding.repair.mutatesUnmanagedContent, requiresExplicitExecution: finding.repair.requiresExplicitExecution }, { sourceRoot: f.root, sourceRevision: revision, target: path, mutatesUnmanagedContent: false, requiresExplicitExecution: true });
    assert.match(finding.repair.command, /manage-policy-blocks\.ts install/);
  });
  it('reports installed truth as unverified without probing or mutating globals', t => {
    const f = fixture(t); const result = detectBoundedDrift({ sourceRoot: f.root, sourceRevision: revision, manifest: f.manifest });
    assert.equal(result.status, 'UNVERIFIED'); assert.equal(result.findings.find((item) => item.id === 'installed')?.classification, 'installed-root-not-supplied');
  });
});


it('runs installed workflow CLIs through a symlinked skills checkout', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'workflow-cli-symlink-'));
  const checkout = join(import.meta.dirname, '..');
  const installed = join(temporary, 'installed');
  symlinkSync(checkout, installed, 'dir');
  try {
    for (const [name, expected] of [
      ['bounded-drift-detector', /source-revision is required/],
      ['manage-policy-blocks', /invalid-mode/],
      ['compile-operational-change-trace', /SOURCE_REVISION/],
      ['evidence-gated-orchestrator', /trusted-local-module/],
    ] as const) {
      const result = spawnSync('node', [join(installed, 'bin', `${name}.ts`)], { encoding: 'utf8', timeout: 10_000 });
      assert.notEqual(result.status, 0, name);
      assert.match(result.stderr, expected);
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

it('rejects incomplete manifests, duplicate targets and out-of-root paths', t => {
  const { root, manifest, installed } = fixture(t);
  const inspect = (config: DriftManifest) => detectBoundedDrift({ sourceRoot: root, installedRoot: installed, sourceRevision: revision, manifest: config });
  for (const change of [
    { schemaVersion: 2 }, { baselineRevision: 'HEAD' }, { targets: [] },
    { targets: [...manifest.targets, manifest.targets[0]] }, { canonicalPath: '../policy.md' },
    ...[{ mode: 'unknown' }, { class: 'other' }, { optional: 'yes' }, { targetPath: '../AGENTS.md' },
      { targetPath: join(root, 'generated/AGENTS.md') }, { mode: 'exact', expectedPath: '../source' }]
      .map(values => ({ targets: [{ ...manifest.targets[1], ...values }] })),
  ]) assert.throws(() => inspect({ ...manifest, ...change } as DriftManifest));
});

it('requires an installed root even for required targets and never follows descendant aliases', t => {
  const { root, manifest } = fixture(t);
  manifest.targets[2].optional = false;
  manifest.targets[2].targetPath = 'AGENTS.md';
  symlinkSync(join(root, 'generated'), join(root, 'alias'), 'dir');
  manifest.targets[1].targetPath = 'alias/AGENTS.md';
  const result = detectBoundedDrift({ sourceRoot: root, sourceRevision: revision, manifest });
  assert.equal(result.status, 'DRIFT');
  assert.equal(result.findings[1].status, 'DRIFT');
  assert.equal(result.findings[2].classification, 'installed-root-not-supplied');
  for (const finding of result.findings.slice(0, 3)) assert.equal(finding.repair.command, '');
});

it('compares exact bytes and never suggests installing a managed block into an exact target', t => {
  const { root, manifest } = fixture(t);
  manifest.targets = [{ id: 'exact', class: 'generated', mode: 'exact', targetPath: 'one', expectedPath: 'two' }];
  writeFileSync(join(root, 'one'), Buffer.from([0xff]));
  writeFileSync(join(root, 'two'), Buffer.from([0xfe]));
  const run = () => detectBoundedDrift({ sourceRoot: root, sourceRevision: revision, manifest });
  assert.equal(run().status, 'DRIFT');
  assert.equal(run().findings[0].repair.command, '');
  writeFileSync(join(root, 'two'), Buffer.from([0xff]));
  assert.equal(run().status, 'PASS');
});

it('tracks all four repository and installed harness surfaces', () => {
  const config: DriftManifest = JSON.parse(readFileSync(join(import.meta.dirname, '../config/bounded-drift-targets.json'), 'utf8'));
  const paths = (kind: string) => config.targets.filter(item => item.class === kind).map(item => item.targetPath).sort();
  assert.deepEqual(paths('generated'), ['AGENTS.md', 'CLAUDE.md', 'CODEX.md', 'GEMINI.md']);
  assert.deepEqual(paths('installed'), ['.claude/CLAUDE.md', '.codex/AGENTS.md', '.config/opencode/AGENTS.md', '.gemini/GEMINI.md']);
});

it('keeps literal paths in repair guidance and suppresses repairs if canonical evidence drifts', t => {
  const f = fixture(t);
  const name = "generated/agent's $HOME.md";
  f.manifest.targets[1].targetPath = name;
  writeFileSync(join(f.root, name), 'unmanaged text');
  const run = () => detectBoundedDrift({ sourceRoot: f.root, sourceRevision: revision, manifest: f.manifest });
  const command = run().findings[1].repair.command;
  const probe = spawnSync('/bin/bash', ['-c', 'node() { printf "%s\\n" "$@"; }; ' + command], { encoding: 'utf8' });
  assert.equal(probe.status, 0);
  assert.ok(probe.stdout.split('\n').includes(join(f.root, name)));
  assert.equal(readFileSync(join(f.root, name), 'utf8'), 'unmanaged text');
  f.manifest.targets[0].expectedDigest = '0'.repeat(64);
  assert.ok(run().findings.every(row => row.repair.command === ''));
});

it('does not certify an exact comparison against the same file through a second root', t => {
  const { root, manifest, installed } = fixture(t);
  const alias = join(root, 'alias');
  symlinkSync(root, alias, 'dir');
  for (const dir of [root, installed]) writeFileSync(join(dir, 'report'), 'same bytes');
  manifest.targets = [{ id: 'copy', class: 'installed', mode: 'exact', targetPath: 'report', expectedPath: 'report' }];
  const inspect = (installedRoot: string) =>
    detectBoundedDrift({ sourceRoot: root, sourceRevision: revision, manifest, installedRoot });
  assert.equal(inspect(installed).status, 'PASS');
  for (const dir of [root, alias]) {
    const result = inspect(dir);
    assert.equal(result.status, 'DRIFT');
    assert.equal(result.findings[0].classification, 'exact-input-alias');
    assert.equal(result.findings[0].repair.command, '');
  }
});

it('rejects hard-linked output even when an independent file also has the same bytes', t => {
  const { root, manifest } = fixture(t);
  writeFileSync(join(root, 'expected'), 'bytes');
  linkSync(join(root, 'expected'), join(root, 'output'));
  writeFileSync(join(root, 'copy'), 'bytes');
  manifest.targets = ['output', 'copy'].map(targetPath => ({
    id: targetPath, class: 'generated', mode: 'exact', targetPath, expectedPath: 'expected',
  }));
  const result = detectBoundedDrift({ sourceRoot: root, sourceRevision: revision, manifest });
  assert.deepEqual(result.findings.map(row => row.status), ['DRIFT', 'PASS']);
  assert.equal(result.findings[0].repair.command, '');
});
