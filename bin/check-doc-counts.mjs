#!/usr/bin/env node
// Gate 14 checks worktree claims against the Git index, so untracked notes
// cannot alter release totals. Stage new catalog files before running this gate.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const git = (...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const errors = [];
const fail = (message) => errors.push({ message });
const counts = { expected: 0, actual: 0, agentsClaimed: 0, agentsActual: 0 };

function read(file) {
  try {
    return readFileSync(resolve(root, file), 'utf8');
  } catch (error) {
    fail(file + ' cannot be read (' + error.code + ')');
    return '';
  }
}

// Inspect every occurrence, including repeated totals on the same line.
function claims(file, text, pattern, label, total, required = false) {
  const matches = [...text.matchAll(pattern)];
  if (required && !matches.length) fail(file + ' missing count for ' + label);
  for (const [phrase, value] of matches) {
    if (Number(value) !== total) fail(file + ' claims ' + phrase + ' — actual ' + total);
  }
  return matches.length ? Number(matches[0][1]) : 0;
}

function platforms(files) {
  let variants;
  try {
    variants = JSON.parse(read('platforms.json'))?.variants;
  } catch {
    fail('platforms.json is invalid JSON');
    return 0;
  }
  if (!Array.isArray(variants) || !variants.length) {
    fail('platforms.json must have a nonempty variants array');
    return 0;
  }
  const paths = new Set();
  const ids = new Set();
  for (const [index, variant] of variants.entries()) {
    const { id, path, tool } = variant ?? {};
    const location = 'platforms.json variants[' + index + ']';
    if (typeof tool !== 'string' || !tool.trim()) fail(location + ' missing tool label');
    if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id))
      fail(location + ' invalid or duplicate id');
    ids.add(id);
    if (typeof path !== 'string' || !path.trim() || /[\\:\0]/.test(path)) {
      fail(location + ' invalid repository path');
      continue;
    }
    const directory = path.endsWith('/');
    const name = directory ? path.slice(0, -1) : path;
    const target = resolve(root, name);
    if (paths.has(target)) fail(location + ' duplicate path ' + path);
    if (
      name
        .split('/')
        .some((part) => !part.trim() || part !== part.trim() || part === '.' || part === '..')
    ) {
      fail(location + ' invalid repository path ' + path);
      continue;
    }
    const present = (file) => lstatSync(resolve(root, file), { throwIfNoEntry: false })?.isFile();
    const tracked = directory
      ? lstatSync(target, { throwIfNoEntry: false })?.isDirectory() &&
        files.some((file) => file.startsWith(path) && present(file))
      : files.includes(path) && present(path);
    if (!tracked)
      fail(location + ' missing tracked ' + (directory ? 'directory ' : 'file ') + path);
    paths.add(target);
  }
  return variants.length;
}

function checkCategoryTable(readme, categories) {
  const lines = readme.split(/\r?\n/);
  const header = lines.findIndex((line) => /^\|\s*#\s*\|\s*Category\s*\|\s*Docs\s*\|/i.test(line));
  if (header === -1) return fail('README.md missing category table');
  const seen = new Set();
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    const [, id, , docs] = line.split('|').map((cell) => cell.trim());
    if (seen.has(id)) fail('README.md duplicate category ' + id);
    seen.add(id);
    if (!categories.has(id)) fail('README.md unknown category ' + id);
    else if (
      !/^(?:\d+|—|-)$/.test(docs) ||
      Number(docs.replace(/[—-]/, '0')) !== categories.get(id)
    ) {
      fail('README.md category ' + id + ' claims ' + docs + ' docs — actual ' + categories.get(id));
    }
  }
  for (const id of categories.keys()) if (!seen.has(id)) fail('README.md missing category ' + id);
}

// Flat checklist items in examples must not inflate the published total.
function checklistNumbers(text) {
  const numbers = [];
  let fence;
  for (const line of text.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
    } else if (marker) {
      fence = marker[1];
    } else {
      const item = /^(\d{1,9})[.)][ \t]+/.exec(line);
      if (item) numbers.push(Number(item[1]));
    }
  }
  return numbers;
}

function checkCounts() {
  const files = [...new Set(git('ls-files', '-z').split('\0').filter(Boolean))];
  const count = (pattern) => files.filter((file) => pattern.test(file)).length;
  const categories = new Map();
  for (const file of files) {
    const skill = /^(\d{2})-[^/]+\/SKILL\.md$/.exec(file);
    if (!skill) continue;
    const id = skill[1];
    if (categories.has(id)) fail('Duplicate category ID ' + id);
    const prefix = file.slice(0, -'SKILL.md'.length);
    const docs = files.filter(
      (path) =>
        path.startsWith(prefix) && path !== file && /^[^/]+\.md$/.test(path.slice(prefix.length)),
    );
    categories.set(id, docs.length);
    counts.actual += docs.length;
  }
  if (!categories.size) fail('No tracked skill categories');
  counts.categories = categories.size;
  counts.agentsActual = count(/^agents\/[^/]+\.md$/);
  counts.rules = count(/^rules\/[^/]+\.md$/);
  counts.commands = count(/^commands\/[^/]+\.md$/);
  counts.templates = count(/^templates\//);
  counts.platforms = platforms(files);

  const readme = read('README.md');
  counts.expected = claims(
    'README.md',
    readme,
    /\b(\d+)\s+reference docs\b/gi,
    'reference docs',
    counts.actual,
    true,
  );
  claims('README.md', readme, /\bfull\s+(\d+)\s+docs\b/gi, 'docs', counts.actual);
  claims(
    'README.md',
    readme,
    /\b(\d+)\s+platform variants\b/gi,
    'platforms',
    counts.platforms,
    true,
  );
  claims(
    'README.md',
    readme,
    /^## Cross-Platform Support \((\d+) variants\)/gim,
    'platforms',
    counts.platforms,
  );
  checkCategoryTable(readme, categories);

  const claude = read('CLAUDE.md');
  counts.agentsClaimed = claims(
    'CLAUDE.md',
    claude,
    /\bAgents (\d+)\b/g,
    'agents',
    counts.agentsActual,
    true,
  );
  claims('CLAUDE.md', claude, /\bSkills (\d+)\b/g, 'skills', counts.categories, true);

  const checklist = 'rules/website-completeness-checklist.md';
  const text = read(checklist);
  const items = checklistNumbers(text);
  claims(checklist, text, /Checklist \((\d+)/g, 'checklist items', items.length, true);
  items.forEach((item, i) => {
    if (item !== i + 1) fail(checklist + ' expected item ' + (i + 1) + ', found ' + item);
  });

  // Only summary lines describe repo-wide totals. Prose may say "spawn 3 agents".
  for (const file of [
    'AGENTS.md',
    'llms.txt',
    'README.md',
    'CODEX.md',
    'GEMINI.md',
    'AMP.md',
    'QODO.MD',
    'replit.md',
  ]) {
    const entry = file === 'README.md' ? readme : read(file);
    const totals = entry
      .split('\n')
      .filter((line) => /\d+ (skill )?categories\b/i.test(line))
      .join('\n');
    claims(
      file,
      totals,
      /\b(\d+) (?:skill )?categories\b/gi,
      'categories',
      counts.categories,
      true,
    );
    claims(file, totals, /\b(\d+) agents\b/gi, 'agents', counts.agentsActual);
    if (file !== 'README.md')
      claims(file, totals, /\b(\d+) reference docs\b/gi, 'docs', counts.actual);
    claims(file, totals, /\b(\d+) doctrin(?:e|al) rules\b/gi, 'rules', counts.rules);
    claims(file, totals, /\b(\d+) (?:slash )?commands\b/gi, 'commands', counts.commands);
    claims(file, totals, /\b(\d+) templates\b/gi, 'templates', counts.templates);
    claims(file, entry, /platform variants \((\d+) total\)/gi, 'platforms', counts.platforms);
  }
}

try {
  checkCounts();
} catch (error) {
  fail(error.message);
}
counts.entryErrors = errors.length;
counts.match = !errors.length;
counts.exit = counts.match ? 0 : 1;
process.exitCode = counts.exit;
if (process.argv.includes('--json')) {
  let git_sha = 'unknown';
  try {
    git_sha = git('rev-parse', '--short', 'HEAD').trim();
  } catch {
    /* Unborn branch */
  }
  const meta = { repo: root, generated_at: new Date().toISOString(), git_sha, filter: 'default' };
  console.log(JSON.stringify({ meta, counts, errors }));
} else if (counts.match) {
  console.error(
    '✓ doc counts match — ' +
      counts.actual +
      ' reference docs, ' +
      counts.agentsActual +
      ' agents, ' +
      counts.categories +
      ' categories, ' +
      counts.rules +
      ' rules, ' +
      counts.commands +
      ' commands',
  );
} else {
  for (const { message } of errors) console.error('✗ ' + message);
}
