import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { governedInput, manifest, root } from './prompt-hydration-fixtures.ts';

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
  mkdirSync(join(bin, 'lib'), { recursive: true });
  for (const name of ['prompt-hydration-entry.mjs', 'maintenance-recursion.mjs', 'validate-schema-instance.ts', 'lib/plugin-typescript.mjs'])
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

test('both adapters reject invalid maintenance and keep suppressed trigger text out of hook context', () => {
  const run = (native: boolean, maintenance: unknown) => spawnSync(process.execPath,
    native ? [join(root, 'bin/prompt-hydration-hook.mjs')] : [join(root, manifest.governedHandoff.entrypoint), '--harness', 'codex'],
    { input: JSON.stringify({ cwd: root, prompt: 'Fix fixture', maintenance }), encoding: 'utf8', timeout: 15000 });
  const covered = { triggerId: 'private-marker', coveredTriggerIds: ['private-marker'] };
  for (const native of [true, false]) {
    for (const fields of [{ depth: -1 }, { depth: 0, recursionDepth: 6 }, { depth: '5' }, { coveredIdentities: 3 }]) {
      const result = run(native, { ...covered, ...fields });
      assert.equal(result.status, 1, JSON.stringify(fields));
      assert.equal(result.stdout, '');
      assert.doesNotMatch(result.stderr, /private-marker|at file:/);
    }
  }
  const suppressed = run(true, covered);
  assert.equal(suppressed.status, 0);
  assert.doesNotMatch(suppressed.stdout, /private-marker/);
});

test('wrapper binds complete evidence to the checkout and isolates child failures', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'wrapper proof '));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const bin = join(directory, 'bin');
  mkdirSync(join(bin, 'lib'), { recursive: true });
  mkdirSync(join(directory, 'schemas'));
  for (const name of ['prompt-hydration-entry.mjs', 'maintenance-recursion.mjs', 'validate-schema-instance.ts', 'lib/plugin-typescript.mjs'])
    copyFileSync(join(root, 'bin', name), join(bin, name));
  copyFileSync(join(root, 'schemas/hydrated-prompt.schema.json'), join(directory, 'schemas/hydrated-prompt.schema.json'));
  const prompt = 'Fix private-marker label';
  const input = JSON.stringify({ prompt, cwd: directory });
  const source = spawnSync(process.execPath, [join(root, 'bin/emdash-hydrate-prompt.mjs'), '--prompt-stdin',
    '--checkout', directory, '--format', 'json'], { input: prompt, encoding: 'utf8', timeout: 15000 });
  assert.equal(source.status, 0, source.stderr);
  const valid = JSON.parse(source.stdout);
  const child = join(bin, 'emdash-hydrate-prompt.mjs');
  const invoke = (...flags: string[]) => spawnSync(process.execPath,
    [join(bin, 'prompt-hydration-entry.mjs'), '--harness', 'worker', ...flags],
    { cwd: directory, input, encoding: 'utf8', timeout: 10000 });
  const reply = (value: unknown) => writeFileSync(child, 'console.log(' + JSON.stringify(JSON.stringify(value)) + ');');
  reply(valid);
  const accepted = invoke();
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(JSON.parse(accepted.stdout).hydrationId, valid.hydrationId);
  const matrix = valid.coverageMatrix;
  for (const fields of [
    { checkout: root }, { stage: 'Other' }, { originalRequest: 'different' }, { evidence: [] }, { evidence: [...valid.evidence, valid.evidence[0]] },
    { focusedPlan: null }, { coverageMatrix: matrix.map(({ dimension }: { dimension: string }) => ({ dimension })) },
    { coverageMatrix: [{ ...matrix[0], evidenceIds: ['missing'] }, ...matrix.slice(1)] },
    { coverageMatrix: matrix.map(() => matrix[0]) },
    { coverageMatrix: [{ ...matrix[0], applicability: 'applicable', gaps: [] }, ...matrix.slice(1)] },
    { focusedPlan: { ...valid.focusedPlan, context: { ...valid.focusedPlan.context, evidenceIds: ['missing'] } } },
    { coverageMatrix: [{ ...matrix[0], basis: ' ' }, ...matrix.slice(1)] },
    { intendedOutcome: { ...valid.intendedOutcome, evidenceProvenance: [] } },
  ]) {
    reply({ ...valid, ...fields });
    for (const args of [[], ['--pipeline-input', 'absent', '--pipeline-adapters', 'absent']]) {
      const result = invoke(...args);
      assert.equal(result.status, 1, Object.keys(fields).join());
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /invalid hydration result/i);
      assert.doesNotMatch(result.stderr, /private-marker/);
    }
  }
  for (const code of ["console.error('private-marker'); process.exit(1)", "console.log('private-marker invalid')"]) {
    writeFileSync(child, code);
    const result = invoke();
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-marker/);
  }
});
