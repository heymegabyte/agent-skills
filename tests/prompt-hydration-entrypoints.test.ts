import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(join(root, 'config', 'prompt-hydration-entrypoints.json'), 'utf8')) as {
  stage: string;
  governedHandoff: {
    entrypoint: string;
    flags: { adapters: string; input: string };
    supportedHarnesses: string[];
    activation: string;
  };
  entrypoints: Array<{ harness: string; support: string; nativePromptHook: boolean; command: string }>;
};

test('entrypoint manifest reports one native hook and honest explicit wrappers', () => {
  assert.equal(manifest.stage, 'Prompt Hydration');
  assert.deepEqual(manifest.governedHandoff.supportedHarnesses,
    ['claude', 'codex', 'gemini', 'opencode', 'paperclip', 'openclaw', 'coordinator', 'worker']);
  assert.equal(manifest.governedHandoff.entrypoint, 'bin/prompt-hydration-entry.mjs');
  assert.deepEqual(manifest.governedHandoff.flags, { adapters: '--pipeline-adapters', input: '--pipeline-input' });
  assert.deepEqual(manifest.entrypoints[0], {
    harness: 'claude', support: 'native-hook', nativePromptHook: true, command: 'node bin/prompt-hydration-hook.mjs',
  });
  assert.equal(manifest.governedHandoff.activation, 'explicit-trusted-host');
  assert.deepEqual(manifest.governedHandoff.supportedHarnesses, manifest.entrypoints.map(({ harness }) => harness));
  assert.deepEqual(manifest.entrypoints.filter((entry) => entry.nativePromptHook).map((entry) => entry.harness), ['claude']);
  for (const entry of manifest.entrypoints.filter((candidate) => candidate.harness !== 'claude')) {
    assert.equal(entry.support, 'explicit-wrapper');
    assert.equal(entry.nativePromptHook, false);
    assert.equal(entry.command, 'node bin/prompt-hydration-entry.mjs --harness ' + entry.harness);
  }
  const hookManifest = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8'));
  assert.match(hookManifest.hooks.UserPromptSubmit[0].hooks[0].command, /prompt-hydration-hook\.mjs/);
});

test('every non-native supported harness hydrates a narrow engineering request through the wrapper', { timeout: 150_000 }, () => {
  for (const entry of manifest.entrypoints.filter((candidate) => !candidate.nativePromptHook)) {
    const run = spawnSync(process.execPath, [join(root, 'bin', 'prompt-hydration-entry.mjs'), '--harness', entry.harness], {
      cwd: root,
      input: JSON.stringify({ prompt: 'Fix the mega menu title changing on hover', cwd: root }),
      encoding: 'utf8',
      timeout: 20_000,
    });
    assert.equal(run.status, 0, `${entry.harness}: ${run.stderr}`);
    const receipt = JSON.parse(run.stdout);
    assert.equal(receipt.harness, entry.harness);
    assert.equal(receipt.support, 'explicit-wrapper');
    assert.equal(receipt.nativePromptHook, false);
    assert.equal(receipt.status, 'hydrated');
    assert.equal(receipt.stage, 'Prompt Hydration');
    assert.ok(receipt.hydrationId);
    assert.deepEqual(Object.keys(receipt.focusedPlan).sort(), ['context', 'impact', 'improvementReview', 'regressionEvidence']);
  }
});

test('material wrapper hydration retains expanded coverage without a focused plan', () => {
  const run = spawnSync(process.execPath, [join(root, 'bin', 'prompt-hydration-entry.mjs'), '--harness', 'coordinator'], {
    cwd: root,
    input: JSON.stringify({ prompt: 'Architect a durable provider integration platform', cwd: root }),
    encoding: 'utf8',
    timeout: 20_000,
  });
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.focusedPlan, null);
  assert.equal(receipt.coverageMatrix.length, 12);
  assert.ok(receipt.coverageMatrix.filter((row: { applicability: string }) => row.applicability === 'applicable').length >= 8);
});

test('equivalent recursive maintenance is suppressed by native and wrapper entrypoints', () => {
  const maintenance = { triggerId: 'triad-sync:revision-42', depth: 1, coveredTriggerIds: ['triad-sync:revision-42'] };
  const wrapper = spawnSync(process.execPath, [join(root, 'bin', 'prompt-hydration-entry.mjs'), '--harness', 'worker'], {
    cwd: root,
    input: JSON.stringify({ prompt: 'Update generated maintenance outputs', cwd: root, maintenance }),
    encoding: 'utf8',
    timeout: 5_000,
  });
  assert.equal(wrapper.status, 0, wrapper.stderr);
  assert.equal(JSON.parse(wrapper.stdout).status, 'suppressed-recursive-maintenance');

  const hook = spawnSync(process.execPath, [join(root, 'bin', 'prompt-hydration-hook.mjs')], {
    cwd: root,
    input: JSON.stringify({ prompt: 'Update generated maintenance outputs', cwd: root, maintenance }),
    encoding: 'utf8',
    timeout: 5_000,
  });
  assert.equal(hook.status, 0, hook.stderr);
  assert.match(JSON.parse(hook.stdout).hookSpecificOutput.additionalContext, /suppressed an equivalent recursive maintenance invocation/);
});


function governedInput(prompt: string) {
  return {
    prompt, checkout: root, changeId: 'fixture', sourceRevision: 'abc1234',
    trustedAuthoritySourceDigest: 'a'.repeat(64),
    requiredEvidence: ['primary-sources', 'competitors-substitutes'],
    approvedResearchRails: ['fixture:approved'],
    specialists: ['codex', 'claude', 'gemini'].map(family => ({
      family, id: family, expertise: ['product'], architectEligible: true,
    })),
  };
}

test('invalid governed requests never initialize the host or echo request fragments', t => {
  const directory = mkdtempSync(join(tmpdir(), 'host # % '));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const adapter = join(directory, 'adapter.mjs');
  const input = join(directory, 'request.json');
  writeFileSync(adapter, "import { writeFileSync } from 'node:fs'; writeFileSync('loaded', 'yes');");
  const base = governedInput('private-fragment');
  const requests = [
    { approvedResearchRails: 'ab' }, { approvedResearchRails: [' '] },
    { requiredEvidence: 'primary-sources competitors-substitutes' },
    { specialists: [null] }, { trustedAuthoritySourceDigest: 'bad' },
    { researchRequests: [{ domain: 'primary-sources', query: 'q', budget: 0 }] },
    { researchRequests: [] }, { maxCritiqueRounds: 0 }, { checkout: null }, { changeId: ' ' },
  ].map(fields => Buffer.from(JSON.stringify({ ...base, ...fields })));
  requests.push(Buffer.from('{"private-fragment":invalid}'));
  const corrupt = Buffer.from(JSON.stringify(base));
  corrupt[corrupt.indexOf('private-fragment')] = 255;
  requests.push(corrupt, corrupt);
  for (const [i, bytes] of requests.entries()) {
    writeFileSync(input, bytes);
    const result = spawnSync(process.execPath, [join(root, 'bin/evidence-gated-orchestrator.ts'),
      '--adapters', adapter, '--input', i % 2 ? input : '-'], {
      cwd: directory, input: bytes, encoding: 'utf8', timeout: 10000,
    });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-fragment|Cannot find module|SyntaxError/);
    assert.equal(existsSync(join(directory, 'loaded')), false, 'request ' + i);
  }
});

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

test('ambiguous options and invalid request objects fail before hydration', () => {
  const suppressed = JSON.stringify({
    prompt: 'fixture', maintenance: { triggerId: 'test', coveredTriggerIds: ['test'] },
  });
  const invoke = (args: string[], input = suppressed) => spawnSync(process.execPath,
    [join(root, manifest.governedHandoff.entrypoint), '--harness', 'worker', ...args],
    { input, encoding: 'utf8', timeout: 5000 });
  for (const args of [
    ['--harness', 'codex'], ['--unexpected'], ['extra'], ['--pipeline-input', 'file'],
    ['--pipeline-input', 'a', '--pipeline-input', 'b', '--pipeline-adapters', 'host'],
    ['--pipeline-input', 'a', '--pipeline-adapters', 'host', '--pipeline-adapters', 'other'],
  ]) {
    const run = invoke(args);
    assert.equal(run.status, 2, args.join(' '));
    assert.equal(run.stdout, '');
  }
  for (const input of ['null', '[]', '42', '{"prompt":"fixture","cwd":42}', '{"prompt":"fixture","maintenance":[]}']) {
    const run = invoke([], input);
    assert.equal(run.status, 1, input);
    assert.equal(run.stdout, '');
    assert.doesNotMatch(run.stderr, /TypeError|at file:/);
  }
});

test('an incomplete or unrelated child result cannot produce a receipt or host handoff', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'hydrator stub '));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const bin = join(directory, 'bin');
  mkdirSync(bin);
  for (const name of ['prompt-hydration-entry.mjs', 'maintenance-recursion.mjs'])
    copyFileSync(join(root, 'bin', name), join(bin, name));
  const schema = 'schemas/hydrated-prompt.schema.json';
  mkdirSync(join(directory, 'schemas'));
  copyFileSync(join(root, schema), join(directory, schema));
  const dimensions: string[] = JSON.parse(readFileSync(join(directory, schema), 'utf8')).properties.coverageMatrix.items.properties.dimension.enum;
  const input = JSON.stringify({ prompt: 'fixture', cwd: directory });
  const valid = {
    schemaVersion: 1, stage: manifest.stage, stageOrder: 1, hydrationId: 'hydration-123456abcdef',
    route: 'focused-change', originalRequest: 'fixture', focusedPlan: null, coverageMatrix: dimensions.map(dimension => ({ dimension })),
  };
  for (const fields of [{ stage: 'Other' }, { stageOrder: 2 }, { schemaVersion: 2 }, { hydrationId: 'invalid' },
    { originalRequest: 'other' }, { route: 'unknown' }, { focusedPlan: [] }, { focusedPlan: {} },
    { coverageMatrix: null }, { coverageMatrix: dimensions.map(() => ({ dimension: dimensions[0] })) }]) {
    writeFileSync(join(bin, 'emdash-hydrate-prompt.mjs'), 'console.log(JSON.stringify(' + JSON.stringify({ ...valid, ...fields }) + '));');
    for (const flags of [[], ['--pipeline-adapters', 'absent-host', '--pipeline-input', 'absent-request']]) {
      const run = spawnSync(process.execPath, [join(bin, 'prompt-hydration-entry.mjs'), '--harness', 'worker', ...flags],
        { cwd: directory, env: { HOME: directory, PATH: directory }, input, encoding: 'utf8', timeout: 5000 });
      assert.equal(run.status, 1, JSON.stringify(fields));
      assert.equal(run.stdout, '');
      assert.match(run.stderr, /invalid hydration result/i);
    }
  }
});
