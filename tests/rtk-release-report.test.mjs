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

test('RTK release report checks both pins even after a new stable release', async (t) => {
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
    return dict(tag_name="v"+version,draft=False,prerelease=False,target_commitish=revision,assets=[
        dict(name="rtk-oss-"+target+".tar.gz",state="uploaded",size=1024,digest="sha256:"+digest)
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
test "$3" = --hostname
test "$4" = github.com
case "$2" in
  repos/rtk-ai/rtk/releases/latest|repos/rtk-ai/rtk/releases/tags/v*) cat "$FIXTURES/$(basename "$2")" ;;
  repos/rtk-ai/rtk/git/ref/tags/v*) cat "$FIXTURES/ref-$(basename "$2")" ;;
  repos/rtk-ai/rtk/git/tags/*) cat "$FIXTURES/object-$(basename "$2")" ;;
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
  const ref = release => ({ ref: 'refs/tags/' + release.tag_name, object: { type: 'commit', sha: release.target_commitish } });
  const setRef = (release, data) => writeFileSync(join(dir, 'ref-' + release.tag_name), JSON.stringify(data));
  setRef(active, ref(active));
  setRef(staged, ref(staged));
  const newer = { ...staged, tag_name: 'v9999.0.0' };
  for (const latest of [active, staged, newer]) {
    const result = run(latest);
    assert.equal(result.status, 0, result.stderr);
    for (const row of [active, staged, latest]) assert.ok(result.stdout.includes(row.tag_name));
    for (const pin of [active, staged]) assert.ok(result.stdout.includes(pin.target_commitish));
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
  for (const release of [active, staged]) {
    await t.test('current Git target for ' + release.tag_name, () => {
      const id = 'a'.repeat(40);
      const path = join(dir, 'object-' + id);
      const annotated = { ...ref(release), object: { type: 'tag', sha: id } };
      const object = { sha: id, object: ref(release).object };
      try {
        setRef(release, { ...ref(release), object: { type: 'commit', sha: '0'.repeat(40) } });
        assert.equal(run(newer).status, 1);
        setRef(release, { ...ref(release), ref: 'refs/tags/unrelated' });
        assert.equal(run(newer).status, 1);
        const duplicate = '{"ref":"wrong",' + JSON.stringify(ref(release)).slice(1);
        writeFileSync(join(dir, 'ref-' + release.tag_name), duplicate);
        assert.equal(run(newer).status, 1);
        setRef(release, annotated);
        const missing = run(newer);
        assert.equal(missing.status, 1);
        assert.ok(missing.stdout.includes((release === active ? staged : active).target_commitish));
        for (const bad of [{ ...object, sha: 'b'.repeat(40) }, { ...object, object: annotated.object }]) {
          writeFileSync(path, JSON.stringify(bad));
          assert.equal(run(newer).status, 1);
        }
        writeFileSync(path, JSON.stringify(object));
        assert.equal(run(newer).status, 0);
      } finally {
        setRef(release, ref(release));
        rmSync(path, { force: true });
      }
    });
  }
  await t.test('resolve at most four tag objects', () => {
    let target = ref(active).object;
    try {
      for (let i = 1; i <= 5; i++) {
        const sha = String(i).repeat(40);
        writeFileSync(join(dir, 'object-' + sha), JSON.stringify({ sha, object: target }));
        target = { type: 'tag', sha };
        setRef(active, { ...ref(active), object: target });
        if (i >= 4) assert.equal(run(newer).status, i === 4 ? 0 : 1);
      }
    } finally {
      setRef(active, ref(active));
    }
  });
  for (const change of [{ state: 'starter' }, { size: 0 }, { size: true }, { size: undefined }]) {
    await t.test('reject incomplete archive ' + JSON.stringify(change), () => {
      assert.equal(run(newer, { ...active, assets: [{ ...first, ...change }, ...rest] }).status, 1);
    });
  }
});
