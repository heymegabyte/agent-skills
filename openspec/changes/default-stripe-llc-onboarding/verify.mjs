import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../../../' + path, import.meta.url), 'utf8');
const skill = read('skills/stripe/SKILL.md');
const rule = read('rules/payments.md');
const heading = '## New Stripe accounts for independent LLCs';
function procedure(text) {
  const parts = text.split(heading);
  assert.equal(parts.length, 2, 'expected one onboarding procedure');
  return parts[1].split('\n## ')[0].trim();
}
const policy = procedure(skill);
assert.equal(policy, procedure(rule));
for (const phrase of [
  'United States (US)', 'without asking again', 'explicit country override',
  'conflicting evidence', 'existing accounts unchanged', 'account switcher',
  'legal business name', 'account ID', 'separate account', 'without sharing data',
  'confirmed name and domain', 'one create', 'timeout', 'delayed',
  'never retry', 'activation', 'attestations', 'payments', 'paid Stripe Atlas',
]) assert.ok(policy.includes(phrase), phrase);
assert.match(skill, /^description: .*Stripe account onboarding/m);
assert.match(skill, /^triggers: .*"new Stripe account".*"LLC onboarding"/m);
assert.match(rule, /^  - "stripe"$/m);
assert.match(read('_packs/payments.yml'), /^  - rules\/payments$/m);
assert.match(read('_router.md'), /rules\/payments\.md/);
console.log('Stripe onboarding policy and payment routing verified');
