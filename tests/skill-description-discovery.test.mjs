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

test('the reference template documents opt-in replacement and reviewed curl configuration', () => {
  const template = readFileSync(join(root, 'forge-templates/SKILL.md.tpl'), 'utf8');
  assert.match(template, /description: \{\{DESCRIPTION\}\}/);
  assert.match(template, /--overwrite/);
  assert.match(template, /Curl examples require a separately reviewed private configuration/);
});

test('the release parser reads Unicode skill and command metadata without premature delimiters', t => {
  const dir = mkdtempSync(join(tmpdir(), 'skill unicode '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'spec.json');
  const target = join(dir, 'sample');
  const title = 'Notes 🦊\u2028---\u2029A\u007f\u009f\ufffe\uffff\ud800';
  writeFileSync(source, JSON.stringify({
    openapi: '3.1.0', info: { title, version: '1\u0085test', description: 'Check\u009frecords.' },
    paths: { '/notes': { get: { summary: title, responses: {} } } },
  }));
  node('bin/forge-skill-from-openapi.mjs', source, target, '--name', 'sample', '--triggers', '\u0085, notes\u009f');
  const parse = `
import json, sys
from pathlib import Path
sys.path.insert(0, 'bin/lib')
from skill_metadata import decode_header, parse_skill, reject
folder = Path(sys.argv[1])
skill, body = parse_skill(Path('sample/SKILL.md'), (folder/'SKILL.md').read_text(), reject)
command = (folder/'commands/get-notes.md').read_text().splitlines()
print(json.dumps([skill, decode_header('command', command[1:command.index('---', 1)])]))
`;
  const [skill, command] = JSON.parse(execFileSync('python3', ['-B', '-c', parse, target],
    { cwd: root, encoding: 'utf8', timeout: 10000 }));
  assert.equal(skill['api-title'], title.toWellFormed());
  assert.equal(skill['api-version'], '1\u0085test');
  assert.deepEqual(skill.triggers, ['notes\u009f']);
  assert.ok(skill.description.includes('Check\u009frecords.'));
  assert.equal(command.description, title.toWellFormed());
});
