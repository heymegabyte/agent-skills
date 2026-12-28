import assert from 'node:assert/strict';
import test from 'node:test';
import { auditText, fixText, validateRegistry } from '../content-link-audit.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const registry = {
  products: [
    { id: 'theme-tools', name: 'Theme.Tools', aliases: ['theme.tools', 'Theme Tools'], owner: 'Megabyte Labs', canonicalUrl: 'https://theme.tools/', deepLinks: { docs: 'https://theme.tools/docs' }, lifecycle: 'active', verifiedAt: '2026-11-09', verification: {} },
    { id: 'theme', name: 'Theme', aliases: ['Theme App'], owner: 'Megabyte Labs', canonicalUrl: 'https://theme.example/', deepLinks: {}, lifecycle: 'active', verifiedAt: '2026-11-09', verification: {} },
    { id: 'projectsites', name: 'ProjectSites', aliases: ['ProjectSites.dev'], owner: 'Megabyte Labs', canonicalUrl: 'https://projectsites.dev/', deepLinks: {}, lifecycle: 'active', verifiedAt: '2026-11-09', verification: {} },
    { id: 'oneprompt', name: 'OnePrompt', aliases: ['OnePrompt.site'], owner: 'Megabyte Labs', canonicalUrl: 'https://oneprompt.site/', deepLinks: {}, lifecycle: 'active', verifiedAt: '2026-11-09', verification: {} },
    { id: 'issue-link', name: 'IssueLink', aliases: ['issuel.ink'], owner: 'Megabyte Labs', canonicalUrl: 'https://issuel.ink/', deepLinks: {}, lifecycle: 'unresolved', verifiedAt: null, verification: {} }
  ]
};

test('registry validator accepts unique active and unresolved products', () => {
  assert.deepEqual(validateRegistry(registry), []);
});

test('finds every repeated eligible mention and ignores code, URL literals, metadata, images, and existing correct links', () => {
  const text = `---\ntitle: Theme.Tools guide\n---\nTheme.Tools works with Theme.Tools.\n\n[Theme.Tools docs](https://theme.tools/docs)\n\n\`Theme.Tools\`\n\n\`\`\`txt\nTheme.Tools\n\`\`\`\n\n![Theme.Tools screenshot](/image.png)\n\nhttps://theme.tools/`;
  const issues = auditText('fixture.md', text, registry);
  assert.deepEqual(issues.map((issue) => issue.code), ['unlinked-mention', 'unlinked-mention']);
});

test('handles overlapping aliases without substring collisions', () => {
  const issues = auditText('fixture.md', 'Theme.Tools is not Theme App.', registry);
  assert.equal(issues.filter((issue) => issue.product === 'theme-tools').length, 1);
  assert.equal(issues.filter((issue) => issue.product === 'theme').length, 1);
});

test('flags wrong destinations, unresolved products, generic anchors, and broken fragments', () => {
  const text = '[Theme.Tools](https://wrong.example) and IssueLink. [Learn more](https://example.com). [Jump](#missing)\n\n## Present';
  const codes = auditText('fixture.md', text, registry).map((issue) => issue.code);
  assert.deepEqual(codes.sort(), ['broken-fragment', 'generic-anchor', 'unresolved-product', 'wrong-product-destination'].sort());
});

test('requires incoming-link metadata for a discoverable page', () => {
  const issues = auditText('fixture.md', '---\ndiscoverable: true\n---\nNo products.', registry);
  assert.equal(issues.some((issue) => issue.code === 'missing-incoming-link'), true);
});

test('safe fix links every unambiguous mention and is idempotent', () => {
  const source = 'Theme.Tools helps. Theme.Tools docs follow. `Theme.Tools` stays.';
  const once = fixText(source, registry);
  const twice = fixText(once, registry);
  assert.equal(once, twice);
  assert.equal((once.match(/https:\/\/theme\.tools\//g) || []).length, 2);
  assert.match(once, /`Theme\.Tools` stays/);
});

test('preserves sponsored links and recognizes a correct deep link', () => {
  const issues = auditText('fixture.mdx', '<a href="https://theme.tools/docs" rel="sponsored">Theme.Tools</a>', registry);
  assert.deepEqual(issues, []);
});

test('representative research-to-publish fixture transforms to the reviewed article idempotently', () => {
  const fixture = resolve(import.meta.dirname, 'fixtures/content-linking');
  const before = readFileSync(resolve(fixture, 'before.md'), 'utf8');
  const after = readFileSync(resolve(fixture, 'after.md'), 'utf8');
  assert.equal(fixText(before, registry), after);
  assert.equal(fixText(after, registry), after);
  assert.deepEqual(auditText('after.md', after, registry), []);
});
