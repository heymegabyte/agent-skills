import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { hydratePrompt } from '../bin/prompt-hydrator.ts';

const data = JSON.parse(readFileSync(new URL('../fixtures/prompt-hydration/notion-primary-evidence.json', import.meta.url), 'utf8'));
const help = 'https://www.notion.com/help/';

test('each public observation has distinct, scoped provenance', () => {
  assert.equal(data.referenceProduct, 'Notion');
  assert.equal(new Date(data.observedAt).toISOString().slice(0, 10), data.observedAt);
  assert.doesNotMatch(data.edition, /\bcurrent\b/i);
  const seen = new Set();
  for (const { source, status, summary } of data.findings) {
    assert.ok(summary.trim());
    assert.ok(!seen.has(source), source);
    seen.add(source);
    if (source.startsWith('research-gap:')) assert.equal(status, 'unverified');
    else {
      assert.match(source, /^https:\/\/www\.notion\.com\/help\/[a-z0-9-]+$/);
      assert.equal(status, 'verified');
    }
  }
});

test('covers distinct public access and recovery paths without generalizing consultant invites', () => {
  const finding = slug => data.findings.find(row => row.source === help + slug)?.summary ?? '';
  assert.match(finding('public-pages-and-web-publishing'), /unpublish.*link/i);
  assert.match(finding('duplicate-delete-and-restore-content'), /30 days.*30 days/i);
  assert.match(finding('export-your-content'), /7 days/i);
  assert.match(finding('search'), /database search/i);
  assert.match(finding('secondary-emails'), /Enterprise/);
  assert.match(finding('add-members-admins-guests-and-groups'), /consultant/i);
  assert.ok(data.findings.some(row => row.source === 'research-gap:notion-pending-invitation-revocation'
    && row.status === 'unverified' && /member.*guest/i.test(row.summary)));
});

test('hydration preserves every source but grants no decision readiness', async t => {
  const checkout = mkdtempSync(join(tmpdir(), 'notion-evidence-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  const result = await hydratePrompt({ checkout, prompt: 'You are explicitly assigned the architect. Clone Notion',
    now: data.observedAt + 'T12:00:00Z' });
  assert.equal(result.decisionReadiness.architectureReady, false);
  for (const { source, summary } of data.findings) {
    const matches = result.researchFindings.filter(item => item.provenance === source);
    assert.equal(matches.length, 1, source);
    assert.equal(matches[0].summary, summary);
    assert.equal(matches[0].status, 'unverified');
    assert.ok(matches[0].includedBecause.includes(data.observedAt));
  }
});
