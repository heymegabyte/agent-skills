import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from '../bin/worker-skill-budget.mjs';

const prompt = lines => [{ role: 'developer', content: [{ text:
  '<skills_instructions>\n### Skill roots\n- `r1` = `/sample`\n### Available skills\n' + lines + '\n</skills_instructions>' }] }];
test('compare provider catalogs by name and resolved location including aliases', () => {
  const before = catalog(prompt('- app:seo: (file: r1/seo/SKILL.md)\n- seo: (file: r1/seo/SKILL.md)'));
  const after = catalog(prompt('- app:seo [r1]\n- seo [r1]'));
  assert.deepEqual(before.entries, after.entries);
  assert.ok(before.bytes > after.bytes);
  assert.equal(after.entries.length, 2);
  assert.notDeepEqual(after.entries, catalog(prompt('- seo [r1]')).entries);
  assert.notDeepEqual(after.entries, catalog(prompt('- app:seo [r1]\n- seo: (file: /another/SKILL.md)')).entries);
});
test('missing, spoofed and unfamiliar formats cannot count as a passing catalog', () => {
  assert.throws(() => catalog([]));
  assert.throws(() => catalog([{...prompt('- test [r1]')[0],role:'user'}]));
  assert.throws(() => catalog(prompt('- test [r9]')));
  assert.throws(() => catalog(prompt('- unknown')));
});
