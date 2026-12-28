import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { runFleet55RepoMultiAxisConvergence as run } from '../bin/fleet-55-repo-multi-axis-converger.ts';

const generator = fileURLToPath(new URL('../bin/fleet-55-repo-multi-axis-converger.ts', import.meta.url));
const text = file => readFileSync(file, 'utf8');

function fixture(t, name = 'example.test') {
  const home = mkdtempSync(join(tmpdir(), 'fleet generator '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const reposRoot = join(home, 'repositories');
  const repo = join(reposRoot, name);
  mkdirSync(repo, { recursive: true });
  function put(path, content) {
    const file = join(repo, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  }
  return { repo, reposRoot, home, put };
}

test('linked parent directories cannot supply artifacts or receive writes', async t => {
  const { home, repo, reposRoot } = fixture(t);
  const outside = join(home, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'project.md'), 'external');
  symlinkSync(outside, join(repo, 'openspec'));
  mkdirSync(join(reposRoot, 'good.test'));
  for (const preserveCleanRepos of [['example.test'], []]) {
    const result = await run({ reposRoot, preserveCleanRepos });
    assert.equal(result.ok, false);
    assert.equal(result.openSpecConverged, 1);
    assert.deepEqual(readdirSync(outside), ['project.md']);
  }
});

test('linked HTML and dangling defaults leave adjacent files untouched', async t => {
  for (const mode of ['symbolic', 'hard', 'dangling']) {
    const { repo, home, reposRoot } = fixture(t);
    const outside = join(home, 'outside');
    if (mode === 'dangling') {
      symlinkSync(outside, join(repo, 'CLAUDE.md'));
    } else {
      writeFileSync(outside, '<head></head>');
      (mode === 'hard' ? linkSync : symlinkSync)(outside, join(repo, 'index.html'));
    }
    const result = await run({ reposRoot });
    if (mode === 'dangling') assert.throws(() => text(outside), { code: 'ENOENT' });
    else assert.equal(text(outside), '<head></head>');
    assert.equal(result.incompleteRepositories[0].failed, true);
  }
});

test('frontend public root receives custom discovery assets and missing defaults', async t => {
  const { repo, reposRoot, put } = fixture(t);
  const pub = join(repo, 'frontend/public');
  mkdirSync(pub, { recursive: true });
  put('public/robots.txt', 'User-agent: *\nDisallow: /private/\n');
  put('llms.txt', '# Custom\n');
  assert.equal((await run({ reposRoot })).ok, true);
  assert.equal(text(join(pub, 'robots.txt')), 'User-agent: *\nDisallow: /private/\n');
  assert.equal(text(join(pub, 'llms.txt')), '# Custom\n');
  assert.equal(text(join(pub, '.well-known/security.txt')), text(join(repo, 'public/.well-known/security.txt')));
  put('frontend/public/robots.txt', 'custom frontend');
  assert.equal((await run({ reposRoot })).ok, true);
  assert.equal(text(join(pub, 'robots.txt')), 'custom frontend');
});

test('invalid disclosure files remain unchanged and fail readiness', async t => {
  const { reposRoot, put } = fixture(t);
  for (const content of [
    'Contact: mailto:ops@example.test\nExpires: 2000-01-01T00:00:00Z\n',
    'Contact: mailto:ops@example.test\nExpires: 2099-02-29T00:00:00Z\n',
    'Contact: mailto:ops@example.test\nExpires: 2099-01-01T00:00:00Z\nExpires: broken date\n',
    'Expires: 2099-01-01T00:00:00Z\n',
    'Contact: mailto:ops@example.test\nExpires: tomorrow\n',
  ]) {
    const path = put('public/.well-known/security.txt', content);
    const report = await run({ reposRoot });
    assert.equal(report.securityTxtConverged, 0);
    assert.equal(text(path), content);
    assert.deepEqual(report.incompleteRepositories[0].missing, ['securityTxtReady']);
  }
});

test('repeated preservation options accumulate and duplicate roots fail before writes', t => {
  const { repo, reposRoot, home } = fixture(t);
  const second = join(reposRoot, 'second.test');
  mkdirSync(second);
  for (const args of [
    ['--preserve-clean', 'example.test', '--preserve-clean', 'second.test'],
    ['--root', reposRoot],
  ]) {
    const result = spawnSync(process.execPath, [generator, '--root', reposRoot, ...args],
      { cwd: home, env: { HOME: home }, timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.deepEqual(readdirSync(repo), []);
    assert.deepEqual(readdirSync(second), []);
  }
});

test('invalid domain names cannot inject generated content', async t => {
  const { repo, reposRoot } = fixture(t, 'bad\nname');
  assert.equal((await run({ reposRoot })).ok, false);
  assert.deepEqual(readdirSync(repo), []);
});

test('bootstrap preserves consumer authentication and shell configuration', async t => {
  for (const [name, path, content] of [
    ['bricklabor.com', 'workers/main/src/features/voice-ai-intake/routes.ts', 'const expected = c.env.ELEVENLABS_TOOL_BEARER;'],
    ['bricklabor.com', 'workers/main/src/features/voice-ai-intake/service.ts', 'const agentId = e.ELEVENLABS_AGENT_ID?.trim();'],
    ['install.doctor', 'home/dot_config/shell/private_private.sh.tmpl', '### Elevenlabs\n'],
  ]) {
    const { reposRoot, put } = fixture(t, name);
    const file = put(path, content);
    assert.equal((await run({ reposRoot })).ok, true);
    assert.equal(text(file), content);
  }
});

test('generated HTML confines speculative loading to marked links and sets consent first', async t => {
  const { reposRoot, put } = fixture(t);
  const index = put('index.html', '<head><script src="/tags.js"></script></head><body>consent preferences<!-- ad_storage --></body>');
  assert.equal((await run({ reposRoot })).ok, true);
  const html = text(index);
  assert.ok(html.indexOf("gtag('consent','default'") >= 0);
  assert.ok(html.indexOf("gtag('consent','default'") < html.indexOf('/tags.js'));
  assert.match(html, /selector_matches.*data-prefetch/);
  assert.equal((await run({ reposRoot })).htmlFilesEnhancedTotal, 0);
});
