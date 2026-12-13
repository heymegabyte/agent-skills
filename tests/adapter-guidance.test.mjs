import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');

test('all compact descriptions match the shared stack', () => {
  for (const file of ['.cursor/rules/emdash-skills.mdc', '.devin/skills/emdash/SKILL.md', '.goose/recipes/emdash-skills.yaml']) {
    const description = read(file).match(/^description: (.+)$/m)[1];
    for (const term of ['React 19', 'Vite', 'ui.theme.tools', 'Better Auth', 'Stripe']) {
      assert.ok(description.includes(term), file + ' ' + term);
    }
    assert.doesNotMatch(description, /Angular|Spartan|Clerk|28 agents|150 reference docs/);
  }
});
test('resource ownership guidance is present in every home entry', () => {
  const line = read('AGENTS.md').split('\n').find(line => line.startsWith('Review temporary tabs,'));
  assert.ok(line?.includes('verified idle task-owned resources'));
  for (const file of ['GEMINI.md', 'CLAUDE.md', 'CODEX.md']) assert.ok(read(file).includes(line), file);
});
test('mirrors preserve links and only write the supported descriptor', t => {
  const base = mkdtempSync(join(tmpdir(), 'mirror-check-'));
  t.after(() => rmSync(base,{recursive:true,force:true}));
  const repo = join(base, 'repo');
  mkdirSync(join(repo, 'bin'), { recursive:true });
  const script = join(repo, 'bin/sync-mirrors.mjs');
  copyFileSync(join(root, 'bin/sync-mirrors.mjs'), script);
  const external = join(base, 'external.md');
  const fixture = join(repo, 'AMP.md');
  const old = ['CF Workers+Hono, React 19+Vite / Angular', '22+Spartan, D1, Drizzle, Clerk, Square/Stripe.'].join(' ');
  writeFileSync(fixture, old);
  writeFileSync(external, ['4 categories,', '8 reference docs, 1 agents.'].join(' '));
  symlinkSync(external, join(repo, 'manual.md'));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], {cwd:repo,encoding:'utf8'});
  assert.equal(run('--check').status, 1);
  assert.equal(readFileSync(fixture,'utf8'), old);
  assert.equal(run().status, 0);
  assert.match(readFileSync(fixture,'utf8'), /ui\.theme\.tools/);
  assert.equal(readFileSync(external,'utf8'), ['4 categories,', '8 reference docs, 1 agents.'].join(' '));
  assert.equal(run('--check').status, 0);
});
test('the published long guide mirrors the canonical conventions', () => {
  assert.ok(read('llms-full.txt').endsWith(read('CONVENTIONS.md')));
  assert.doesNotMatch(read('CONVENTIONS.md'), /28 event types|92% prefix reuse|28 agents, referenced|CPU exceeded.*waitUntil\(\)/);
});

test('payment receipt example survives redelivery and preserves unfinished work', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const sql = read('CONVENTIONS.md').match(/## Webhook Pattern[\s\S]*?```sql\n([\s\S]*?)```/);
  assert.ok(sql);
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(sql[1]);
    const insert = db.prepare('INSERT INTO stripe_inbox (account_id, event_id, object_id) VALUES (?, ?, ?) ON CONFLICT(account_id,event_id) DO NOTHING');
    assert.equal(insert.run('first', 'evt', 'cs_1').changes, 1);
    assert.equal(insert.run('first', 'evt', 'cs_1').changes, 0);
    assert.equal(insert.run('second', 'evt', 'cs_2').changes, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM stripe_inbox WHERE state = 'pending'").get().n, 2);
    assert.throws(() => db.exec("UPDATE stripe_inbox SET state = 'lost'"));
  } finally {
    db.close();
  }
});

test('all repository prompts carry the manual dispatch and profile rules', () => {
  const clause = read('AGENTS.md').split('\n').find(line => line.startsWith('Keep GitHub Actions disabled'));
  assert.ok(clause?.includes('Reserve workflow_dispatch for explicit one-off AI commands'));
  assert.ok(clause.includes('rules/infisical-profile-topology.md'));
  for (const file of ['GEMINI.md', 'CLAUDE.md', 'CODEX.md']) assert.ok(read(file).includes(clause), file);
});
