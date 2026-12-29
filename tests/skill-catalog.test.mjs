import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, linkSync, renameSync, statSync, symlinkSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(file, 'utf8');
const plugin = JSON.parse(read(join(root, '.claude-plugin/plugin.json')));
function copyFixture(source, target) {
  cpSync(source, target, { recursive: true, filter: path => basename(path) !== 'node_modules' });
}

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ['bin/gen-codex-skills.mjs', 'bin/gen-harness-manifests.mjs', 'bin/lib',
    '.claude-plugin', '.codex-plugin', '.opencode', '.kimi-plugin', '.agents', 'policies', 'rules', ...plugin.skills]) {
    copyFixture(join(root, path), join(dir, path));
  }
  return dir;
}
function run(cwd, name, ...args) {
  return spawnSync(process.execPath, ['bin/gen-' + name + '.mjs', ...args], { cwd, encoding: 'utf8' });
}

test('catalog fixtures skip installed dependencies while preserving similar names', t => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-copy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'source');
  const target = join(dir, 'target');
  const installs = ['node_modules', '.opencode/node_modules'];
  for (const path of installs) {
    mkdirSync(join(source, path), { recursive: true });
    writeFileSync(join(source, path, 'installed'), 'local');
  }
  writeFileSync(join(source, '.opencode/package.json'), '{}');
  writeFileSync(join(source, 'node_modules.md'), 'guide');
  copyFixture(source, target);
  for (const path of installs) {
    assert.throws(() => statSync(join(target, path)), { code: 'ENOENT' });
    assert.equal(read(join(source, path, 'installed')), 'local');
  }
  assert.equal(read(join(target, '.opencode/package.json')), '{}');
  assert.equal(read(join(target, 'node_modules.md')), 'guide');
});

test('every Claude entry has a portable directory and a source link', () => {
  for (const path of plugin.skills) {
    const dir = path.slice(2);
    const name = read(join(root, dir, 'SKILL.md')).match(/^name: ["']?([a-z0-9-]+)/m)[1];
    const text = read(join(root, '.agents/skills', name, 'SKILL.md'));
    assert.ok(text.includes('](../../../' + dir + '/SKILL.md)'));
    assert.doesNotMatch(text, /^compatibility:\s*\n|^source:/m);
    assert.match(text, /^metadata:\n  source:/m);
  }
  assert.ok(plugin.skills.includes('./paperclip-stage-verdict'));
  assert.ok(plugin.skills.includes('./paperclip-operations'));
  assert.ok(!plugin.skills.includes('./paperclip'));
  assert.match(read(join(root, 'skills/paperclip/SKILL.md')), /\.\.\/\.\.\/paperclip-operations\/SKILL\.md/);
  assert.ok(plugin.skills.includes('./mcp-estate-control-plane'));
});

test('check rejects altered metadata and never rewrites files', t => {
  const cwd = fixture(t);
  const file = join(cwd, '.kimi-plugin/plugin.json');
  const ok = run(cwd, 'harness-manifests', '--check');
  assert.equal(ok.status, 0, ok.stderr);
  const altered = JSON.stringify({ ...JSON.parse(read(file)), version: '0.0.0' });
  writeFileSync(file, altered);
  assert.equal(run(cwd, 'harness-manifests', '--check').status, 1);
  assert.equal(read(file), altered);
});

test('missing references fail both generators before writing', t => {
  const cwd = fixture(t);
  rmSync(join(cwd, '07-quality-and-verification/accessibility-gate.md'));
  for (const script of ['codex-skills', 'harness-manifests']) {
    const result = run(cwd, script);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /accessibility-gate.md/);
  }
});

test('unowned flat files survive refresh and collisions fail safely', t => {
  const cwd = fixture(t);
  const file = join(cwd, '.agents/skills/local.md');
  writeFileSync(file, 'local');
  const refresh = run(cwd, 'codex-skills');
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.equal(read(file), 'local');
  const collision = join(cwd, '.agents/skills/01-operating-system.md');
  writeFileSync(collision, 'manual');
  assert.equal(run(cwd, 'codex-skills').status, 1);
  assert.equal(read(collision), 'manual');
});

test('category metadata routes every top-level document exactly once', async () => {
  const { discoverSkills } = await import('../bin/lib/skill-catalog.mjs');
  const { readdirSync } = await import('node:fs');
  const router = read(join(root, '_router.md'));
  for (const {dir, description, referencePaths} of discoverSkills(root)) {
    if (!/^\d\d-/.test(dir)) continue;
    assert.match(description, /^Use when /, dir);
    const docs = readdirSync(join(root, dir)).filter(name => name.endsWith('.md') && name !== 'SKILL.md');
    assert.deepEqual(referencePaths.slice().sort(), docs.map(file => dir + '/' + file).sort());
    const line = router.split('\n').find(line => line.startsWith('- **' + dir.slice(0, 2) + ' —'));
    assert.ok(line, dir);
    assert.deepEqual([...line.matchAll(/`([^`]+)`/g)].map(m => m[1]+'.md').sort(), docs.sort());
  }
});

test('project entries share client-neutral routing without assigning Codex to OpenCode', () => {
  const names = ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md', 'CODEX.md'];
  const entries = names.map(file => read(join(root, file)));
  const blocks = entries.map(text => text.match(/^## Shared provider contract\n([\s\S]*?)\n\n/m)?.[1].trim());
  for (const block of blocks) {
    assert.ok(block?.includes('rules/agent-provider-policy.md'));
    assert.ok(block.includes('_router.md'));
    assert.equal(block, blocks[0]);
  }
  assert.doesNotMatch(entries[0], /this harness = Codex/);
});

test('both mirror layouts rebase sibling guides with anchors, leaving other URLs intact', t => {
  const cwd = fixture(t);
  const dir = '10-experience-and-design-system';
  const src = join(cwd, dir, 'SKILL.md');
  writeFileSync(src, read(src) + '\n[Tokens](./design-tokens.md#color) [More](https://example.org/design-tokens.md)\n');
  const result = run(cwd,'codex-skills');
  assert.equal(result.status, 0, result.stderr);
  for (const [file, prefix] of [[dir + '.md','../../'],['experience-and-design-system/SKILL.md','../../../']]) {
    const body = read(join(cwd, '.agents/skills', file));
    assert.ok(body.includes('[Tokens](' + prefix + dir + '/design-tokens.md#color)'));
    assert.ok(body.includes('[More](https://example.org/design-tokens.md)'));
  }
});

test('both mirror layouts decode YAML and retain compatibility and guide links', t => {
  const cwd = fixture(t);
  const dir = '10-experience-and-design-system';
  const src = join(cwd, dir, 'SKILL.md');
  const header = [
    '---', 'name: experience-and-design-system # routing', 'description: >-',
    '  Build pages', '  with 🚀 and #colors.', "license: 'Reader''s license' # details",
    'compatibility: "Node 24"', 'submodules:', '  # always include the guide',
    '  - "design-tokens.md" # tokens', '---', '', '  ', '    Body', '---', 'name: example',
  ];
  writeFileSync(src, header.join('\r\n'));
  for (const script of ['codex-skills', 'harness-manifests']) {
    const result = run(cwd, script);
    assert.equal(result.status, 0, result.stderr);
  }
  for (const [file, prefix] of [[dir + '.md', '../../'], ['experience-and-design-system/SKILL.md', '../../../']]) {
    const body = read(join(cwd, '.agents/skills', file));
    assert.match(body, /^description: "Build pages with 🚀 and #colors\."$/m);
    assert.match(body, /^license: "Reader's license"$/m);
    assert.match(body, /^compatibility: "Node 24"$/m);
    assert.ok(body.includes('[design-tokens.md](' + prefix + dir + '/design-tokens.md)'));
    assert.match(body, /^Resolve bundled files[^\n]+\n\n    Body\n---\nname: example$/m);
  }
});

test('invalid source metadata stops both generators before any refresh', t => {
  const cwd = fixture(t);
  const path = '01-operating-system/SKILL.md';
  const target = join(cwd, '.agents/skills/01-operating-system.md');
  const before = read(target);
  for (const extra of ['name: changed', 'description: repeated', 'metadata: {key: true}',
    'compatibility: [cli]', 'submodules: [false]', 'submodules: ["../outside.md"]']) {
    writeFileSync(join(cwd, path), ['---', 'name: operating-system', 'description: Valid', extra, '---', 'Changed'].join('\n'));
    for (const script of ['codex-skills', 'harness-manifests']) {
      const result = run(cwd, script);
      assert.equal(result.status, 1, script + ' accepted ' + extra);
      assert.ok(result.stderr.includes(path), result.stderr);
      assert.equal(read(target), before);
    }
  }
});

test('audit commands handle quoted fields, CRLF and flow lists without skipping missing files', t => {
  const cwd = fixture(t);
  const path = join(cwd, '02-goal-and-brief/SKILL.md');
  const audit = command => spawnSync('bash', ['bin/check-skill-' + command + '.sh', '--json'], { cwd, encoding: 'utf8' });
  for (const command of ['required-fields', 'submodules']) {
    const script = 'bin/check-skill-' + command + '.sh';
    cpSync(join(root, script), join(cwd, script));
  }
  const source = read(path).replace('priority:', '"priority":').replace('submodules: []', 'submodules: ["lost.md"]');
  writeFileSync(path, source.replaceAll('\n', '\r\n'));
  const fields = audit('required-fields');
  assert.equal(fields.status, 0, fields.stdout + fields.stderr);
  const missing = audit('submodules');
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.equal(JSON.parse(missing.stdout).drift[0].submodule, 'lost.md');
  writeFileSync(path, source.replace('["lost.md"]', '["lost.md", "lost.md"]'));
  assert.equal(audit('submodules').status, 1);
  writeFileSync(path, source.replace('"priority": 2', '"priority": null'));
  assert.equal(JSON.parse(audit('required-fields').stdout).drift[0].missing, 'priority');
});

test('pack audit counts every category and resolves quoted pack claims', t => {
  const cwd = fixture(t);
  copyFixture(join(root, '_packs'), join(cwd, '_packs'));
  const script = 'bin/check-skill-pack-claim.sh';
  cpSync(join(root, script), join(cwd, script));
  const check = () => spawnSync('bash', [script, '--json'], { cwd, encoding: 'utf8' });
  const result = check();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.total_skills, plugin.skills.filter(x => /^\.\/\d\d-/.test(x)).length);
  assert.match(result.stdout, /"exit":0/);
  const src = join(cwd, '28-cf-integrations-reference/SKILL.md');
  writeFileSync(src, read(src).replace(/^pack:.*$/m, "pack: 'unknown' # no matching pack"));
  const invalid = check();
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).drift[0].kind, 'pack_file_missing');
});

test('blog requirements retain every ID without unsupported delivery claims', () => {
  const rows = JSON.parse(read(join(root, 'skills/blog-publishing/requirement-manifest.json')));
  assert.equal(rows.length, 360);
  const summaries = new Set();
  const categories = new Map();
  for (const [index, row] of rows.entries()) {
    const category = 'ABCDEFGHIJKL'[Math.floor(index / 30)];
    assert.equal(row.id, category + String(index % 30 + 1).padStart(2, '0'));
    assert.equal(row.category, category);
    assert.ok(row.categoryTitle.trim() && row.summary.trim());
    if (!categories.has(category)) categories.set(category, row.categoryTitle);
    assert.equal(row.categoryTitle, categories.get(category));
    summaries.add(row.summary.trim());
    // Promote individual rows only with a corresponding executable evidence check.
    assert.equal(row.status, 'unverified', row.id);
    assert.equal(row.implementationModule, null, row.id);
    assert.equal(row.verificationTest, null, row.id);
  }
  assert.equal(summaries.size, rows.length);
  assert.equal(new Set(categories.values()).size, 12);
});

test('both generators reject linked sources and references before refresh', t => {
  const cwd = fixture(t);
  const mirror = join(cwd, '.agents/skills/01-operating-system.md');
  const before = statSync(mirror).mtimeMs;
  for (const path of ['01-operating-system', '01-operating-system/SKILL.md', 'paperclip-operations',
    '07-quality-and-verification/accessibility-gate.md', 'mcp-estate-control-plane/references',
    'mcp-estate-control-plane/references/architecture.md', 'skills/github/client.ts', 'skills/github/references',
    'skills/github/SKILL.md', 'skills']) {
    const file = join(cwd, path);
    const saved = join(cwd, 'saved');
    renameSync(file, saved);
    symlinkSync(saved, file);
    for (const script of ['codex-skills', 'harness-manifests']) {
      const result = run(cwd, script);
      assert.equal(result.status, 1, path);
      assert.match(result.stderr, /Symlink/);
      assert.equal(statSync(mirror).mtimeMs, before);
    }
    rmSync(file);
    renameSync(saved, file);
  }
});

test('mistyped check flags preserve stale files', t => {
  const cwd = fixture(t);
  const stale = join(cwd, '.agents/skills/stale.md');
  const content = read(join(cwd, '.agents/skills/01-operating-system.md'));
  writeFileSync(stale, content);
  for (const args of [['--chek'], ['--check', '--check']]) {
    assert.equal(run(cwd, 'codex-skills', ...args).status, 2);
    assert.equal(read(stale), content);
  }
  assert.equal(run(cwd, 'codex-skills').status, 0);
  assert.throws(() => read(stale), { code: 'ENOENT' });
});

test('refresh preserves hard link peers and untouched mirror timestamps', t => {
  const cwd = fixture(t);
  const file = join(cwd, '.agents/skills/01-operating-system.md');
  const other = join(cwd, '.agents/skills/operating-system/SKILL.md');
  const before = statSync(other).mtimeMs;
  const peer = join(cwd, 'peer');
  const original = read(file);
  linkSync(file, peer);
  writeFileSync(file, original + 'drift');
  assert.equal(run(cwd, 'codex-skills').status, 0);
  assert.equal(read(peer) === original + 'drift', true);
  assert.equal(read(file), original);
  assert.equal(statSync(other).mtimeMs, before);
});

test('mirror generation rejects linked ancestors and stale skill files', t => {
  const cwd = fixture(t);
  for (const path of ['.agents', '.agents/skills/operating-system/SKILL.md']) {
    const file = join(cwd, path);
    renameSync(file, file + '.saved');
    symlinkSync(file + '.saved', file);
    const result = run(cwd, 'codex-skills');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Symlink/);
    rmSync(file);
    renameSync(file + '.saved', file);
  }
  const source = join(cwd, '.agents/skills/operating-system/SKILL.md');
  const stale = join(cwd, '.agents/skills/retired.md');
  symlinkSync(source, stale);
  const result = run(cwd, 'codex-skills');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Symlink/);
  assert.equal(read(stale), read(source));
});

test('quoted mirror examples never authorize replacement or deletion', t => {
  const cwd = fixture(t);
  const mirrors = join(cwd, '.agents/skills');
  const generated = read(join(mirrors, '01-operating-system.md'));
  const example = '# Handwritten\n\n~~~md\n' + generated + '\n~~~\n';
  for (const file of ['01-operating-system.md', 'operating-system/SKILL.md']) {
    const target = join(mirrors, file);
    const prior = read(target);
    writeFileSync(target, example);
    const result = run(cwd, 'codex-skills');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /manually maintained/);
    assert.equal(read(target), example);
    writeFileSync(target, prior);
  }
});

test('stale pruning preserves authored Markdown and recognizes CRLF mirrors', t => {
  const cwd = fixture(t);
  const mirrors = join(cwd, '.agents/skills');
  const generated = read(join(mirrors, '01-operating-system.md'));
  const retired = join(mirrors, 'retired.md');
  const manual = join(mirrors, 'notes.md');
  const example = '# Manual\n\n~~~md\n' + generated + '\n~~~\n';
  writeFileSync(retired, generated.replaceAll('\n', '\r\n'));
  writeFileSync(manual, example);
  const result = run(cwd, 'codex-skills');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(manual), example);
  assert.throws(() => read(retired), { code: 'ENOENT' });
});

test('mirror provenance must be in the opening header and the banner must follow it', t => {
  const cwd = fixture(t);
  const target = join(cwd, '.agents/skills/01-operating-system.md');
  const generated = read(target);
  for (const edited of [
    generated.replace('  source:', '  author:'),
    generated.replace('<!-- GENERATED', 'Manual introduction\n\n<!-- GENERATED'),
    generated.replace('heymegabyte/agent-skills', 'unrelated/project'),
  ]) {
    assert.notEqual(edited, generated);
    writeFileSync(target, edited);
    const runResult = run(cwd, 'codex-skills');
    assert.match(runResult.stderr, /manually maintained/);
    assert.equal(read(target), edited);
  }
});

test('release discovery includes each real nested skill and skips only canonical aliases', async () => {
  const { discoverSkills } = await import('../bin/lib/skill-catalog.mjs');
  const { readdirSync } = await import('node:fs');
  const nested = readdirSync(join(root, 'skills'), { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
    .map(e => 'skills/' + e.name).sort();
  const release = discoverSkills(root);
  assert.ok(nested.includes('skills/bitwarden'));
  assert.deepEqual(release.filter(s => s.dir.startsWith('skills/')).map(s => s.dir), nested);
  assert.deepEqual(plugin.skills, release.map(s => './' + s.dir));
  const codex = JSON.parse(read(join(root, '.codex-plugin/plugin.json')));
  for (const skill of release) {
    for (const asset of skill.assetPaths) assert.ok(codex.files.includes(asset), asset);
    const relative = join('skills', skill.name, 'SKILL.md');
    assert.equal(read(join(root, '.claude', relative)), read(join(root, '.agents', relative)));
  }
});

test('new nested skill rebases parent, reference and script links in both project clients', t => {
  const cwd = fixture(t);
  const source = join(cwd, 'skills/new-tool');
  mkdirSync(join(source, 'references'), { recursive: true });
  mkdirSync(join(source, 'scripts'));
  writeFileSync(join(source, 'references/test.md'), 'Test.\n');
  writeFileSync(join(source, 'scripts/test.py'), '# Test.\n');
  writeFileSync(join(source, 'SKILL.md'), [
    '---', 'name: new-tool', 'description: Test.', '---', '[Guide](./references/test.md#one)',
    '[Root](../../paperclip-operations/SKILL.md)', '[Peer](../paperclip/SKILL.md)',
    '[Script](scripts/test.py)', '[HTTP](https://example.org/file.md)',
  ].join('\n'));
  const result = run(cwd, 'codex-skills');
  assert.equal(result.status, 0, result.stderr);
  for (const client of ['.agents', '.claude']) {
    const text = read(join(cwd, client, 'skills/new-tool/SKILL.md'));
    assert.ok(text.includes('[Guide](../../../skills/new-tool/references/test.md#one)'));
    assert.ok(text.includes('[Root](../../../paperclip-operations/SKILL.md)'));
    assert.ok(text.includes('[Peer](../../../skills/paperclip/SKILL.md)'));
    assert.ok(text.includes('[Script](../../../skills/new-tool/scripts/test.py)'));
    assert.ok(text.includes('[HTTP](https://example.org/file.md)'));
  }
  rmSync(source, { recursive: true });
  assert.equal(run(cwd, 'codex-skills').status, 0);
  for (const client of ['.agents', '.claude']) {
    assert.throws(() => read(join(cwd, client, 'skills/new-tool/SKILL.md')), { code: 'ENOENT' });
  }
});

test('reject nested source conflicts and preflight both project directories before writing', t => {
  const cwd = fixture(t);
  const skills = join(cwd, 'skills');
  mkdirSync(skills, { recursive: true });
  symlinkSync('../01-operating-system', join(skills, 'operating-system'));
  assert.equal(run(cwd, 'codex-skills').status, 0);
  const canonical = join(cwd, '.agents/skills/operating-system/SKILL.md');
  const before = read(canonical);
  const source = join(cwd, '01-operating-system/SKILL.md');
  writeFileSync(source, read(source) + '\nChange.\n');
  const conflict = join(skills, 'operating-system');
  rmSync(conflict);
  symlinkSync('/outside', conflict);
  assert.match(run(cwd, 'codex-skills').stderr, /Symlink/);
  rmSync(conflict);
  mkdirSync(conflict);
  writeFileSync(join(conflict, 'SKILL.md'), read(source));
  assert.match(run(cwd, 'codex-skills').stderr, /Duplicate skill name/);
  rmSync(conflict, { recursive: true });
  const numbered = join(skills, '01-operating-system');
  mkdirSync(numbered);
  writeFileSync(join(numbered, 'SKILL.md'), '---\nname: 01-operating-system\ndescription: Test.\n---\n');
  assert.match(run(cwd, 'codex-skills').stderr, /Duplicate flat skill filename/);
  rmSync(numbered, { recursive: true });
  const linked = join(skills, 'bitwarden', 'linked-script.py');
  symlinkSync(source, linked);
  assert.match(run(cwd, 'codex-skills').stderr, /Symlink/);
  rmSync(linked);
  const peer = join(cwd, '.claude/skills/operating-system/SKILL.md');
  writeFileSync(peer, 'manual');
  assert.match(run(cwd, 'codex-skills').stderr, /manually maintained/);
  rmSync(peer);
  symlinkSync(canonical, peer);
  assert.match(run(cwd, 'codex-skills').stderr, /Symlink/);
  assert.equal(read(canonical), before);
});

test('adding a nested skill reconciles release lists without altering unrelated metadata', t => {
  const cwd = fixture(t);
  for (const path of ['bin/sync-release-catalog.mjs', 'package.json', 'jsr.json', 'llms.txt']) {
    copyFixture(join(root, path), join(cwd, path));
  }
  const sync = (...args) => spawnSync(process.execPath, ['bin/sync-release-catalog.mjs', ...args], { cwd, encoding: 'utf8' });
  const file = join(cwd, '.claude-plugin/plugin.json');
  const before = read(file);
  const temp = join(cwd, 'skills/temporary-example');
  mkdirSync(temp);
  writeFileSync(join(temp, 'SKILL.md'), '---\nname: temporary-example\ndescription: New skill\n---\nExample\n');
  assert.equal(sync('--check').status, 1);
  assert.equal(sync('--writ').status, 2);
  assert.equal(read(file), before);
  const guide = join(cwd, 'llms.txt');
  renameSync(guide, guide + '.old');
  symlinkSync(guide + '.old', guide);
  assert.equal(sync('--write').status, 1);
  assert.equal(read(file), before);
  rmSync(guide);
  renameSync(guide + '.old', guide);
  const wrote = sync('--write');
  assert.equal(wrote.status, 0, wrote.stderr);
  const updated = JSON.parse(read(file));
  assert.ok(updated.skills.includes('./skills/temporary-example'));
  assert.deepEqual({ ...updated, skills: plugin.skills }, plugin);
  assert.ok(read(guide).includes('](skills/temporary-example/SKILL.md)'));
  for (const list of [JSON.parse(read(join(cwd, 'package.json'))).files, JSON.parse(read(join(cwd, 'jsr.json'))).publish.include]) {
    assert.ok(list.includes('skills/temporary-example/**'));
    assert.ok(list.includes('.claude/skills/**'));
    assert.ok(!list.includes('skills/operating-system/**'));
  }
  const timestamp = statSync(file, { bigint: true }).mtimeNs;
  assert.equal(sync('--write').status, 0);
  assert.equal(sync('--check').status, 0);
  assert.equal(statSync(file, { bigint: true }).mtimeNs, timestamp);
});
