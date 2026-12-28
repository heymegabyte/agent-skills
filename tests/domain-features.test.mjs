import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const base = new URL('../15-site-generation/', import.meta.url);
const read = (name) => readFileSync(new URL(name, base), 'utf8');
const guide = read('domain-features.md');

test('retain each domain profile and require evidence for category selection', () => {
  const profiles = [
    'Restaurant/Cafe',
    'Salon/Spa',
    'Medical/Dental',
    'Legal',
    'Fitness/Gym',
    'Automotive',
    'Construction/Contractor',
    'Photography',
    'Real Estate',
    'Education',
    'Financial/Accounting',
    'Retail',
    'Non-Profit',
    'Government/Institutional',
    'SaaS/Tech',
    'Church/Religious',
    'Pet Services',
    'Wedding/Events',
  ];
  const headings = guide.match(/^### .+$/gm);
  for (const label of profiles)
    assert.equal(headings.filter((x) => x === '### ' + label).length, 1, label);
  assert.match(guide, /unresolved classification/i);
  assert.doesNotMatch(
    guide,
    /minimum 4 types|default to generic LocalBusiness|ProfessionalService|LegalService\+Attorney|PetStore\+AnimalShelter/i,
  );
  for (const [, path] of guide.matchAll(/\]\((?!https?:)([^)#]+)(?:#[^)]*)?\)/g)) {
    assert.ok(existsSync(new URL(path, base)), path);
  }
});

test('bind optional integrations to approved channels and working outcomes', () => {
  for (const item of [
    'Amazon SES',
    'Listmonk',
    'PostHog',
    'Sentry',
    'server-side',
    'Turnstile',
    'consent',
    'booking',
    'non-production',
  ])
    assert.ok(guide.includes(item), item);
  assert.doesNotMatch(
    guide,
    /Resend delivery|cal\.diy embed \(DEFAULT|GDPR-compliant|GDPR\/CCPA compliant|4\.8★/i,
  );
});

test('align both giving routes with the template and route floor', () => {
  assert.match(read('page-set-expansion.md'), /\| `nonprofit` \| 14 \| 10 \| 24 \|/);
  assert.match(read('template-system.md'), /Start the extra unchecked/);
  for (const item of [
    '/donate',
    '/give',
    '14 standard',
    '10 specialist',
    'One-time',
    'unchecked',
    'Stripe',
    'monthly',
    'reconcile',
    'liveGoalEnabled',
    'VITE_PROJECTSITES_API',
  ])
    assert.ok(guide.includes(item), item);
  assert.doesNotMatch(
    guide,
    /cover-fees-default-ON|donation-tier-presets|DEFAULT (TO )?MONTHLY|92%|\$25→5 meals/i,
  );
});

test('only show current, matching public campaign totals and preserve overfunding', async () => {
  const block = guide.match(/^```js\n([\s\S]*?)^```$/m);
  assert.ok(block);
  const { campaignProgress } = await import('data:text/javascript,' + encodeURIComponent(block[1]));
  const now = Date.parse('2026-07-11T09:00:00Z');
  const policy = {
    liveGoalEnabled: true,
    apiConfigured: true,
    siteId: 'demo',
    campaignId: 'library',
    currency: 'USD',
    period: '2026-07',
    maxAgeMs: 60000,
  };
  const data = {
    siteId: 'demo',
    campaignId: 'library',
    currency: 'USD',
    period: '2026-07',
    goalMinor: 4000,
    raisedMinor: 4200,
    asOfMs: now - 1000,
  };
  const result = campaignProgress(policy, data, now);
  assert.equal(result.raisedMinor, 4200);
  assert.equal(result.fraction, 1);
  assert.equal(campaignProgress(policy, { ...data, raisedMinor: 0 }, now).fraction, 0);
  assert.equal(campaignProgress(policy, { ...data, raisedMinor: 1000 }, now).fraction, 0.25);
  for (const patch of [
    { siteId: 'other' },
    { campaignId: 'another' },
    { currency: 'EUR' },
    { period: '2026-06' },
    { goalMinor: 0 },
    { raisedMinor: -1 },
    { raisedMinor: '50' },
    { goalMinor: 2.5 },
    { raisedMinor: 2 ** 53 },
    { asOfMs: now + 1 },
    { asOfMs: now - 60001 },
  ]) {
    assert.equal(campaignProgress(policy, { ...data, ...patch }, now), null, JSON.stringify(patch));
  }
  for (const patch of [
    { liveGoalEnabled: false },
    { apiConfigured: false },
    { maxAgeMs: NaN },
    { liveGoalEnabled: 'false' },
  ]) {
    assert.equal(campaignProgress({ ...policy, ...patch }, data, now), null);
  }
  assert.equal(campaignProgress(policy, null, now), null);
  assert.equal(campaignProgress(null, data, now), null);
  assert.equal(campaignProgress(policy, data, NaN), null);
});
