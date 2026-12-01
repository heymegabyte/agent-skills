import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import plugin from '../control-plane/rtk-opencode.mjs';

test('projects completed OpenCode output and retains exact original', {
  skip: !process.env.EMDASH_RTK_BIN || !process.env.EMDASH_RTK_PYTHON,
}, async () => {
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
    delete process.env.EMDASH_RTK_RECEIPTS;
    await rm(root, { recursive: true, force: true });
  }
});
