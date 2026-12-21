import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { GLOBAL_INSTRUCTION_SYNC } from '../bin/sync-fleet-harnesses.ts';
import { verifyHooks, verifyInstalled, verifyProjection } from '../bin/verify-provider-ownership.mjs';

const root = join(import.meta.dirname, '..');
const read = file => readFileSync(join(root, file), 'utf8');

test('ownership accepts native overlays and detects edits, omissions and duplicates', t => {
  const home = mkdtempSync(join(tmpdir(), 'ownership fixture '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  for (const path of ['.claude/CLAUDE.md', '.codex/AGENTS.md', '.gemini/GEMINI.md', '.config/opencode/AGENTS.md']) {
    mkdirSync(join(home, path, '..'), { recursive: true });
    writeFileSync(join(home, path), read(path.split('/').at(-1)));
  }
  verifyInstalled(home);
  const target = join(home, '.gemini/GEMINI.md');
  const overlay = '# Native defaults\n\n' + read('CLAUDE.md') + '\n## Local configuration\n';
  writeFileSync(target, overlay);
  verifyInstalled(home);
  for (const text of ['', overlay + overlay, overlay.replace('One owner per change', 'Different owners'),
    read('GEMINI.md').replace('exactly ONE', 'at least one')]) {
    writeFileSync(target, text);
    assert.throws(() => verifyInstalled(home), /GEMINI.md/);
    assert.equal(readFileSync(target, 'utf8'), text);
  }
  rmSync(target);
  assert.throws(() => verifyInstalled(home), /GEMINI.md/);
});

test('checkpoint hooks require the correct single command for each event', () => {
  const { hooks } = JSON.parse(read('hooks/hooks.json'));
  verifyHooks(hooks);
  for (const [name, handlers] of Object.entries(hooks)) {
    const handler = handlers[0].hooks[0];
    for (const invalid of [[], [...handlers, ...handlers], [{ hooks: [{}] }],
      [{ hooks: [handler, handler] }], [{ hooks: [{ ...handler, command: 'true' }] }]]) {
      assert.throws(() => verifyHooks({ ...hooks, [name]: invalid }), new RegExp(name));
    }
  }
});

test('fleet instruction projection runs twice and rejects duplicate output', () => {
  verifyProjection();
  const appendOnRepeat = GLOBAL_INSTRUCTION_SYNC + `
    if (fs.existsSync(path.join(home, "second"))) fs.appendFileSync(path.join(home, ".claude/CLAUDE.md"), "duplicate");
    fs.writeFileSync(path.join(home, "second"), "");
  `;
  assert.throws(() => verifyProjection(appendOnRepeat), /pass 2.*CLAUDE.md/);
});

test('shell verifier rejects missing test evidence, broken links and failed status commands', t => {
  const home = mkdtempSync(join(tmpdir(), 'ownership shell '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  writeFileSync(join(home, 'node'), `#!/bin/bash
case "$1" in
  bin/verify-provider-ownership.mjs) exit 0 ;;
  bin/audit-crosslinks.mjs) [[ "$2" = --ci && "$MODE" != broken ]] ;;
  bin/change-ownership.test.mjs)
    if [[ "$MODE" != empty ]]; then printf 'change-ownership.test: 14 passed, 0 failed\\n'; fi ;;
  *) exit 2 ;;
esac`, { mode: 0o700 });
  writeFileSync(join(home, 'openspec'), `#!/bin/bash
if [[ "$1" = list ]]; then
  printf '{"changes":[{"name":"active","status":"in-progress"},{"name":"done","status":"complete"}]}'
  [[ "$MODE" != failed ]]
fi`, { mode: 0o700 });
  for (const mode of ['ok', 'empty', 'broken', 'failed']) {
    const result = spawnSync('/bin/bash', [join(root, 'bin/verify-change-ownership.sh')], {
      cwd: home, env: { HOME: home, MODE: mode, PATH: home + ':/usr/bin:/bin' }, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, mode === 'ok' ? 0 : 1, result.stdout + result.stderr);
  }
});

test('compaction prompts the owner to verify all four records without writing them', t => {
  const home = mkdtempSync(join(tmpdir(), 'checkpoint-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = () => spawnSync('sh', [join(root, 'hooks/openspec-ownership-precompact.sh')], {
    cwd: home, env: { HOME: home, PATH: '/usr/bin:/bin' }, encoding: 'utf8',
  });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  for (const term of ['owner', 'progress', 'decisions', 'recommendations', 'verify']) {
    assert.ok(first.stdout.toLowerCase().includes(term), term);
  }
  const second = run();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stdout, first.stdout);
  assert.deepEqual(readdirSync(home), []);
});
