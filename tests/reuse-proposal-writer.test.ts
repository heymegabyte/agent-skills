import assert from 'node:assert/strict';
import { syncBuiltinESMExports } from 'node:module';
import fs, { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { createReuseProposalWriter } from '../bin/reuse-proposal-writer.ts';
import type { ReuseProposal } from '../bin/evidence-gated-orchestrator.ts';

const proposal: ReuseProposal = {
  destination: 'agent-skills', title: 'Share evidence', priority: 'high', scope: 'One helper',
  problem: 'Repeated checks', benefit: 'One policy', dependencies: [], acceptance: 'Same outcome',
  evidence: ['tests/example.ts'],
};

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'proposal-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'repo');
  mkdirSync(root);
  const write = createReuseProposalWriter({ 'agent-skills': root, 'install.doctor': dir, 'theme.tools': dir });
  return { dir, root, write };
}

for (const replacement of ['directory', 'link']) {
  test('rejects root replacement by a ' + replacement, async t => {
    const { dir, root, write } = fixture(t);
    renameSync(root, join(dir, 'original'));
    if (replacement === 'directory') mkdirSync(root);
    else symlinkSync(dir, root);
    await assert.rejects(write(proposal), /repository/);
    assert.equal(existsSync(join(root, 'openspec')), false);
  });
}

test('private publication is idempotent and preserves mismatching bytes', async t => {
  const { root, write } = fixture(t);
  const input = { ...proposal, title: 'Share \uFFFD evidence' };
  const path = await write(input);
  const file = join(root, path);
  assert.equal(await write(input), path);
  const bytes = readFileSync(file);
  const index = bytes.indexOf('\uFFFD');
  assert.ok(index > 0);
  const conflicting = Buffer.concat([bytes.subarray(0, index), Buffer.from([255]), bytes.subarray(index + 3)]);
  writeFileSync(file, conflicting);
  await assert.rejects(write(input), /different contents/);
  assert.deepEqual(readFileSync(file), conflicting);
  assert.deepEqual(readdirSync(dirname(file)), ['proposal.md']);
  assert.equal(statSync(file).mode & 0o077, 0);
});

test('a symlinked intermediate directory cannot redirect a proposal', async t => {
  const { root, write, dir } = fixture(t);
  symlinkSync(dir, join(root, 'openspec'));
  await assert.rejects(write(proposal), /unsafe/);
  assert.equal(existsSync(join(dir, 'changes')), false);
});

test('a failed write closes the descriptor and leaves no partial proposal', async t => {
  const { root, write } = fixture(t);
  let descriptor: number | undefined;
  const original = fs.writeFileSync;
  const mock = t.mock.method(fs, 'writeFileSync', (fd: number) => {
    descriptor = fd;
    original(fd, 'partial');
    throw new Error('fixture write failure');
  });
  try {
    syncBuiltinESMExports();
    await assert.rejects(write(proposal), /fixture write failure/);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
  assert.ok(typeof descriptor === 'number');
  assert.throws(() => fs.fstatSync(descriptor!), { code: 'EBADF' });
  const changes = join(root, 'openspec', 'changes');
  const [change] = readdirSync(changes);
  assert.deepEqual(readdirSync(join(changes, change)), []);
  const path = await write(proposal);
  assert.ok(existsSync(join(root, path)));
});
