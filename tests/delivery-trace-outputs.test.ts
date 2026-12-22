import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compileHydratedDeliveryScope, writeCompiledDeliveryBundle } from '../bin/openspec-delivery-compiler.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'bin/openspec-delivery-trace.ts');
const fixtures = join(root, 'fixtures/delivery-trace');
const schema = join(root, 'schemas/delivery-trace.schema.json');
const scope = join(fixtures, 'hydrated-scope.json');
const ledger = join(fixtures, 'complete.json');

function scratch(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'delivery output # '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function run(...args: string[]) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 10000 });
  assert.ifError(result.error);
  return result;
}

function rejects(...args: string[]) {
  const result = run(...args);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /PRIVATE_FIXTURE|\n\s+at /);
}

test('a report cannot replace its input through any filesystem alias', t => {
  const dir = scratch(t);
  const source = join(dir, 'ledger.json');
  const bytes = readFileSync(ledger);
  writeFileSync(source, bytes);
  linkSync(source, join(dir, 'hard'));
  symlinkSync(source, join(dir, 'soft'));
  symlinkSync(dir, join(dir, 'alias'), 'dir');
  for (const target of [source, join(dir, 'hard'), join(dir, 'soft'), join(dir, 'alias/ledger.json')]) {
    rejects('query', '--ledger', source, '--output', target);
    assert.deepEqual(readFileSync(source), bytes);
  }
});

test('reconciliation protects schema, evidence and ledger before publishing', t => {
  const dir = scratch(t);
  const args = ['reconcile'];
  const inputs = [schema, join(fixtures, 'task-evidence.json'), ledger];
  for (const [index, name] of ['schema', 'evidence', 'ledger'].entries()) {
    writeFileSync(join(dir, name), readFileSync(inputs[index]));
    args.push('--' + name, join(dir, name));
  }
  for (const [index, name] of ['schema', 'evidence', 'ledger'].entries()) {
    const target = join(dir, name);
    rejects(...args, '--output', target);
    assert.deepEqual(readFileSync(target), readFileSync(inputs[index]));
  }
});

test('ambiguous options cannot widen a query or default to standard output', () => {
  for (const extra of [
    ['--ledger', ledger], ['--task'], ['--task', ''], ['--requirement', '--output', '-'],
    ['--output'], ['--output', '  '], ['--typo', 'x'], ['--schema', schema], ['extra'],
  ]) rejects('query', '--ledger', ledger, ...extra);
});

test('real report replacements and explicit stdout return the same filtered records', t => {
  const dir = scratch(t);
  const output = join(dir, 'report.json');
  writeFileSync(output, 'old report');
  const args = ['query', '--ledger', ledger, '--requirement', 'REQ-001', '--output'];
  const stdout = run(...args, '-');
  assert.equal(stdout.status, 0, stdout.stderr);
  assert.equal(JSON.parse(stdout.stdout).count, 1);
  const file = run(...args, output);
  assert.equal(file.status, 0, file.stderr);
  assert.equal(file.stdout, '');
  assert.equal(readFileSync(output, 'utf8'), stdout.stdout);
  assert.deepEqual(readdirSync(dir), ['report.json']);
});

test('late compiler conflicts preserve earlier artifacts and all source bytes', t => {
  const dir = scratch(t);
  const source = join(dir, 'delivery-trace.json');
  const proposal = join(dir, 'proposal.md');
  writeFileSync(source, readFileSync(scope));
  writeFileSync(proposal, 'prior proposal');
  rejects('compile', '--scope', source, '--schema', schema, '--output', dir);
  assert.deepEqual(readFileSync(source), readFileSync(scope));
  assert.equal(readFileSync(proposal, 'utf8'), 'prior proposal');
  assert.deepEqual(readdirSync(dir).sort(), ['delivery-trace.json', 'proposal.md']);
});

test('compiler refuses linked subdirectories and out-of-bundle paths', t => {
  const dir = scratch(t);
  const output = join(dir, 'out');
  const outside = join(dir, 'outside');
  mkdirSync(output);
  mkdirSync(outside);
  symlinkSync(outside, join(output, 'specs'), 'dir');
  const bundle = compileHydratedDeliveryScope(JSON.parse(readFileSync(scope, 'utf8')), JSON.parse(readFileSync(schema, 'utf8')));
  assert.throws(() => writeCompiledDeliveryBundle(output, bundle));
  assert.deepEqual(readdirSync(outside), []);
  assert.deepEqual(readdirSync(output), ['specs']);
  rmSync(join(output, 'specs'));
  writeCompiledDeliveryBundle(output, bundle);
  writeCompiledDeliveryBundle(output, bundle);
  bundle.artifacts[0].path = '../escaped.md';
  assert.throws(() => writeCompiledDeliveryBundle(output, bundle));
  assert.deepEqual(readdirSync(dir).sort(), ['out', 'outside']);
});

test('imports do not execute command arguments and malformed JSON stays private', t => {
  const result = spawnSync(process.execPath, [
    '--input-type=module', '-e', 'await import(' + JSON.stringify(pathToFileURL(cli).href) + ')',
    cli, 'query', '--ledger', ledger,
  ], { encoding: 'utf8', timeout: 10000 });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
  const invalid = join(scratch(t), 'private.json');
  writeFileSync(invalid, 'PRIVATE_FIXTURE invalid');
  rejects('query', '--ledger', invalid);
});

test('a staging failure leaves existing output intact and removes private temporary files', t => {
  const dir = scratch(t);
  const bundle = compileHydratedDeliveryScope(JSON.parse(readFileSync(scope, 'utf8')), JSON.parse(readFileSync(schema, 'utf8')));
  const proposal = join(dir, 'proposal.md');
  writeFileSync(proposal, 'prior proposal');
  // Force the second file write to fail after the first file has been staged.
  Object.defineProperty(bundle.artifacts[1], 'content', { value: null });
  assert.throws(() => writeCompiledDeliveryBundle(dir, bundle), { code: 'ERR_INVALID_ARG_TYPE' });
  assert.equal(readFileSync(proposal, 'utf8'), 'prior proposal');
  assert.deepEqual(readdirSync(dir), ['proposal.md']);
});

test('reports refuse dangling links and links to unrelated user files', t => {
  const dir = scratch(t);
  const target = join(dir, 'target');
  const link = join(dir, 'link');
  symlinkSync(target, link);
  const args = ['query', '--ledger', ledger, '--output', link];
  rejects(...args);
  assert.deepEqual(readdirSync(dir), ['link']);
  writeFileSync(target, 'unrelated');
  rejects(...args);
  assert.equal(readFileSync(target, 'utf8'), 'unrelated');
});
