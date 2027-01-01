import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  realpathSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  existsSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
const repo = join(import.meta.dirname, '..');
const sha = 'a'.repeat(40);
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'audit #'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const dir = join(root, 'target "α"');
  const tools = join(root, 'tools');
  mkdirSync(tools);
  const file = (name, data) => {
    const p = join(dir, name);
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, data);
    return p;
  };
  file('package.json', '{}');
  for (const exe of [
    'node',
    'python3',
    'git',
    'date',
    'dirname',
    'mktemp',
    'grep',
    'sed',
    'rm',
    'tail',
    'cat',
    'cut',
    'sort',
    'tr',
  ]) {
    const source = spawnSync('sh', ['-c', 'command -v ' + exe], { encoding: 'utf8' }).stdout.trim();
    if (exe === 'python3')
      writeFileSync(join(tools, exe), '#!/bin/sh\nexec "' + source + '" "$@"\n', { mode: 0o700 });
    else symlinkSync(source, join(tools, exe));
  }
  const fake = (name, body) =>
    writeFileSync(join(tools, name), '#!/bin/sh\n' + body + '\n', { mode: 0o700 });
  const env = { PATH: tools, HOME: root, TMPDIR: root };
  const audit = (...args) =>
    spawnSync('/bin/bash', [join(repo, 'bin/security-supply-chain.sh'), dir, '--json', ...args], {
      cwd: root,
      env,
      encoding: 'utf8',
      timeout: 15000,
    });
  const pin = (...args) =>
    spawnSync(process.execPath, [join(repo, 'scripts/sha-pin-actions.mjs'), ...args], {
      cwd: root,
      env,
      encoding: 'utf8',
      timeout: 15000,
    });
  return { root, dir, file, fake, audit, pin, env };
}
function report(result, status) {
  assert.equal(result.status, status, result.stderr);
  assert.doesNotMatch(result.stderr + result.stdout, /PRIVATE_MARKER/);
  const { meta, checks, summary } = JSON.parse(result.stdout);
  assert.equal(summary.exit, status);
  assert.deepEqual(checks.map((check) => check.name).sort(), [
    'gitleaks', 'no-git-deps', 'sha-pin', 'snyk', 'trivy', 'trufflehog', 'validate-packs',
  ]);
  for (const key of ['pass', 'skip', 'fail'])
    assert.equal(summary[key], checks.filter((c) => c.status === key).length);
  return { meta, ...Object.fromEntries(checks.map((c) => [c.name, c])) };
}
test('missing scanners give an incomplete report and strict mode fails', (t) => {
  const { audit, dir } = fixture(t);
  const result = audit();
  const optional = report(result, 0);
  assert.equal(optional.meta.project, realpathSync(dir));
  assert.match(result.stderr, /incomplete/i);
  const required = report(audit('--strict'), 1);
  for (const scanner of ['gitleaks', 'trufflehog', 'trivy', 'snyk']) {
    assert.equal(optional[scanner].status, 'skip');
    assert.equal(required[scanner].status, 'fail');
  }
  assert.notEqual(audit('--unknown').status, 0);
});
test('scanner exit codes and logs remain separate from findings', (t) => {
  const { audit, fake } = fixture(t);
  fake('trivy', 'exit 0');
  fake('snyk', 'exit 2');
  for (const [code, kind] of [
    [0, 'pass'],
    [2, 'error'],
    [183, 'finding'],
  ]) {
    for (const tool of ['gitleaks', 'trufflehog'])
      fake(tool, 'printf PRIVATE_MARKER >&2\nexit ' + code);
    const rows = report(audit('--strict'), code ? 1 : 0);
    for (const name of ['gitleaks', 'trufflehog']) {
      assert.equal(rows[name].status, code ? 'fail' : 'pass');
      if (code) assert.match(rows[name].details, new RegExp(kind));
    }
  }
});
test('Trivy and Snyk redact output and separate findings, tool errors and skipped access', (t) => {
  const { audit, fake, env } = fixture(t);
  for (const tool of ['gitleaks', 'trufflehog', 'trivy']) fake(tool, 'exit 0');
  fake('snyk', 'exit 2');
  const skipped = report(audit('--strict'), 0).snyk;
  assert.equal(skipped.status, 'skip');
  assert.match(skipped.details, /unauthenticated/);
  env.SNYK_TOKEN = 'PRIVATE_MARKER';
  for (const [code, kind] of [
    [0, 'pass'],
    [1, 'finding'],
    [2, 'error'],
  ]) {
    for (const tool of ['trivy', 'snyk'])
      fake(tool, 'printf PRIVATE_MARKER >&2\nprintf PRIVATE_MARKER\nexit ' + code);
    const rows = report(audit('--strict'), code ? 1 : 0);
    for (const name of ['trivy', 'snyk']) {
      assert.equal(rows[name].status, code ? 'fail' : 'pass');
      if (code) assert.match(rows[name].details, new RegExp(kind));
    }
  }
});
test('target helpers are never called and dependency values stay private', (t) => {
  const { file, audit, dir } = fixture(t);
  file(
    'scripts/validate-packs.mjs',
    "import {writeFileSync} from 'node:fs';writeFileSync('ran','1')",
  );
  file('_packs/one.yml', '');
  file('package.json', JSON.stringify({ repository: 'git+https://example.org/metadata' }));
  assert.equal(report(audit(), 0)['no-git-deps'].status, 'pass');
  assert.equal(existsSync(join(dir, 'ran')), false);
  for (const value of [
    'git+https://PRIVATE_MARKER@example.org/repo',
    'git+ssh://example.org/repo',
    'github:owner/repo',
    'owner/repo',
  ]) {
    file('package.json', JSON.stringify({ dependencies: { one: value } }));
    assert.equal(report(audit(), 1)['no-git-deps'].status, 'fail');
  }
  file('package.json', '{');
  assert.equal(report(audit(), 1)['no-git-deps'].status, 'fail');
  file('package.json', '{}');
  file(
    'package-lock.json',
    JSON.stringify({ packages: { one: { resolved: 'git+https://PRIVATE_MARKER' } } }),
  );
  report(audit(), 1);
});
test('workflow checks understand YAML syntax, nested paths and duplicated fields', (t) => {
  const { pin, file, audit } = fixture(t);
  const workflow = (ref) =>
    'jobs:\n  build:\n    steps:\n      - run: |\n          uses: fake/test@v2\n      - uses: ' +
    ref +
    ' # note\n';
  const path = file('.github/workflows/main.yaml', workflow('"actions/checkout@' + sha + '"'));
  assert.equal(pin('--check', path).status, 0);
  for (const text of [
    workflow("'actions/checkout@main'"),
    workflow('org/repo/sub@v1.2.3-beta'),
    workflow('owner/repo@v4'),
    workflow('org/repo@main') + '        uses: ./local\n',
    'jobs: {call: {uses: org/repo/.github/workflows/test.yml@main}}',
    'jobs: [',
  ]) {
    writeFileSync(path, text);
    assert.equal(pin('--check', path).status, 1);
    assert.equal(readFileSync(path, 'utf8'), text);
  }
  assert.equal(report(audit(), 1)['sha-pin'].status, 'fail');
});

test('pinning only changes action scalars and refuses partial resolutions', (t) => {
  const { file, pin, fake } = fixture(t);
  const workflow =
    '# 🚀\r\njobs:\r\n  build:\r\n    steps:\r\n      - run: "uses: org/repo@v3"\r\n      - uses: "org/repo/path@v1.2.3" # keep\r\n';
  const path = file('flow.yml', workflow);
  fake('gh', 'printf bad');
  assert.equal(pin(path).status, 1);
  assert.equal(readFileSync(path, 'utf8'), workflow);
  fake('gh', '[ "$2" = "repos/org/repo/commits/v1.2.3" ] || exit 2\nprintf ' + sha);
  assert.equal(pin('--dry-run', path).status, 0);
  assert.equal(readFileSync(path, 'utf8'), workflow);
  assert.equal(pin(path).status, 0);
  assert.equal(
    readFileSync(path, 'utf8'),
    workflow.replace('path@v1.2.3"', 'path@' + sha + '" # v1.2.3'),
  );
  assert.equal(pin('--check', path).status, 0);
  fake('gh', 'printf ' + 'b'.repeat(40));
  assert.equal(pin('--bump', path).status, 0);
  assert.match(readFileSync(path, 'utf8'), /@b{40}/);
});
