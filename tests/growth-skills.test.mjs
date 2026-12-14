import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const skill = name => readFileSync(new URL('../' + name + '/SKILL.md', import.meta.url), 'utf8');
const brand = skill('09-brand-and-content-system');
const growth = skill('13-observability-and-growth');
const ideas = skill('14-independent-idea-engine');
const site = skill('15-site-generation');
const seo = skill('23-content-seo');

test('search guidance separates schema eligibility from measurable results', () => {
  for (const text of [brand, growth, seo]) {
    assert.doesNotMatch(text, /highest AI-citation|citation magnet|<0\.3% adoption/i);
    assert.match(text, /1,500–2,000/);
    assert.match(text, /citations?/i);
  }
  for (const text of [brand, site, seo]) {
    assert.match(text, /2,000/);
    assert.match(text, /imported/i);
    assert.match(text, /cached/i);
  }
  assert.doesNotMatch(brand, /validate-logo-singularity/);
  assert.match(seo, /x-default/);
});

test('capture boundaries and retries distinguish intent from confirmed value', () => {
  assert.doesNotMatch(growth, /Square-Signature|6-hr replay|tracesSampleRate: 1\.0|auto-routes|auto-merges|autocapture:true/);
  assert.match(growth, /x-square-hmacsha256-signature/i);
  assert.match(growth, /same idempotency key/i);
  assert.match(growth, /raw body/i);
  assert.match(growth, /consent.{0,70}before/i);
  assert.match(growth, /confirmed booking/i);
  const snippet = growth.match(/\x60\x60\x60json\n([\s\S]*?)\n\x60\x60\x60/);
  assert.ok(snippet);
  assert.equal(JSON.parse(snippet[1]).observability.traces.enabled, true);
});

test('idea decisions preserve authority and independently scored evidence', () => {
  assert.match(ideas, /0\.8/);
  assert.match(ideas, /positive net value/);
  assert.match(ideas, /two consecutive/i);
  assert.match(ideas, /authority/);
  assert.doesNotMatch(ideas, /confidence boost|opencode-swarm|cap at 5 web searches/i);
});

test('site verification uses available checks and remains readable without scripts', () => {
  assert.doesNotMatch(site, /body \{ opacity: 0|USE ALL images|scripts\/check-routes|useLocation\(\)/);
  for (const term of ['HeadContent', 'font-display', 'Siteverify', 'reduced motion', 'explicit origin']) {
    assert.ok(site.includes(term), term);
  }
  const tools = new Set(site.match(/[\w-]+\.(?:mjs|sh)\b/g));
  assert.ok(tools.has('validate-route-metadata.mjs') && tools.has('validate-page-set-completeness.mjs'));
  for (const file of tools) {
    assert.ok(statSync(new URL('../15-site-generation/' + file, import.meta.url)).isFile(), file);
  }
});
