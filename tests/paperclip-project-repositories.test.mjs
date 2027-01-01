import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';

const root = new URL('../', import.meta.url);
const guide = 'paperclip-operations/references/project-repositories.md';
const ownerRule = 'rules/portfolio-controller-default.md';

test('The Paperclip entrypoints resolve the same project procedure in every client layout', () => {
  const catalog = discoverSkills(fileURLToPath(root));
  const owner = catalog.find(({ name }) => name === 'paperclip-operations');
  assert.ok(owner.referencePaths.includes(guide), 'Procedure missing from portable references');
  for (const name of ['paperclip', 'paperclip-operations', 'paperclip-coordination']) {
    const { path, flatFile } = catalog.find((skill) => skill.name === name);
    for (const file of [path, `.agents/skills/${flatFile}`, `.agents/skills/${name}/SKILL.md`, `.claude/skills/${name}/SKILL.md`]) {
      const source = new URL(file, root);
      const [, link] = readFileSync(source, 'utf8').match(/\[Project repositories\]\(([^)]+)\)/) ?? [];
      assert.ok(link, file);
      assert.equal(new URL(link, source).href, new URL(guide, root).href, file);
    }
  }
});

test('Project setup retains branch exceptions, isolation and the designated OAuth owner', () => {
  const rule = readFileSync(new URL(ownerRule, root), 'utf8');
  assert.match(rule, /theme\.tools.*Megabyte LLC.*heymegabyte/);
  const source = new URL(guide, root);
  const text = readFileSync(source, 'utf8');
  const [, link] = text.match(/\[Portfolio ownership\]\(([^)]+)\)/) ?? [];
  assert.ok(link);
  assert.equal(new URL(link, source).href, new URL(ownerRule, root).href);
  for (const binding of ['heymegabyte/theme.tools#main', 'heymegabyte/install.doctor#master',
    'heymegabyte/agent-skills#main', 'isPrimary: false', 'maxConcurrentRuns', 'Legion', 'Daytona']) {
    assert.ok(text.includes(binding), binding);
  }
});
