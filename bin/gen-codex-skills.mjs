#!/usr/bin/env node
/**
 * gen-codex-skills.mjs — regenerate the `.agents/skills/` and `.claude/skills/` directory-format
 * mirror (OpenAI Codex / agentskills.io consumers) from the numbered and named
 * release directories. The mirror was a hand-cut Sep-2026 snapshot that drifted:
 * it still shipped retired categories (03, 17-20) and leaked Claude-adapter
 * paths (`~/.claude/**`, one machine-absolute `/Users/...`) into a non-Claude
 * surface (found by the fire-6 leak matrix; policy: rules/agent-neutrality.md).
 *
 * Behavior:
 *   - one discoverable skill directory per canonical category, plus the
 *     existing flat mirrors for consumers that read them by filename
 *   - adapter-path mapping: `~/.claude/CLAUDE.md` → `AGENTSKILLS.md`,
 *     `~/.claude/` → `<agent-home>/` (legend in the banner), absolute
 *     `/Users/<name>/.claude/` collapsed the same way
 *   - stale outputs for retired categories are deleted
 *   - hard assertion: no `~/.claude` / `/Users/` survives in any output
 *
 * Usage:
 *   node bin/gen-codex-skills.mjs           # regenerate + report
 *   node bin/gen-codex-skills.mjs --check   # exit 1 if mirror drifted (CI)
 */
import { BANNER, isGeneratedMirror } from './lib/codex-mirror.mjs';
import { readdirSync, lstatSync, readFileSync, writeFileSync, unlinkSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const roots = ['.agents/skills', '.claude/skills'];
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--check')) {
  console.error('Usage: node bin/gen-codex-skills.mjs [--check]');
  process.exit(2);
}
const CHECK = args.length === 1;

function transform(body, rootPrefix, dir, referencePaths) {
  return body
    .replace(/^(?:[ \t]*\r?\n)+/, '')
    .replace(/\]\((?!\/)([\w./-]+)(?=[#?\s)])/g, (link, file) => {
      // Resolve links at their source depth before moving the entry point.
      const canonical = posix.join(dir, file);
      if (!dir.startsWith('skills/') && !file.startsWith('../') && !referencePaths.includes(canonical)) return link;
      return '](' + rootPrefix + canonical;
    })
    .replace(/\/Users\/[A-Za-z0-9_-]+\/\.claude\//g, '<agent-home>/')
    .replace(/\/Users\/[A-Za-z0-9_-]+\/\.local\/bin\//g, '')
    .replace(/~\/\.claude\/CLAUDE\.md/g, 'AGENTSKILLS.md')
    .replace(/~\/\.claude\.json/g, '<agent-home>.json')
    .replace(/~\/\.claude\//g, '<agent-home>/')
    .replace(/~\/\.claude\b/g, '<agent-home>');
}

import { discoverSkills } from './lib/skill-catalog.mjs';

const skills = discoverSkills(ROOT);
const expected = new Map();
for (const {dir, name, flatFile, description, license, compatibility, path, referencePaths, body} of skills) {
  for (const [file, prefix] of [[flatFile, '../../'], [name + '/SKILL.md', '../../../']]) {
    const links = [path, ...referencePaths].map(ref => '[' + ref.split('/').at(-1) + '](' + prefix + ref + ')');
    const content = [
      '---',
      'name: ' + JSON.stringify(name),
      'description: ' + JSON.stringify(description),
      ...(license ? ['license: ' + JSON.stringify(license)] : []),
      ...(compatibility ? ['compatibility: ' + JSON.stringify(compatibility)] : []),
      'metadata:',
      '  source: ' + JSON.stringify(path + ' (heymegabyte/agent-skills)'),
      '---', '',
      BANNER, '',
      'Resolve bundled files relative to the first link. Source and references — ' + links.join(' · ') + '.',
      '', transform(body, prefix, dir, referencePaths),
    ].join('\n');
    if (/~\/\.claude|\/Users\//.test(content.replace(BANNER, ''))) throw new Error('Adapter path in ' + file);
    expected.set(roots[0] + '/' + file, content);
    if (file !== flatFile) expected.set(roots[1] + '/' + file, content);
  }
}

function inspect(path) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (info?.isSymbolicLink()) throw new Error('Symlink in output path ' + path);
  return info;
}

function readMirror(name) {
  const path = join(ROOT, name);
  const info = inspect(path);
  if (!info) return null;
  if (!info.isFile()) throw new Error('Invalid mirror file ' + path);
  return readFileSync(path, 'utf8');
}

// Preflight every target in both clients before replacing a single file.
const stale = [];
for (const root of roots) {
  const dir = join(ROOT, root);
  inspect(dirname(dir));
  if (!inspect(dir)) continue;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const name = root + '/' + entry.name + (entry.isDirectory() ? '/SKILL.md' : '');
    if (!name.endsWith('.md') || expected.has(name)) continue;
    if (isGeneratedMirror(readMirror(name) ?? '')) stale.push(name);
  }
}
const changed = [];
for (const [name, content] of expected) {
  inspect(dirname(join(ROOT, name)));
  const cur = readMirror(name);
  if (cur !== null && !isGeneratedMirror(cur)) {
    throw new Error(`Refusing to overwrite a manually maintained skill at ${name}`);
  }
  if (cur !== content) changed.push(name);
}

if (CHECK) {
  const drifted = [...stale.map(name => name + ' (stale)'), ...changed];
  // Also fail when mirror files are neither tracked nor visible as unignored
  // additions. CI still fails if a generated addition was not committed because
  // it is absent from the fresh checkout; local validation does not require staging.
  const { execFileSync } = await import('node:child_process');
  const visibleFiles = new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...roots], { cwd: ROOT })
    .toString().trim().split('\n'));
  const visible = [...expected.keys()].filter((file) => visibleFiles.has(file)).length;
  if (visible !== expected.size) {
    console.error(`✗ gen-codex-skills: ${expected.size} mirror files on disk but only ${visible} are repository-visible — check .gitignore anchoring`);
    process.exit(1);
  }
  if (drifted.length) {
    console.error(`✗ gen-codex-skills: ${drifted.length} mirror file(s) drifted — run \`node bin/gen-codex-skills.mjs\`:`);
    for (const d of drifted) console.error(`  · ${d}`);
    process.exit(1);
  }
  console.log(`✓ gen-codex-skills: project mirrors in sync (${skills.length} skills, ${expected.size} files).`);
  process.exit(0);
}

for (const name of changed) {
  const output = join(ROOT, name);
  mkdirSync(dirname(output), { recursive: true });
  const temp = mkdtempSync(join(dirname(output), '.skill-'));
  try {
    const staged = join(temp, 'mirror');
    writeFileSync(staged, expected.get(name), { flag: 'wx' });
    renameSync(staged, output);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
for (const name of stale) unlinkSync(join(ROOT, name));
console.log(
  `gen-codex-skills: wrote ${changed.length} file(s)` +
    (stale.length ? `, removed ${stale.length} stale: ${stale.join(', ')}` : '')
);
