import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../01-operating-system/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const architecture = read('architecture-thought-loop.md');
const delivery = read('autonomous-orchestrator.md');

test('operating skill exposes both guides and all relative references resolve', () => {
  const skill = read('SKILL.md');
  for (const file of ['architecture-thought-loop.md', 'autonomous-orchestrator.md']) {
    assert.ok(skill.split('\n').includes('  - ' + file));
  }
  assert.ok(delivery.includes('](architecture-thought-loop.md)'));
  for (const [, path] of (architecture + '\n' + delivery).matchAll(/\]\(([^)]+)\)/g)) {
    if (path.startsWith('https://')) continue;
    const [file, anchor] = path.split('#');
    assert.ok(statSync(new URL(file, root)).isFile(), path);
    if (anchor) {
      const headings = [...read(file).matchAll(/^#+ (.+)$/gm)];
      assert.ok(headings.some(([, title]) =>
        title.toLowerCase().replace(/[()]/g, '').replaceAll(' ', '-') === anchor), path);
    }
  }
});

test('architecture keeps seven phases and all thirty ordered decisions', () => {
  assert.deepEqual([...architecture.matchAll(/^## Phase (\d+)/gm)].map(m => +m[1]), [0, 1, 2, 3, 4, 5, 6]);
  const checks = [...architecture.matchAll(/^### (\d+)\. .+\n([\s\S]*?)(?=^##)/gm)];
  assert.deepEqual(checks.map(m => +m[1]), Array.from({ length: 30 }, (_, i) => i + 1));
  for (const check of checks) assert.ok(check[2].trim(), check[1]);
  assert.ok(architecture.includes('## Decision record'));
});

test('invoice example distinguishes terminal outcomes and retryable payment failure', () => {
  const rows = [...architecture.matchAll(/^\| `(\w+)` \| ([^|]+) \| `(\w+)` \|$/gm)];
  assert.deepEqual(rows.map(([, from, , to]) => from + ' -> ' + to).sort(), [
    'draft -> open', 'open -> open', 'open -> paid', 'open -> uncollectible', 'open -> void',
    'uncollectible -> paid', 'uncollectible -> void',
  ]);
  assert.ok(rows.some(([, from, event, to]) => from === to && /fail/i.test(event)));
  assert.ok(architecture.includes('https://docs.stripe.com/api/idempotent_requests'));
});

test('capacity example uses daily rows and separately checks asset and Worker limits', () => {
  const sample = architecture.match(/([\d,]+) requests per day × ([\d,]+) rows read per request = ([\d,]+) rows read per day/);
  assert.ok(sample);
  const [requests, rows, total] = sample.slice(1).map(n => Number(n.replaceAll(',', '')));
  assert.ok(requests > 0 && rows > 0);
  assert.equal(requests * rows, total);
  assert.ok(architecture.includes('https://developers.cloudflare.com/workers/platform/limits/'));
  assert.ok(architecture.includes('static asset'));
  assert.ok(architecture.includes('@theme.tools/ui'));
});

test('orchestration retains authorization, verification and the shared convergence rule', () => {
  for (const text of ['one owner', 'explicit authorization', 'Missing evidence', 'two consecutive',
    '0.8', 'positive net value', 'rules/context-hydration.md', 'visual-inspection-loop.md']) {
    assert.ok(delivery.includes(text), text);
  }
  for (const text of ['remove 30%', '22 hours of rework', 'alert brian@', 'use EVERY available MCP', 'PrimeNG']) {
    assert.ok(!(architecture + delivery).includes(text), text);
  }
});
