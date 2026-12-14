import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/validate-fail-mode.mjs', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'fail-mode-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(name, source) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, source);
    return () => readFileSync(path, 'utf8');
  }
  function run(...flags) {
    const result = spawnSync(process.execPath, [script, ...flags], {
      cwd: root, encoding: 'utf8', input: '', timeout: 10000,
    });
    assert.ifError(result.error);
    const rows = result.stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
    return { code: result.status, rows, last: rows.at(-1), error: result.stderr };
  }
  return { root, put, run };
}

test('skip absent optional sources but fail on invalid input and syntax', t => {
  const { run, put } = fixture(t);
  assert.equal(run('--ci').last.status, 'skipped');
  for (const arg of ['--root=missing', '--root=', '--dry-rnu']) {
    const result = run('--ci', arg);
    assert.equal(result.code, 2);
    assert.equal(result.last.status, 'error');
  }
  const original = put('src/auth/a.ts', 'schema.safeParse(input);');
  put('src/auth/b.ts', 'const broken = ;');
  assert.equal(run('--ci', '--fix').code, 2);
  assert.equal(original(), 'schema.safeParse(input);');
});

test('includes direct worker and app files, ignores unrelated files and links', t => {
  const { run, put, root } = fixture(t);
  for (const path of ['src/worker/auth.ts', 'workers/payment.ts', 'apps/example/src/authView.tsx',
    'apps/example/src/utils/payment.ts', 'src/payments/index.ts']) put(path, 'export {};');
  const original = put('other.ts', 'schema.safeParse(input);');
  symlinkSync(join(root, 'other.ts'), join(root, 'src/payments/link.ts'));
  symlinkSync(root, join(root, 'src/auth'), 'dir');
  const result = run('--ci', '--fix');
  assert.equal(original(), 'schema.safeParse(input);');
  assert.equal(result.code, 0);
  assert.equal(result.last.files_scanned, 5);
});

test('preview and fix agree, leaving result consumers and optional calls for review', t => {
  const { run, put } = fixture(t);
  const source = [
    '// schema.safeParse(comment)',
    'const sample = "schema.safeParse(text)";',
    'schema. /* keep */ safeParse (input);',
    'const parsed = schema.safeParse(input);',
    'schema?.safeParse(input);',
    'function f() { try { a(); } catch { return 200; } }',
  ].join('\r\n');
  const read = put('src/auth/check.ts', source);
  const preview = run('--ci', '--fix', '--dry-run');
  assert.equal(preview.code, 1);
  assert.equal(read(), source);
  assert.equal(preview.last.occurrences, 1);
  assert.deepEqual(preview.rows.filter(row => row.status === 'violation').map(row => row.line), [3, 4, 5, 6]);
  const result = run('--ci', '--fix');
  assert.equal(result.code, 1);
  assert.equal(result.last.status, 'fail');
  assert.equal(result.last.violations, 3);
  assert.equal(read(), source.replace('safeParse (input)', 'parse (input)'));
  assert.equal(run('--ci', '--fix').last.violations, 3);
});

test('closed input declines an interactive fix, explicit CI fix verifies success', t => {
  const { run, put } = fixture(t);
  const read = put('src/auth/input.tsx', 'const x = <p>schema.safeParse(input)</p>;\nschema.safeParse(x);');
  assert.equal(run('--fix').code, 1);
  assert.match(read(), /safeParse\(x\)/);
  const result = run('--ci', '--fix');
  assert.equal(result.code, 0);
  assert.equal(result.last.status, 'fix-complete');
  assert.equal(read(), 'const x = <p>schema.safeParse(input)</p>;\nschema.parse(x);');
  assert.equal(run('--ci').last.status, 'pass');
});

test('large NDJSON reports flush before termination', t => {
  const { run, put } = fixture(t);
  put('src/auth/input.ts', 'schema.safeParse(x);\n'.repeat(1000));
  const result = run('--ci');
  assert.equal(result.code, 1);
  assert.equal(result.last.violations, 1000);
  assert.equal(result.rows.length, 1001);
});

test('catch review distinguishes literal numbers from strings, comments and nested functions', t => {
  const { put, run } = fixture(t);
  put('src/auth/input.ts', [
    'function f() { try { run(); } catch {',
    '  if (flag) return "200";',
    '  if (other) return /* 200 */ 400;',
    '  if (again) return () => { return 200; };',
    '  return send({status: 200, code: 200});',
    '} }',
  ].join('\n'));
  const result = run('--ci', '--dry-run');
  assert.equal(result.code, 1);
  assert.equal(result.last.violations, 1);
  assert.equal(result.rows[0].line, 5);
});
