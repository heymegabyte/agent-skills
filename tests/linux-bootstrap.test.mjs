import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'bootstrap ')));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const bin = join(home, '.local/bin');
  const repo = join(home, 'ai/repos/agent-skills');
  const router = join(home, 'ai/tools/claw-router');
  const trace = join(home, 'trace');
  const env = { HOME: home, PATH: bin + ":" + process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(home, '.gitconfig'),
    GIT_ALLOW_PROTOCOL: 'file', GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'test@example.invalid',
    REAL_GIT: execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim() };
  function put(path, data) {
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, data);
  }
  const git = (...args) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' }).trim();
  function stub(tool, body) {
    const file = join(bin, tool);
    put(file, '#!/bin/sh\n' + body + '\n');
    chmodSync(file, 0o700);
  }
  for (const tool of ['gh','jq','codex','claude','openclaw','opencode','cr','loginctl']) stub(tool, 'exit 0');
  for (const tool of ['curl','npm']) stub(tool, 'exit 77');
  stub('gh', 'if [ "$1" = api ]; then printf "fixture\\n"; fi');
  stub('uname', 'printf "Linux\\n"');
  stub('git', 'case " $* " in *" fetch "*) exec "$REAL_GIT" -C "$2" fetch . HEAD;; esac\nexec "$REAL_GIT" "$@"');
  put(join(router, 'install.sh'), 'exit 0\n');
  put(join(repo, 'bootstrap/install-rtk.py'), 'from pathlib import Path\n(Path.home() / "trace").touch()\n');
  put(join(repo, 'control-plane/finish-setup.py'), '');
  put(join(repo, 'machines/.keep'), '');
  put(join(repo, 'control-plane/configure-host.py'), [
    'from pathlib import Path', 'import subprocess,json',
    'root=Path(__file__).resolve().parents[1]', 'profile=root/"machines/fixture.md"',
    'profile.write_text("fixture")', '(root/"unrelated").write_text("other work")',
    'subprocess.run(["git","add","unrelated"],cwd=root,check=True)',
    'dest=Path.home()/".config/agent-fleet/machine.json"', 'dest.parent.mkdir(parents=True,exist_ok=True)',
    'dest.write_text(json.dumps({"profile":str(profile),"machineId":"fixture"}))',
  ].join('\n'));
  for (const [dir, name] of [[repo, 'heymegabyte/agent-skills'], [router, 'dennisonbertram/claw-router']]) {
    git('-C', dir, 'init', '-q', '-b', 'main');
    git('-C', dir, 'remote', 'add', 'origin', 'https://github.com/' + name + '.git');
    git('-C', dir, 'add', '.');
    git('-C', dir, 'commit', '-qm', 'fixture');
  }
  const run = () => spawnSync('bash', [join(import.meta.dirname, '../bootstrap/linux.sh')],
    { cwd: home, env, encoding: 'utf8', timeout: 15000 });
  return { repo, git, run, trace, put, bin };
}

test('dirty, foreign and non-main checkouts never execute installation code', t => {
  for (const kind of ['dirty', 'foreign', 'branch']) {
    const f = fixture(t);
    if (kind === 'dirty') f.put(join(f.repo, 'work'), 'pending');
    if (kind === 'foreign') f.git('remote', 'set-url', 'origin', 'https://example.invalid/repo.git');
    if (kind === 'branch') f.git('switch', '-qc', 'work');
    assert.notEqual(f.run().status, 0);
    assert.ok(!existsSync(f.trace), kind);
  }
});

test('registration leaves unrelated staged work and existing executables alone', t => {
  const f = fixture(t);
  const before = readFileSync(join(f.bin, 'opencode'));
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(f.git('show', '--name-only', '--format=', 'HEAD'), 'machines/fixture.md');
  assert.equal(f.git('diff', '--cached', '--name-only'), 'unrelated');
  assert.deepEqual(readFileSync(join(f.bin, 'opencode')), before);
});
