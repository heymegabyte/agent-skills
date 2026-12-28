import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'forge archive '));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'checkout'),
    archive = join(base, 'archive');
  mkdirSync(archive);
  mkdirSync(join(root, 'bin', 'lib'), { recursive: true });
  for (const file of [
    'bin/collapse-forged-commands.mjs',
    'bin/forge-skill-from-openapi.mjs',
    'bin/lib/forge-model-docs.mjs',
    'forge-templates',
  ]) {
    cpSync(new URL('../' + file, import.meta.url), join(root, file), { recursive: true });
  }
  const skill = join(root, 'skills', 'demo'),
    guide = join(skill, 'SKILL.md'),
    commands = join(skill, 'commands');
  const spec = join(base, 'api.json');
  const get = { summary: 'List items', responses: { 200: { description: 'OK' } } };
  writeFileSync(
    spec,
    JSON.stringify({
      openapi: '3.1.1',
      info: { title: 'Demo', version: '1' },
      paths: { '/items': { get }, '/users': { get } },
    }),
  );
  const cli = (script, ...args) =>
    spawnSync(process.execPath, [join(root, 'bin', script + '.mjs'), ...args], {
      cwd: base,
      encoding: 'utf8',
      timeout: 10000,
    });
  const built = cli('forge-skill-from-openapi', spec, skill, '--name', 'demo');
  assert.equal(built.status, 0, built.stderr);
  const run = (...args) => cli('collapse-forged-commands', ...args);
  const selected = ['--skill', 'demo', '--spec', spec];
  const apply = () => run(...selected, '--archive', archive, '--apply');
  return { base, root, archive, skill, guide, commands, spec, run, selected, apply };
}

test('default and scoped previews leave the checkout and archive unchanged', (t) => {
  const { guide, commands, archive, run, selected } = fixture(t);
  const before = readFileSync(guide);
  for (const args of [[], ['--dry'], [...selected, '--dry']]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(guide), before);
    assert.equal(readdirSync(commands).length, 2);
    assert.deepEqual(readdirSync(archive), []);
  }
});

test('application archives original bytes and repeat runs are harmless', (t) => {
  const { guide, commands, archive, apply, skill } = fixture(t);
  const original = readFileSync(guide, 'utf8');
  const pages = readdirSync(commands).map((name) => [name, readFileSync(join(commands, name))]);
  const result = apply();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(commands), false);
  const folders = readdirSync(archive);
  assert.equal(folders.length, 1);
  const saved = join(archive, folders[0]);
  assert.equal(readFileSync(join(saved, 'SKILL.md'), 'utf8'), original);
  for (const [name, data] of pages)
    assert.deepEqual(readFileSync(join(saved, 'commands', name)), data);
  const after = readFileSync(guide, 'utf8');
  assert.equal(after.split('\n---\n')[0], original.split('\n---\n')[0]);
  assert.match(after, /commands-collapsed/);
  assert.match(after, /\/get-items/);
  assert.doesNotMatch(after, /2 slash commands/);
  assert.equal(apply().status, 0);
  assert.deepEqual(readdirSync(archive), folders);
  assert.equal(readFileSync(guide, 'utf8'), after);
  renameSync(join(saved, 'commands'), join(skill, 'commands'));
  copyFileSync(join(saved, 'SKILL.md'), guide);
  assert.equal(readFileSync(guide, 'utf8'), original);
  assert.equal(readdirSync(commands).length, 2);
});

test('handwritten files and modified output prevent the whole change', (t) => {
  const { guide, commands, archive, apply, skill } = fixture(t);
  const page = join(commands, 'get-users.md');
  for (const file of [
    join(commands, 'notes.txt'),
    join(commands, 'custom.md'),
    page,
    guide,
    join(skill, 'client.ts'),
    join(skill, 'types.ts'),
  ]) {
    const prior = existsSync(file) ? readFileSync(file) : null;
    writeFileSync(file, 'handwritten');
    const before = readFileSync(guide);
    assert.notEqual(apply().status, 0);
    assert.deepEqual(readFileSync(guide), before);
    assert.equal(readFileSync(file, 'utf8'), 'handwritten');
    assert.deepEqual(readdirSync(archive), []);
    if (prior) writeFileSync(file, prior);
    else rmSync(file);
  }
});

test('linked files and directories are never followed', (t) => {
  const { base, guide, commands, archive, apply, skill } = fixture(t);
  const target = join(base, 'original');
  for (const item of [join(commands, 'get-users.md'), guide, commands, skill]) {
    renameSync(item, target);
    symlinkSync(target, item);
    assert.notEqual(apply().status, 0);
    assert.deepEqual(readdirSync(archive), []);
    rmSync(item);
    renameSync(target, item);
    assert.equal(readdirSync(commands).length, 2);
  }
});

test('invalid scope and archive requests cannot mutate skills', (t) => {
  const { run, selected, commands, root, archive } = fixture(t);
  for (const args of [
    ['--apply'],
    ['--unknown'],
    [...selected, '--apply'],
    [...selected, '--apply', '--archive', root],
    ['--skill', '../demo', '--spec', selected[3]],
    ['--skill', 'demo', '--spec', 'https://example.invalid/api.json'],
    [...selected, '--dry', '--apply', '--archive', archive],
  ]) {
    assert.notEqual(run(...args).status, 0, args.join(' '));
    assert.equal(readdirSync(commands).length, 2);
  }
});

test('case-only page renames do not count as generated filenames', (t) => {
  const { commands, apply, archive } = fixture(t);
  renameSync(join(commands, 'get-users.md'), join(commands, 'GET-users.md'));
  assert.notEqual(apply().status, 0);
  assert.ok(readdirSync(commands).includes('GET-users.md'));
  assert.deepEqual(readdirSync(archive), []);
});

test('failed guide replacement rolls back the move and preserves a recovery copy', (t) => {
  const { base, root, guide, commands, archive, selected } = fixture(t);
  const original = readFileSync(guide);
  const fault = join(base, 'fault.mjs');
  writeFileSync(
    fault,
    `import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
const rename=fs.renameSync;
fs.renameSync=(from,to)=>{
  if(from.endsWith('updated.md'))throw Error('fixture rename denial');
  return rename(from,to);
};
syncBuiltinESMExports();`,
  );
  const result = spawnSync(
    process.execPath,
    [
      '--import',
      fault,
      join(root, 'bin', 'collapse-forged-commands.mjs'),
      ...selected,
      '--apply',
      '--archive',
      archive,
    ],
    { encoding: 'utf8', timeout: 10000 },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fixture rename denial/);
  assert.deepEqual(readFileSync(guide), original);
  assert.equal(readdirSync(commands).length, 2);
  assert.deepEqual(readFileSync(join(archive, readdirSync(archive)[0], 'SKILL.md')), original);
});
