import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'worker-state-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('route Worker isolation questions without catching conversational let', (t) => {
  const dir = temporary(t);
  for (const [prompt, expected] of [
    ['Review Worker state isolation', true],
    ['Prevent a cross-request leak', true],
    ['Let me know when ready', false],
    ['Let (someone) know', false],
  ]) {
    const result = JSON.parse(
      execFileSync('python3', ['bin/skill-router.py', 'route', prompt, '--cwd', dir, '--offline'], {
        env: {
          PATH: process.env.PATH,
          HOME: dir,
          AGENT_SKILLS_ROOT: process.cwd(),
          AGENT_SKILLS_STATE_ROOT: dir,
          AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
        },
      }),
    );
    assert.equal(
      result.selected.some(
        (x) => x.id === 'rules/state-is-the-enemy' && x.reason === 'trigger-match',
      ),
      expected,
      prompt,
    );
  }
});

const md = readFileSync('reference/state-is-the-enemy.md', 'utf8');
function sample(section, exports, bindings = {}) {
  const block = md
    .split('## ' + section + '\n')[1]
    ?.split('\n## ')[0]
    .split('```typescript\n')[1]
    ?.split('```')[0];
  assert.ok(block, section);
  const js = stripTypeScriptTypes(
    block
      .replace("import { DurableObject } from 'cloudflare:workers';", '')
      .replace('export class', 'class'),
  );
  return Function(
    ...Object.keys(bindings),
    '"use strict";\n' + js + '\nreturn {' + exports + '}',
  )(...Object.values(bindings));
}

test('overlapping calls expose the unsafe identity and preserve the local one', async () => {
  const { safe, unsafe } = sample('Request context', 'safe,unsafe');
  for (const fn of [unsafe, safe]) {
    const wait = Promise.withResolvers();
    const first = fn('A', wait.promise);
    assert.equal(await fn('B', Promise.resolve()), 'B');
    wait.resolve();
    assert.equal(await first, fn === unsafe ? 'B' : 'A');
  }
  const { origins } = sample('Immutable configuration', 'origins');
  assert.throws(() => origins.push('other'), TypeError);
});

test('presentation preferences isolate tenant tuples and reject malformed values and outages', async () => {
  const { preference, preferenceKey } = sample('Cache isolation', 'preference,preferenceKey');
  const stored = new Map([[preferenceKey('a:b', 'c'), true]]);
  const kv = { get: async (key) => stored.get(key) ?? null };
  assert.equal(await preference(kv, 'a:b', 'c'), true);
  assert.equal(await preference(kv, 'a', 'b:c'), false);
  for (const value of ['true', 1, null, false])
    assert.equal(await preference({ get: async () => value }, 'a', 'b'), false);
  assert.equal(
    await preference(
      {
        get: async () => {
          throw Error('offline');
        },
      },
      'a',
      'b',
    ),
    false,
  );
});

test('quota survives reopen, denies attempt 101, resets on time and surfaces storage failure', (t) => {
  const path = join(temporary(t), 'quota.sqlite');
  let now = 1000;
  const { RateLimiter } = sample('Per-identity limiter', 'RateLimiter', {
    DurableObject: class {},
    Date: { now: () => now },
  });
  function open(file) {
    const db = new DatabaseSync(file);
    t.after(() => {
      if (db.isOpen) db.close();
    });
    const limiter = new RateLimiter();
    limiter.ctx = {
      storage: {
        sql: {
          exec(sql, ...args) {
            const rows = db.prepare(sql).all(...args);
            return { toArray: () => rows };
          },
        },
      },
    };
    return { db, limiter };
  }
  const first = open(path);
  for (let i = 0; i < 100; i++) assert.equal(first.limiter.take(), true);
  first.db.close();
  assert.throws(() => first.limiter.take(), /not open|closed/i);
  const next = open(path);
  now = 60999;
  assert.equal(next.limiter.take(), false);
  assert.equal(open(':memory:').limiter.take(), true);
  now = 61000;
  assert.equal(next.limiter.take(), true);
});
