import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const rule = readFileSync(new URL('../rules/split-work-into-ledger.md', import.meta.url), 'utf8');

test('ledger intake keeps the original source under user control', () => {
  assert.doesNotMatch(rule, /delete the source after|spirit is absorbed/i);
  assert.match(rule, /preserve the original/i);
  assert.match(rule, /explicit authorization.*recoverable copy/i);
});

test('a verified item leaves the rest of the requested outcome in scope', () => {
  assert.doesNotMatch(rule, /leave the rest queued|re-fire to take|not a single turn.s deliverable/i);
  assert.match(rule, /continue.*next ready item/i);
  assert.match(rule, /every requested outcome.*evidence/i);
  assert.match(rule, /active job.*before retrying/i);
  assert.match(rule, /loop-driven-development\.md/);
  assert.match(rule, /openspec-change-ownership\.md/);
});
