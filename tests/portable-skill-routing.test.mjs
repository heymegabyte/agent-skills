import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createLocalSliceSkillRouter } from '../bin/local-slice-skill-router.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'portable route '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('portable triggers and explicit names reach the real local guidance reader', async t => {
  const checkout = temporary(t);
  const route = createLocalSliceSkillRouter(root);
  for (const [prompt, id] of [
    ['Use $hyperframes-cli for a preview', 'skills/hyperframes-cli'],
    ['Check the GitHub API', 'skills/github'],
    ['Research blog publishing', 'skills/blog-publishing'],
    ['Use $quality-and-verification', '07-quality-and-verification'],
  ]) {
    const matches = await route({ checkout, prompt, topic: 'Inspect' });
    const match = matches.find(item => item.id === id);
    assert.ok(match, JSON.stringify(matches.map(item => item.id)));
    assert.ok(match.guidance.startsWith('---'));
    assert.ok(match.guidance.length <= 8000);
  }
});

test('the live discovery set contains each public source once and no client copies', t => {
  const dir = temporary(t);
  const paths = JSON.parse(execFileSync('python3', ['-B', '-c', [
    'import json,runpy',
    'router=runpy.run_path("bin/skill-router.py")',
    'print(json.dumps([s["path"] for s in router["discover_skills"]() if s["type"]=="skill"]))',
  ].join('\n')], { cwd: root, env: { ...process.env, AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir } }));
  const expected = execFileSync('git', ['ls-files', '-z', '*SKILL.md'], { cwd: root, encoding: 'utf8' })
    .split('\0').filter(path => /^(?:skills\/)?[^/.][^/]*\/SKILL\.md$/.test(path));
  assert.deepEqual(paths.sort(), expected.sort());
});

test('the guidance reader rejects traversal and escaped portable files', async t => {
  const checkout = temporary(t);
  const host = join(checkout, 'host');
  mkdirSync(join(host, 'bin'), { recursive: true });
  mkdirSync(join(host, 'skills/demo'), { recursive: true });
  writeFileSync(join(checkout, 'outside'), 'outside');
  symlinkSync(join(checkout, 'outside'), join(host, 'skills/demo/SKILL.md'));
  const route = createLocalSliceSkillRouter(host);
  for (const id of ['skills/../demo', 'skills/demo']) {
    writeFileSync(join(host, 'bin/skill-router.py'),
      'print(' + JSON.stringify(JSON.stringify({ selected: [{ id, reason: 'trigger-match' }] })) + ')');
    await assert.rejects(route({ checkout, prompt: 'check', topic: 'test' }),
      id === 'skills/demo' ? /escapes the approved root/ : /Invalid routed skill ID/);
  }
});
