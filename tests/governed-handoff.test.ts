import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { governedInput, manifest, root } from './prompt-hydration-fixtures.ts';

test('governed wrapper hands the matching prompt to the trusted host and rejects mismatches', { timeout: 30000 }, () => {
  const directory = mkdtempSync(join(tmpdir(), 'governed-wrapper-'));
  try {
    const prompt = 'Fix the mega menu title changing on hover';
    const adapter = join(directory, 'host.mjs');
    const input = join(directory, 'input.json');
    writeFileSync(adapter, 'export function createPipelineAdapters(input) { throw Error("Trusted host received the request: " + input.prompt); }');
    const { entrypoint, flags } = manifest.governedHandoff;
    const run = (expectedPrompt: string, raw?: Buffer) => {
      writeFileSync(input, raw ?? JSON.stringify(governedInput(expectedPrompt)));
      return spawnSync(process.execPath, [join(root, entrypoint), '--harness', 'coordinator', flags.adapters, adapter, flags.input, input], {
        cwd: root, input: JSON.stringify({ cwd: root, prompt }), encoding: 'utf8', timeout: 15000,
      });
    };
    const malformed = run(prompt, Buffer.from('{"private-fragment":invalid}'));
    assert.equal(malformed.status, 1);
    assert.match(malformed.stderr, /UTF-8 pipeline JSON/);
    assert.doesNotMatch(malformed.stderr, /private-fragment|Trusted host received/);
    const mismatch = run('Other prompt');
    assert.equal(mismatch.status, 1, mismatch.stderr);
    assert.match(mismatch.stderr, /must match the hydrated prompt and checkout/);
    assert.doesNotMatch(mismatch.stderr, /Trusted host received the request/);
    const matched = run(prompt);
    assert.equal(matched.status, 2, matched.stderr);
    assert.match(matched.stderr, /Trusted host received the request: Fix the mega menu title changing on hover/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
