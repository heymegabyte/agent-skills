import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import plugin, { shellOutputHooks } from '../control-plane/rtk-opencode.mjs';

function isolateEnvironment(t) {
  for (const key of ['RTK_DISABLED', 'EMDASH_RTK_RECEIPTS', 'EMDASH_RTK_STORE', 'EMDASH_RTK_PRESENT', 'EMDASH_RTK_BIN']) {
    const original = process.env[key];
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
  }
  delete process.env.RTK_DISABLED;
  delete process.env.EMDASH_RTK_RECEIPTS;
}

test('projects completed OpenCode output and retains exact original', {
  skip: !process.env.EMDASH_RTK_BIN || !process.env.EMDASH_RTK_PYTHON,
}, async t => {
  isolateEnvironment(t);
  const root = await mkdtemp(join(tmpdir(), 'rtk-opencode-'));
  try {
    process.env.EMDASH_RTK_STORE = join(root, 'artifacts');
    process.env.EMDASH_RTK_PRESENT = fileURLToPath(new URL('../control-plane/rtk-present.py', import.meta.url));
    const hook = (await plugin.server())['tool.execute.after'];
    const raw = '\n RUN  v3.2.0 /repo\n'
      + Array.from({ length: 100 }, (_, index) => ` ✓ src/test-${index}.test.ts (1 test) 4ms\n`).join('')
      + '\n Test Files  100 passed (100)\n      Tests  100 passed (100)\n   Duration  1.05s\n';
    const input = { tool: 'bash', args: { command: 'pnpm exec vitest run' } };
    const metadata = { exit: 0, truncated: false };
    const result = { output: raw, metadata, title: 'Vitest' };
    await hook(input, result);
    assert.ok(result.output.length < raw.length);
    assert.ok(result.output.includes("Recovery store: " + JSON.stringify(process.env.EMDASH_RTK_STORE)));
    const reference = result.output.match(/Raw output artifact: ([a-f0-9]{32})/)?.[1];
    assert.ok(reference);
    assert.equal(await readFile(join(process.env.EMDASH_RTK_STORE, reference), 'utf8'), raw);
    assert.equal(result.metadata, metadata);
    assert.equal(result.title, 'Vitest');
    process.env.EMDASH_RTK_RECEIPTS = '1';
    const failed = { output: raw, metadata: { exit: 1, truncated: false } };
    await hook(input, failed);
    assert.equal(failed.output, raw);
    assert.equal(failed.metadata.emdashRtk.classification, 'raw');
    const exact = { output: raw, metadata };
    await hook({ tool: 'bash', args: { command: 'pnpm exec vitest run --reporter=json' } }, exact);
    assert.equal(exact.output, raw);
    assert.equal(exact.metadata.emdashRtk.classification, 'exact');
    const unsupported = { output: raw, metadata };
    await hook({ tool: 'bash', args: { command: 'printf fixture' } }, unsupported);
    assert.equal(unsupported.metadata.emdashRtk.classification, 'unqualified');
    assert.equal(unsupported.metadata.emdashRtk.commandFamily, 'other');
    const uncovered = { output: raw, metadata };
    await hook({ tool: 'bash', args: { command: 'pnpm exec wrangler whoami' } }, uncovered);
    assert.equal(uncovered.metadata.emdashRtk.commandFamily, 'wrangler');
    const read = { output: raw, metadata };
    await hook({ tool: 'bash', args: { command: 'tail -n 4 private-file' } }, read);
    assert.equal(read.output, raw);
    assert.equal(read.metadata.emdashRtk.classification, 'unqualified');
    assert.equal(read.metadata.emdashRtk.commandFamily, 'tail');
    assert.ok(!JSON.stringify(read.metadata.emdashRtk).includes('private-file'));
    const measured = { output: raw, metadata };
    await hook(input, measured);
    assert.equal(measured.metadata.emdashRtk.classification, 'filtered');
    assert.equal(measured.metadata.emdashRtk.rawBytes, Buffer.byteLength(raw));
    assert.equal(measured.metadata.emdashRtk.presentedBytes, Buffer.byteLength(measured.output));
    const finalValue = 'NEEDLE VALUE=fixture-final-value';
    const matches = Array.from({ length: 249 }, (_, index) =>
      `fixture.txt:${index + 1}:NEEDLE line ${index}\n`
    ).join('') + `fixture.txt:250:${finalValue}\n`;
    const search = { output: matches, metadata };
    await hook({ tool: 'bash', args: { command: 'rg -nH -- NEEDLE fixture.txt' } }, search);
    assert.equal(search.metadata.emdashRtk.classification, 'filtered');
    assert.equal(search.metadata.emdashRtk.commandFamily, 'rg');
    assert.ok(search.output.includes(finalValue));
    assert.ok(Buffer.byteLength(search.output) < Buffer.byteLength(matches));
    const matchReference = search.output.match(/Raw output artifact: ([a-f0-9]{32})/)?.[1];
    assert.ok(matchReference);
    assert.equal(await readFile(join(process.env.EMDASH_RTK_STORE, matchReference), 'utf8'), matches);
    const mixedOutput = 'shell startup: line 12: fixture cache: No such file or directory\n' + matches;
    const mixedSearch = { output: mixedOutput, metadata };
    await hook({ tool: 'bash', args: { command: 'rg -nH -- NEEDLE fixture.txt' } }, mixedSearch);
    assert.equal(mixedSearch.metadata.emdashRtk.classification, 'raw');
    assert.equal(mixedSearch.output, mixedOutput);

    const priorBinary = process.env.EMDASH_RTK_BIN;
    process.env.EMDASH_RTK_BIN = join(root, 'missing-rtk');
    try {
      const unavailable = (await plugin.server())['tool.execute.after'];
      const result = { output: raw, metadata };
      await unavailable(input, result);
      assert.equal(result.output, raw);
      assert.equal(result.metadata.emdashRtk.classification, 'degraded');
      assert.equal(result.metadata.emdashRtk.degradationReason, 'filter-spawn');
    } finally {
      process.env.EMDASH_RTK_BIN = priorBinary;
    }
    const disabledBefore = process.env.RTK_DISABLED;
    process.env.RTK_DISABLED = '1';
    try {
      const disabled = { output: raw, metadata };
      await hook(input, disabled);
      assert.equal(disabled.output, raw);
    } finally {
      if (disabledBefore === undefined) delete process.env.RTK_DISABLED;
      else process.env.RTK_DISABLED = disabledBefore;
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

const paths = { python: process.execPath, script: '/fixture.mjs', binary: '/fixture', store: '/store' };
const input = { tool: 'bash', args: { command: 'rg -nH -- PRIVATE fixture.txt' } };

test('requires all four absolute paths before installing the hook', () => {
  for (const value of [{}, null, { ...paths, binary: 42 }, { ...paths, store: 'relative' }, { ...paths, store: '/bad\0path' }]) {
    assert.deepEqual(shellOutputHooks(value), {});
  }
});

test('preserves the first receipt when filtering is disabled later', async t => {
  isolateEnvironment(t);
  const hook = shellOutputHooks(paths, { receipts: true })['tool.execute.after'];
  const metadata = { exit: 0, truncated: false, emdashRtk: { classification: 'filtered' } };
  const result = { output: 'preview', metadata };
  process.env.RTK_DISABLED = '1';
  await hook(input, result);
  assert.equal(result.metadata, metadata);
  assert.equal(result.output, 'preview');
});

test('only accepts smaller UTF-8 previews with the configured recovery details', async t => {
  isolateEnvironment(t);
  const root = await mkdtemp(join(tmpdir(), 'rtk-bridge-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const script = join(root, 'bridge.mjs');
  const hook = shellOutputHooks({ ...paths, script }, { receipts: true })['tool.execute.after'];
  const preview = 'short\n\nRecovery store: "/store"\n\nRaw output artifact: ' + 'a'.repeat(32) + '\n';
  const raw = 'é'.repeat(512);
  for (const [bytes, reason] of [
    [Buffer.concat([Buffer.from([255]), Buffer.from(preview)]), 'invalid-utf8'],
    ['no recovery data', 'invalid-reference'],
    [preview.replace('/store', '/other'), 'invalid-reference'],
    [preview.trimEnd() + '0\n', 'invalid-reference'],
    [preview, undefined],
  ]) {
    const encoded = Buffer.from(bytes).toString('base64');
    await writeFile(script, "process.stdin.resume(); process.stdout.write(Buffer.from('" + encoded + "', 'base64'));");
    const result = { output: raw, title: 'Search', metadata: { exit: 0, truncated: false } };
    await hook(input, result);
    const receipt = result.metadata.emdashRtk;
    assert.equal(result.output, reason ? raw : preview);
    assert.equal(receipt.classification, reason ? 'degraded' : 'filtered');
    assert.equal(receipt.degradationReason, reason);
    assert.equal(receipt.rawBytes, 1024);
    assert.equal(receipt.presentedBytes, Buffer.byteLength(result.output));
    assert.equal(receipt.commandFamily, 'rg');
    assert.ok(!JSON.stringify(receipt).includes('PRIVATE'));
    assert.equal(result.title, 'Search');
  }
});
