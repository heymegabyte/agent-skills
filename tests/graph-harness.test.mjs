import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { publishGraphAdmission } from '../control-plane/openclaw-fleet/graph-admission.mjs';
import { createGraphHarness } from '../control-plane/openclaw-fleet/graph-harness.mjs';

async function fixture(t, launch, delay = 0) {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'harness-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const runId = randomUUID();
  const sessionKey = 'agent:fixture:graph';
  const expiresAt = new Date(Date.now() + 30000).toISOString();
  const statePath = join(root, 'state.json');
  const binary = '/fixture/graph';
  const validator = join(root, 'validator.mjs');
  const scope = { checkout: root, taskId: 'task', repoId: 'fixture', checkpointId: 'cp', statePath };
  await writeFile(statePath, '{}');
  await publishGraphAdmission(root, {
    ...scope, runId, sessionKey, expiresAt, durableRunId: 'durable', dispatchId: 'dispatch',
    attempt: 1, leaseId: 'lease',
  });
  const binding = JSON.stringify({ ...scope, node: process.execPath, binary });
  await writeFile(validator, `setTimeout(() => process.stdout.write(${JSON.stringify(binding)}), ${delay});`);
  await writeFile(join(root, 'context-graph-mcp.ts'), 'process.send("graph-ready"); setInterval(() => {}, 1000);');
  const harness = createGraphHarness({
    admission: { admissionRoot: root, stateRoot: root, socketRoot: root, graphBinary: binary, validator },
    logRoot: root, launch,
  });
  const params = {
    provider: 'fleet-graph', modelId: 'codex', sessionId: 'session', sessionFile: 'fixture.jsonl',
    runId, sessionKey, prompt: 'fixture', hostCapabilities: { assertActive() {} }, timeoutMs: 60000,
  };
  const attempt = overrides => harness.runAttempt({ ...params, ...overrides });
  const receipt = async () => JSON.parse(await readFile(join(root, runId + '.terminal.json'), 'utf8'));
  return { harness, attempt, receipt, params, root, expiresAt, marker: join(root, runId + '.consumed') };
}

test('host restrictions and unusable timer values fail before admission', async t => {
  const { harness, marker, attempt, params } = await fixture(t, () => ({ exitCode: 0, result: 'unused' }));
  assert.equal(harness.executionEnvironment, 'host-only');
  assert.equal(harness.supports(params).supported, true);
  assert.equal(harness.supports({ ...params, modelId: 'other' }).supported, false);
  for (const input of [
    { sandbox: true }, { pluginHarnessToolPolicyRestricted: true }, { hostCapabilities: {} },
    { provider: 'other' }, { modelId: 'other' }, { timeoutMs: 0 }, { timeoutMs: Infinity },
    { timeoutMs: 0.5 }, { timeoutMs: 2147483648 },
  ]) {
    await assert.rejects(attempt(input), /unrestricted/);
    assert.equal(existsSync(marker), false);
  }
});

test('timeout during validation leaves the one-time admission unconsumed', async t => {
  let launched = false;
  const { attempt, marker } = await fixture(t, () => {
    launched = true;
    return { exitCode: 0, result: 'late' };
  }, 150);
  await assert.rejects(attempt({ timeoutMs: 10 }), { name: 'TimeoutError' });
  assert.equal(launched, false);
  assert.equal(existsSync(marker), false);
});

test('successful host reply retains session identity and the shorter admission deadline', async t => {
  let request;
  const { attempt, receipt, params, root, expiresAt } = await fixture(t, input => {
    request = input;
    return { exitCode: 0, result: 'answer' };
  });
  const output = await attempt();
  assert.equal(request.deadlineEpoch, Date.parse(expiresAt) / 1000);
  assert.equal(request.logDir, join(root, params.runId));
  assert.equal(request.prompt, params.prompt);
  assert.equal(existsSync(request.endpoint), false);
  assert.deepEqual(output.terminal, { kind: 'ok' });
  assert.equal(output.sessionIdUsed, params.sessionId);
  assert.equal(output.sessionFileUsed, params.sessionFile);
  assert.deepEqual(output.assistantTexts, ['answer']);
  assert.equal((await receipt()).exitCode, 0);
  await assert.rejects(attempt(), /already consumed/);
});

test('caller and host cancellation stay observable and cannot record late success', async t => {
  for (const source of ['caller', 'host']) {
    const control = new AbortController();
    const reason = new Error('cancelled');
    const { attempt, receipt } = await fixture(t, ({ signal }) => {
      control.abort(reason);
      assert.equal(signal.reason, reason);
      return { exitCode: 0, result: 'late' };
    });
    const options = source === 'caller' ? { abortSignal: control.signal }
      : { hostCapabilities: { signal: control.signal, assertActive() {} } };
    await assert.rejects(attempt(options), error => error === reason);
    assert.equal((await receipt()).exitCode, null);
  }
});

test('malformed launcher successes leave indeterminate terminal evidence', async t => {
  for (const reply of [null, { exitCode: 0, result: '  ' }, { exitCode: 0, result: 7 }]) {
    const { attempt, receipt } = await fixture(t, () => reply);
    await assert.rejects(attempt(), /launcher failed/);
    assert.equal((await receipt()).exitCode, null);
  }
});

test('launcher conflicts are distinct from replay and preserve private diagnostics', async t => {
  const { attempt, receipt } = await fixture(t, () => {
    throw Object.assign(new Error('private-marker'), { code: 'EEXIST' });
  });
  await assert.rejects(attempt(), error => {
    assert.doesNotMatch(error.message, /private-marker|already consumed/);
    assert.match(error.message, /launch/);
    return true;
  });
  assert.equal((await receipt()).exitCode, null);
});

test('worker failure codes survive result mapping', async t => {
  const { attempt, receipt } = await fixture(t, () => ({ exitCode: 37 }));
  await assert.rejects(attempt(), /exit 37/);
  assert.equal((await receipt()).exitCode, 37);
});
