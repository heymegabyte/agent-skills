import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
function node(...args) {
  return execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: 20000 });
}

test('operations and approval skills distinguish coordination from an assigned verdict', () => {
  const read = path => readFileSync(join(root, path), 'utf8').split('\n').find(line => line.startsWith('description:'));
  for (const [name, cue] of [['paperclip-operations', /company routing/i], ['paperclip-stage-verdict', /assigned.*approver/i]]) {
    const source = read(name + '/SKILL.md');
    assert.match(source, cue);
    assert.equal(read('.agents/skills/' + name + '.md'), source);
    assert.equal(read('.agents/skills/' + name + '/SKILL.md'), source);
  }
});

function forge(t, title, description, ...args) {
  const dir = mkdtempSync(join(tmpdir(), 'skill discovery '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'spec.json');
  const target = join(dir, 'sample');
  writeFileSync(source, JSON.stringify({
    openapi: '3.1.0', info: { title, description, version: '1' }, paths: {},
  }));
  node('bin/forge-skill-from-openapi.mjs', source, target, '--name', 'sample', ...args);
  const header = readFileSync(join(target, 'SKILL.md'), 'utf8').split('\n---\n')[0];
  const field = name => JSON.parse(header.split('\n').find(line => line.startsWith(name + ': ')).slice(name.length + 2));
  return { description: field('description'), triggers: field('triggers') };
}

test('generated API metadata preserves punctuation and Unicode without splitting a title', t => {
  const title = 'Notes, tasks: "preview" API';
  const result = forge(t, title, '🦊'.repeat(1500));
  assert.match(result.description, /^Use when /);
  assert.ok(result.description.includes(title));
  assert.ok([...result.description].length <= 1024);
  assert.ok(result.description.isWellFormed());
  assert.deepEqual(result.triggers, ['sample API', 'working with ' + title]);
});

test('long titles leave space for the task and custom triggers are distinct', t => {
  const result = forge(t, 'Catalog ' + 'a'.repeat(1200), 'List records.', '--triggers', ' records, ,list, records ');
  assert.ok([...result.description].length <= 1024);
  assert.match(result.description, /List records/);
  assert.deepEqual(result.triggers, ['records', 'list']);
});

test('the reference template documents opt-in replacement and the curl variable', () => {
  const template = readFileSync(join(root, 'forge-templates/SKILL.md.tpl'), 'utf8');
  assert.match(template, /description: "Use when /);
  assert.match(template, /--overwrite/);
  assert.match(template, /curl examples use .API_TOKEN./);
});
