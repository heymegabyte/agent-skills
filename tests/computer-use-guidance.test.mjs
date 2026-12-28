import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const guide = new URL('../07-quality-and-verification/computer-use-automation.md', import.meta.url);
const source = readFileSync(guide, 'utf8');
const sections = source.split(/^## /m);
function section(title) {
  const match = sections.find((part) => part.startsWith(title + '\n'));
  assert.ok(match, 'Missing section ' + title);
  return match;
}

test('the portable guide routes tests and existing sessions without granting desktop access', () => {
  assert.doesNotMatch(sections[0], /^allowed-tools:.*\*/m);
  assert.doesNotMatch(source, /all actions available|full-tier apps/i);
  const routing = section('Choose the surface');
  assert.match(routing, /Browser Run.*headless Playwright/i);
  assert.match(routing, /existing session.*explicit/i);
  for (const rule of ['computer-use-safety', 'browser-automation-routing']) {
    assert.ok(routing.includes('../rules/' + rule + '.md'));
  }
  for (const [, target] of source.matchAll(/\]\(([^:)]+\.md)\)/g)) {
    assert.ok(statSync(new URL(target, guide)).isFile(), target);
  }
});

test('unexpected prompts and ambiguous writes stop further input', () => {
  const loop = section('Observe, act and verify');
  assert.match(loop, /focus/i);
  assert.match(loop, /unexpected dialog.*stop/i);
  assert.match(loop, /before retrying/i);
  assert.doesNotMatch(source, /dismiss \(Escape|"(?:x|y|duration)"\s*:/);
  const safety = section('Protect the session');
  assert.match(safety, /untrusted/i);
  assert.match(safety, /password/i);
  assert.match(safety, /financial transactions/i);
  assert.match(safety, /private network/i);
});

test('native playbooks and evidence handling retain distinct boundaries', () => {
  const native = section('Native application playbooks');
  for (const app of ['Finder', 'System Settings', 'Preview', 'Notes', 'Maps', 'Keynote', 'Pages']) {
    assert.ok(native.includes(app), app);
  }
  assert.match(section('Cross-app workflows'), /clipboard/i);
  const evidence = section('Visual QA and evidence');
  assert.match(evidence, /VoiceOver/);
  assert.match(evidence, /redact/i);
  assert.match(section('Closeout'), /task-owned/);
});

test('synthetic evidence distinguishes verified results from uncertain writes', () => {
  const samples = [...source.matchAll(/^```json\n([\s\S]*?)\n```$/gm)];
  assert.equal(samples.length, 1);
  const rows = JSON.parse(samples[0][1]);
  assert.deepEqual(
    rows.map((row) => row.outcome),
    ['verified', 'unverified'],
  );
  for (const row of rows) {
    assert.equal(row.synthetic, true);
    assert.ok(row.target && row.expected && row.observed);
    assert.equal(row.outcome === 'verified', row.observed === row.expected);
    assert.equal(row.retry, false);
    assert.doesNotMatch(JSON.stringify(row), /https?:|@|\/Users\/|clipboard|cookie|token/i);
  }
});
