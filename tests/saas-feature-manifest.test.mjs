import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const template = readFileSync(new URL('../templates/saas-feature-manifest.md', import.meta.url), 'utf8');
const sections = template.split(/^## /m).slice(1);
const section = number => sections[number - 1];

test('the SaaS matrix retains all thirty numbered checklists', () => {
  assert.equal(sections.length, 30);
  for (const [index, text] of sections.entries()) {
    assert.ok(text.startsWith(String(index + 1) + '. '));
    assert.match(text, /^- \[ \] /m);
  }
});

test('provider choices and billing events follow the delivery contract', () => {
  assert.match(section(1), /Better Auth/);
  assert.match(section(2), /customer\.subscription\.created/);
  assert.match(section(2), /invoice\.payment_failed/);
  assert.match(section(2), /unique constraint/i);
  assert.doesNotMatch(section(2), /KV dedup/);
  assert.match(section(8), /Amazon SES/);
  assert.match(section(8), /Listmonk/);
  assert.match(section(26), /inngest\/hono/);
});

test('release checks retain accessibility, isolation and evidence requirements', () => {
  assert.match(section(12), /alt=""/);
  assert.match(section(13), /75th percentile/);
  assert.match(section(14), /Siteverify/);
  assert.match(section(17), /cross-tenant/i);
  assert.match(section(22), /workflow_dispatch/);
  assert.match(section(28), /synthetic tenant/i);
  assert.match(section(30), /negative control/i);
  assert.match(section(30), /running revision/i);
  assert.doesNotMatch(template, /never hard delete|self-hosted = no cookies|deploy on push|auto-post to social media on deploy/i);
});

test('every group has a concrete check and the release test detects unsafe shortcuts', () => {
  for (const text of sections) {
    assert.match(text, /^- \[ \] (?:Verify|Test|Check|Reject|Confirm|Exercise|Compare|Measure|Restore|Review|Validate|Reconcile|Run) /m, text.split('\n')[0]);
  }
  assert.match(section(2), /failed attempts/i);
  assert.match(section(24), /tool calls/i);
  assert.match(section(25), /secret values/i);
  assert.match(section(28), /mutation/i);
  assert.match(section(30), /rollback/i);
});
