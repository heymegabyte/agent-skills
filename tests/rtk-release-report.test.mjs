import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const command = 'python3 -B bootstrap/report-rtk-release.py';

test('manual version report includes the independent RTK check', () => {
  const workflow = readFileSync(join(cwd, '.github/workflows/version-drift-check.yml'), 'utf8');
  assert.ok(workflow.includes(command + ' >> "$GITHUB_STEP_SUMMARY"'));
});

test('RTK release report checks both pins even after a new stable release', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rtk-report-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [active, staged] = JSON.parse(
    execFileSync(
      'python3',
      [
        '-B',
        '-c',
        `
import json,runpy
m=runpy.run_path("bootstrap/install-rtk.py")
def release(version,revision,artifacts):
    return dict(tag_name="v"+version,draft=False,prerelease=False,assets=[
        dict(name="rtk-oss-"+target+".tar.gz",digest="sha256:"+digest)
        for target,digest in artifacts.values()])
print(json.dumps([release(m["VERSION"],m["SOURCE_REVISION"],m["ARTIFACTS"]),release(*m["CANDIDATE"])]))
`,
      ],
      { cwd, encoding: 'utf8' },
    ),
  );
  writeFileSync(
    join(dir, 'gh'),
    `#!/bin/sh
set -eu
test "$1" = api
case "$2" in
  repos/rtk-ai/rtk/releases/latest|repos/rtk-ai/rtk/releases/tags/v*) cat "$FIXTURES/$(basename "$2")" ;;
  *) exit 2 ;;
esac
`,
    { mode: 0o700 },
  );
  const run = (latest, pin = active) => {
    for (const [name, value] of [
      ['latest', latest],
      [active.tag_name, pin],
      [staged.tag_name, staged],
    ])
      writeFileSync(join(dir, name), JSON.stringify(value));
    return spawnSync('python3', ['-B', 'bootstrap/report-rtk-release.py'], {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      env: { PATH: dir + ':' + process.env.PATH, FIXTURES: dir },
    });
  };
  const newer = { ...staged, tag_name: 'v9999.0.0' };
  for (const latest of [active, staged, newer]) {
    const result = run(latest);
    assert.equal(result.status, 0, result.stderr);
    for (const row of [active, staged, latest]) assert.ok(result.stdout.includes(row.tag_name));
    assert.equal(result.stdout.includes('Compatibility review required'), latest === newer);
  }
  const [first, ...rest] = active.assets;
  for (const pin of [
    { ...active, assets: rest },
    { ...active, assets: [first, first, ...rest] },
    { ...active, assets: [{ ...first, digest: 'sha256:' + '0'.repeat(64) }, ...rest] },
    staged,
  ])
    assert.equal(run(newer, pin).status, 1);
  for (const invalid of [
    { ...newer, draft: true },
    { ...newer, prerelease: true },
    { ...newer, tag_name: 'v1.2.3\n# fake' },
    null,
  ])
    assert.equal(run(invalid).status, 1);
});
