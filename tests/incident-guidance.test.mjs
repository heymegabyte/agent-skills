import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('diagnostic selects the tool before filtering the command', () => {
  const doc = read('rules/bash-matcher-guardrails.md');
  const settings = JSON.parse(doc.match(/```json\n([\s\S]*?)\n```/)[1]);
  const [group] = settings.hooks.PreToolUse;
  const matcher = new RegExp(group.matcher);
  assert.ok(matcher.test('Bash'));
  for (const tool of ['Write', 'Edit', 'BashOther', 'OtherBash']) assert.ok(!matcher.test(tool));
  const [handler] = group.hooks;
  assert.equal(handler.type, 'command');
  assert.equal(handler.if, 'Bash(git commit *)');
  assert.equal(handler.command, 'printf "%s\\n" "commit observed" >&2');
});

test('router checks resolve to checkout scripts without installing hooks', () => {
  const guide = read('reference/router-drift-auto-reconciliation.md');
  const scripts = JSON.parse(read('package.json')).scripts;
  const commands = guide.match(/```sh\n([\s\S]*?)\n```/)[1].split('\n');
  for (const name of ['check:routing-metadata', 'validate:packs']) {
    assert.ok(commands.includes('npm run ' + name) && scripts[name]);
  }
  assert.ok(commands.includes('node bin/gen-codex-skills.mjs --check'));
  assert.ok(read('bin/gen-codex-skills.mjs').includes('--check'));
  assert.doesNotMatch(guide, /~\/\.claude|\|\| true/);
});

test('numbered incidents retain anchors and point to shipped resources', () => {
  const log = read('rules/principles-incident-log.md');
  const sections = log.split(/^## (\d+)\. /m);
  assert.deepEqual(sections.filter((_, i) => i % 2).map(Number), Array.from({ length: 21 }, (_, i) => i + 1));
  for (let i = 1; i <= 21; i++) {
    if (i === 16) continue;
    const links = [...sections[i * 2].matchAll(/\[\[([\w-]+)\]\]/g)];
    assert.ok(links.length, 'missing prevention reference in ' + i);
    for (const [, slug] of links) {
      const target = 'rules/' + slug + '.md';
      assert.ok(existsSync(new URL('../' + target, import.meta.url)), target);
    }
  }
});

test('recovery briefs preserve uncertainty across handoffs', () => {
  const path = 'reference/agent-resilience-discipline.md';
  assert.ok(read('rules/agent-resilience-discipline.md').includes(path));
  const briefs = [...read(path).matchAll(/```text\n([\s\S]*?)\n```/g)];
  assert.equal(briefs.length, 2);
  for (const [, brief] of briefs) {
    assert.match(brief, /revision/i);
    assert.match(brief, /unknown/i);
    assert.match(brief, /verify/i);
    assert.doesNotMatch(brief, /each write is atomic/i);
  }
});
