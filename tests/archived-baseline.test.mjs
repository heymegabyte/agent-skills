import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import test from 'node:test';
import { validateSchemaInstance } from '../bin/validate-schema-instance.ts';

const archive = new URL('../openspec/changes/archive/2026-11-29-operational-prompt-hydration-workflow/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, archive), 'utf8'));
const schema = read('baseline-inventory.schema.json');
const baseline = read('baseline-inventory.json');
const installation = read('evidence/task-9.2-installation.json');

function checkRelationships(data) {
  const source = data.installedSource;
  const home = posix.dirname(source.link);
  const expand = path => posix.join(home, path.slice(2));
  assert.ok(Date.parse(data.capturedAt) < Date.parse(installation.capturedAt));
  assert.equal(posix.basename(source.link), '.agentskills');
  assert.equal(source.resolvedPath, expand(installation.source.path));
  assert.notEqual(source.head, source.remoteMain);
  assert.ok(source.ahead > 0 && source.behind > 0 && source.dirtyCount > 0);
  assert.equal(installation.backup.recoverable, true);
  for (const repo of data.repositories) {
    assert.equal(posix.basename(repo.path), repo.name);
    assert.equal(repo.remote, 'https://github.com/heymegabyte/' + repo.name);
    assert.notEqual(repo.path, source.resolvedPath);
    assert.notEqual(repo.ownership, 'known-task');
  }

  for (const row of data.instructionTargets) {
    const installed = installation.targets.filter(t => t.id === row.name.toLowerCase());
    assert.equal(installed.length, 1, row.name);
    assert.equal(Object.hasOwn(row, 'digest'), row.present, row.name);
    if (row.present) {
      assert.equal(row.support, 'native-file');
      assert.equal(installed[0].supportLevel, 'installed');
      assert.equal(row.path, expand(installed[0].target));
    } else {
      assert.equal(row.support, 'wrapper-required');
      assert.equal(installed[0].supportLevel, 'profile-wrapper');
      assert.equal(installed[0].nativePromptHook, false);
    }
  }

  const providers = data.providerCapabilities;
  assert.deepEqual(providers.map(row => row.name).sort(), [
    'Claude subscription CLI', 'Codex subscription CLI', 'DeepSeek broker credential',
    'Gemini CLI', 'OpenClaw CLI', 'OpenCode', 'Paperclip CLI',
  ]);
  for (const provider of providers) {
    if (provider.available) assert.equal(provider.installed, true, provider.name);
  }
  for (const primitive of data.primitives) {
    assert.equal(primitive.path, posix.normalize(primitive.path));
    assert.equal(primitive.present, primitive.digest !== null, primitive.path);
  }
}

test('the baseline describes the pre-installation checkout and provider profiles', () => {
  assert.deepEqual(validateSchemaInstance(schema, baseline), []);
  checkRelationships(baseline);
});

for (const [label, mutate] of [
  ['capture after replacement', d => { d.capturedAt = installation.capturedAt; }],
  ['wrong plugin path', d => { d.installedSource.resolvedPath = d.repositories[0].path; }],
  ['synchronized dirty plugin', d => { d.installedSource.head = d.installedSource.remoteMain; }],
  ['claiming unknown work', d => { d.repositories[0].ownership = 'known-task'; }],
  ['swapped origin', d => { d.repositories[1].remote = d.repositories[0].remote; }],
  ['missing file digest', d => { delete d.instructionTargets[0].digest; }],
  ['absent file digest', d => { d.instructionTargets[4].digest = d.instructionTargets[0].digest; }],
  ['crossed provider path', d => { d.instructionTargets[2].path = d.instructionTargets[1].path; }],
  ['unsupported native file', d => { d.instructionTargets[5].support = 'native-file'; }],
  ['duplicated unavailable provider', d => { d.providerCapabilities[4] = d.providerCapabilities[5]; }],
  ['absent available CLI', d => { d.providerCapabilities[0].installed = false; }],
  ['missing primitive digest', d => { d.primitives[0].digest = null; }],
  ['primitive alias', d => { d.primitives[0].path = './' + d.primitives[1].path; }],
]) {
  test('reject a schema-valid baseline contradiction - ' + label, () => {
    const copy = structuredClone(baseline);
    mutate(copy);
    assert.deepEqual(validateSchemaInstance(schema, copy), []);
    assert.throws(() => checkRelationships(copy), assert.AssertionError);
  });
}
