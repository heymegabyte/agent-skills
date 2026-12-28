#!/usr/bin/env node
/** Archive verified OpenAPI command pages. Run --help for recovery instructions. */
import { execFileSync } from 'node:child_process';
import {
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = realpathSync(join(import.meta.dirname, '..'));
const skills = join(root, 'skills');
const marker = '<!-- commands-collapsed -->';
const usage = `Usage: node bin/collapse-forged-commands.mjs [--dry]
  --skill NAME --spec LOCAL_FILE [--base-url URL] [--triggers LIST]
  Add --apply --archive EXISTING_DIRECTORY to move verified pages.
Without a skill, list candidate directories only. Scoped previews regenerate locally.
Use a trusted checkout with no concurrent writers. The private archive directory
must be outside the checkout on the same filesystem. Review routes before applying.
To restore, compare SKILL.md with its archived original, preserve intervening edits,
and move the archived commands directory back only if its destination is absent.`;

function inspect(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function directory(path) {
  if (!inspect(path)?.isDirectory()) throw new Error('Expected a physical directory: ' + path);
}

function regular(path) {
  const stat = inspect(path);
  if (!stat?.isFile() || stat.nlink !== 1)
    throw new Error('Expected an unlinked regular file: ' + path);
  return stat;
}

function sameBytes(actual, expected) {
  const stat = regular(actual);
  regular(expected);
  const bytes = readFileSync(actual);
  if (!bytes.equals(readFileSync(expected))) throw new Error('Preserved changed file: ' + actual);
  return { bytes, mode: stat.mode & 0o777 };
}

function compareTree(skill, expected) {
  const names = new Set(readdirSync(skill));
  if (!['SKILL.md', 'client.ts', 'types.ts', 'commands'].every((name) => names.has(name))) {
    throw new Error('Expected exact generated filenames');
  }
  const guide = sameBytes(join(skill, 'SKILL.md'), join(expected, 'SKILL.md'));
  for (const file of ['client.ts', 'types.ts']) sameBytes(join(skill, file), join(expected, file));
  const commands = join(skill, 'commands');
  const generated = join(expected, 'commands');
  directory(commands);
  directory(generated);
  const files = readdirSync(generated);
  const entries = new Set(readdirSync(commands));
  if (!files.length || files.length !== entries.size || files.some((file) => !entries.has(file))) {
    throw new Error('Expected exactly the generated command pages');
  }
  for (const file of files) {
    if (!file.endsWith('.md')) throw new Error('Unexpected generated entry');
    sameBytes(join(commands, file), join(generated, file));
  }
  return { ...guide, count: files.length };
}

function revisedGuide({ bytes, count }) {
  const text = bytes.toString('utf8');
  const summary =
    '- **' +
    count +
    ' slash commands** — one per API endpoint, with curl examples and typed guidance';
  const heading = '\n## Slash Commands\n';
  if (
    text.includes(marker) ||
    text.split(summary).length !== 2 ||
    text.split(heading).length !== 2
  ) {
    throw new Error('Ambiguous generated inventory. Preserve the source for review.');
  }
  return text
    .replace(summary, '- **' + count + ' endpoints** — see the operation inventory below')
    .replace(
      heading,
      '\n' +
        marker +
        '\n\n## Operation inventory\n\nCommand pages are archived. The names below identify operations in the original generated skill.\n',
    );
}

function archiveSkill(skill, parent, original, updated) {
  directory(parent);
  const destination = realpathSync(parent);
  // Compare physical ancestors so case-insensitive aliases cannot bypass the boundary.
  const checkout = inspect(root);
  for (let path = destination; ; path = dirname(path)) {
    const ancestor = inspect(path);
    if (ancestor.dev === checkout.dev && ancestor.ino === checkout.ino) {
      throw new Error('Choose an archive directory outside the checkout');
    }
    if (path === dirname(path)) break;
  }
  const commands = join(skill, 'commands');
  const guide = join(skill, 'SKILL.md');
  const device = inspect(destination).dev;
  if (device !== inspect(commands).dev || device !== inspect(skill).dev) {
    throw new Error('Archive must be on the same filesystem');
  }
  const backup = mkdtempSync(join(destination, 'forged-'));
  console.log('Archive: ' + backup);
  const staged = join(backup, 'updated.md');
  const saved = join(backup, 'commands');
  writeFileSync(join(backup, 'SKILL.md'), original.bytes, { flag: 'wx', mode: 0o600 });
  writeFileSync(staged, updated, { flag: 'wx', mode: original.mode });
  renameSync(commands, saved);
  try {
    sameBytes(guide, join(backup, 'SKILL.md'));
    renameSync(staged, guide);
  } catch (error) {
    if (!inspect(commands)) renameSync(saved, commands);
    throw error;
  }
}

function main() {
  const flag = { type: 'boolean' };
  const value = { type: 'string' };
  const { values, tokens } = parseArgs({
    tokens: true,
    options: {
      help: flag,
      dry: flag,
      apply: flag,
      archive: value,
      skill: value,
      spec: value,
      'base-url': value,
      triggers: value,
    },
  });
  const names = tokens.filter((t) => t.kind === 'option').map((t) => t.name);
  if (new Set(names).size !== names.length) throw new Error('Repeated option');
  if (values.help) return console.log(usage);
  if (
    (values.apply && values.dry) ||
    Boolean(values.apply) !== (values.archive !== undefined) ||
    values.archive === ''
  ) {
    throw new Error(usage);
  }
  directory(skills);
  if (names.every((name) => name === 'dry')) {
    const candidates = readdirSync(skills, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() && inspect(join(skills, entry.name, 'commands'))?.isDirectory(),
      )
      .map((entry) => entry.name)
      .sort();
    return console.log('Unverified candidates: ' + JSON.stringify(candidates));
  }
  if (
    !values.skill ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.skill) ||
    values.skill.length > 64 ||
    !values.spec ||
    /^[a-z]+:/i.test(values.spec)
  )
    throw new Error(usage);
  const skill = join(skills, values.skill);
  directory(skill);
  if (!readdirSync(skills).includes(values.skill)) throw new Error('Skill name must match exactly');
  const source = resolve(values.spec);
  regular(source);
  const commands = join(skill, 'commands');
  if (!inspect(commands)) {
    const guide = join(skill, 'SKILL.md');
    regular(guide);
    if (readFileSync(guide, 'utf8').includes(marker))
      return console.log('Already collapsed. No changes.');
    throw new Error('Missing commands directory');
  }
  directory(commands);
  const temp = mkdtempSync(join(tmpdir(), 'verify-forge-'));
  try {
    const args = [
      join(root, 'bin', 'forge-skill-from-openapi.mjs'),
      source,
      temp,
      '--name',
      values.skill,
    ];
    for (const name of ['base-url', 'triggers'])
      if (values[name] !== undefined) args.push('--' + name, values[name]);
    execFileSync(process.execPath, args, { stdio: 'ignore', timeout: 120000 });
    const original = compareTree(skill, temp);
    const updated = revisedGuide(original);
    if (values.apply) archiveSkill(skill, resolve(values.archive), original, updated);
    console.log(
      values.skill +
        ': ' +
        original.count +
        (values.apply ? ' pages archived' : ' pages verified, no changes'),
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(error.status !== undefined ? 'Local forge verification failed' : error.message);
  process.exitCode = 1;
}
