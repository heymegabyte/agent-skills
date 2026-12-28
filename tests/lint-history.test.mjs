import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'lint history " '));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const project = join(base, 'sample');
  const logs = join(project, '.lint-history');
  const bin = join(base, 'bin');
  mkdirSync(join(bin, 'lib'), { recursive: true });
  mkdirSync(logs, { recursive: true });
  for (const name of ['lint-auto-improve.sh', 'lib/emit-json.sh']) {
    copyFileSync(new URL('../bin/' + name, import.meta.url), join(bin, name));
  }
  const stub = (name, body) => writeFileSync(join(bin, name), '#!/bin/sh\n' + body + '\n', { mode: 0o755 });
  stub('opencode', 'exit 70');
  stub('opencode-deepseek.sh', 'touch "' + base.replaceAll('"', '\\"') + '/called"; printf "rules: []\\n"');
  stub('semgrep', 'exit 1');
  const run = (...args) => spawnSync('bash', [join(bin, 'lint-auto-improve.sh'), 'sample', '--json', ...args], {
    cwd: base, encoding: 'utf8', env: { PATH: bin + ':/usr/bin:/bin:/opt/homebrew/bin', HOME: base },
  });
  function report(...args) {
    const r = run(...args);
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  }
  return { base, project, logs, run, report, stub };
}

test('empty, unrelated and subthreshold logs always yield zero without drafts', t => {
  const { logs, report, base } = fixture(t);
  rmSync(logs, { recursive: true });
  for (const content of [null, 'src/lib/file.ts\n'.repeat(3), 'plugin/foo\n'.repeat(2)]) {
    if (content) {
      mkdirSync(logs, { recursive: true });
      writeFileSync(join(logs, 'run.log'), content);
    }
    const result = report('--auto-draft');
    assert.deepEqual(result.proposals, []);
    assert.equal(result.summary.total, 0);
    assert.equal(result.summary.proposal_path, '');
    assert.equal(existsSync(join(base, 'called')), false);
  }
});

test('use one recent file inventory, rank IDs and preserve independent proposals', t => {
  const { logs, report, project, base } = fixture(t);
  const stale = join(logs, 'old.log');
  writeFileSync(stale, 'plugin/old\n'.repeat(10));
  utimesSync(stale, 1, 1);
  mkdirSync(join(logs, 'child'));
  writeFileSync(join(logs, 'child', 'other.log'), 'plugin/nested\n'.repeat(4));
  writeFileSync(join(logs, 'now.log'), '  1:2  error  issue in src/main.ts  @scope/no-any\n'.repeat(3) + 'plugin/foo\n'.repeat(4));
  symlinkSync('now.log', join(logs, 'link.log'));
  const a = report();
  assert.deepEqual(a.proposals, [{ pattern: 'plugin/foo', count: 4 }, { pattern: '@scope/no-any', count: 3 }]);
  assert.equal(a.summary.total, 2);
  const b = report();
  assert.notEqual(a.summary.proposal_path, b.summary.proposal_path);
  assert.match(readFileSync(join(project, a.summary.proposal_path), 'utf8'), /plugin\/foo/);
  assert.equal(existsSync(join(base, 'called')), false);
  assert.equal(existsSync(join(base, 'templates')), false);
});

test('stubbed validation retains the actual invalid path and failed drafts remain advisory', t => {
  const { logs, report, project, stub } = fixture(t);
  writeFileSync(join(logs, 'run.log'), 'plugin/foo\n'.repeat(3));
  const invalid = report('--auto-draft').summary;
  assert.match(invalid.draft_path, /\.yml\.invalid$/);
  assert.ok(existsSync(join(project, invalid.draft_path)));
  assert.equal(invalid.draft_validated, 0);
  stub('semgrep', 'exit 0');
  assert.equal(report('--auto-draft').summary.draft_validated, 1);
  stub('opencode-deepseek.sh', 'exit 1');
  assert.equal(report('--auto-draft').summary.draft_emitted, 0);
});

test('reject stray switches and linked history or output directories', t => {
  const { logs, run, base } = fixture(t);
  assert.equal(run('--oops').status, 2);
  writeFileSync(join(logs, 'run.log'), 'plugin/foo\n'.repeat(3));
  symlinkSync(base, join(logs, 'proposals'));
  assert.notEqual(run().status, 0);
  rmSync(logs, { recursive: true });
  symlinkSync(base, logs);
  assert.notEqual(run().status, 0);
});

test('text diagnostic formats count once and ranking stays bounded', t => {
  const { logs, report } = fixture(t);
  writeFileSync(join(logs, "knip-run.log"), "@scope/package\n".repeat(3));
  writeFileSync(join(logs, "jscpd-run.log"), "src/lib\n".repeat(3));
  const messages = [
    '❯❯❱ local.team.rule-id',
    '   ^-- SC2086 (info): double quote',
    'https://www.shellcheck.net/wiki/SC2086',
    '  1:2 warning  unused  no-unused-vars',
    '\u001b[31mplugin/foo\u001b[0m',
    'error unrelated ' + 'x-'.repeat(100) + '.js',
  ];
  writeFileSync(join(logs, 'now.log'), (messages.join('\n') + '\n').repeat(3));
  assert.deepEqual(report().proposals, ['SC2086', 'local.team.rule-id', 'no-unused-vars', 'plugin/foo']
    .map(pattern => ({ pattern, count: 3 })));
  writeFileSync(join(logs, 'many.log'), Array.from({ length: 25 }, (_, i) => ('plugin/rule' + i + '\n').repeat(5)).join(''));
  assert.equal(report().summary.total, 20);
});
