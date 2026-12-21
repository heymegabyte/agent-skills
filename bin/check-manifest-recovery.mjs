#!/usr/bin/env node
/**
 * Validate website recovery links and documents offline with Python 3 and PyYAML.
 * Run without arguments for advisory findings, or with --ci to exit 1 on gaps.
 * Invalid inputs exit 2. The router budget and live index are outside this check.
 */
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { catalog, linksInText } from './lib/crosslinks.mjs';

const root = join(import.meta.dirname, '..');
const manifest = 'rules/website-build-manifest.md';
const modules = new Set(['contact-forms-and-endpoints', 'custom-error-pages', 'pwa-kit']);

const MUST_RECOVER = [
  'projectsites-cloudflare-first', // CF infra LAW (allowed infra, hot path, Hyperdrive, capability manifest)
  'production-observability-default-on', // analytics instrumentation (skill 16 §6)
  'ai-agent-security', // when Phase-4 AI-native spiral ships chat/tool-calls/agents
  'feature-flags', // every new feature behind a flag (Hard Gate)
  'email-deliverability', // every-form deliverability gate
  // Universal 06-build-and-slice-loop submodules — every site needs these, and the
  // whole skill drops for budget, so each MUST stay in the manifest catalog or it's
  // silently unreachable on a one-line prompt (the catalog-removal regression).
  ...modules,
  '07-quality-and-verification', // detailed a11y/WCAG/skip-link/completeness gate specs + validators
  '08-deploy-and-runtime-verification', // deploy + CDN-purge + prod-E2E + rollback runtime checks
  'website-page-and-site-gates', // per-page/site/entity gates extracted from always.md (loads only on site prompts)
  'csp-trusted-types', // CSP L3 + nonce + Trusted Types + COOP/COEP — every site's security headers
];

function packMembers() {
  const script = `
import json
from pathlib import Path
from pack_contract import named_pack
members = named_pack(Path("../../_packs"), "website-build")
if "rules/website-build-manifest" not in members:
    raise ValueError("Missing website-build pack or manifest membership")
print(json.dumps(members))
`;
  const data = execFileSync('python3', ['-B', '-c', script], {
    cwd: join(import.meta.dirname, 'lib'), encoding: 'utf8', timeout: 15000, stdio: 'pipe',
  });
  return JSON.parse(data).filter(member => member !== 'rules/website-build-manifest');
}

function recoveryLinks() {
  if (!lstatSync(join(root, 'rules')).isDirectory() || !lstatSync(join(root, manifest)).isFile()) {
    throw new Error('Expected a local manifest');
  }
  const lines = readFileSync(join(root, manifest), 'utf8').split(/\r\n?|\n/);
  if (lines[0]?.trimEnd() === '---') {
    const close = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
    if (close < 0) throw new Error('Unterminated manifest frontmatter');
    lines.splice(0, close + 1);
  }
  // The manifest formats individual wiki references as inline code.
  const body = lines.join('\n').replace(/(?<!`)`(\[\[[\w/-]+\]\])`(?!`)/g, '$1');
  return new Set(Array.from(linksInText(body), link => link.slug));
}

function check(ci) {
  const members = packMembers();
  const links = recoveryLinks();
  const { resolve } = catalog();
  const bad = [];
  function verify(kind, name, path) {
    const expected = path.endsWith('/SKILL.md') ? path.slice(0, -9) : path;
    if (!links.has(name)) bad.push([kind, name, 'not referenced in ' + manifest]);
    else if (resolve(name) !== expected || !lstatSync(join(root, path), { throwIfNoEntry: false })?.isFile()) {
      bad.push([kind, name, 'missing or ambiguous target ' + path]);
    }
  }
  for (const name of MUST_RECOVER) {
    const path = modules.has(name) ? '06-build-and-slice-loop/' + name + '.md'
      : /^\d\d-/.test(name) ? name + '/SKILL.md' : 'rules/' + name + '.md';
    verify('must-recover', name, path);
  }
  for (const member of members) {
    if (member.startsWith('bin/')) throw new Error('Expected a website document, got ' + member);
    const path = member.startsWith('rules/') ? member + '.md' : member + '/SKILL.md';
    verify('pack-member', member.replace(/^rules\//, ''), path);
  }
  console.log('=== manifest-recovery (every dropped website-essential rule must be recoverable) ===');
  const result = bad.length ? '✗ ' + bad.length + ' unrecoverable' : '✓ all referenced';
  console.log(`  ${MUST_RECOVER.length} must-recover + ${members.length} pack members · ${result}`);
  for (const [kind, name, reason] of bad) console.error(`  ✗ [${kind}] [[${name}]] ${reason}`);
  if (ci && bad.length) process.exitCode = 1;
}

try {
  const { values } = parseArgs({ options: { ci: { type: 'boolean' } } });
  check(values.ci);
} catch (error) {
  console.error('Manifest recovery failed:', error.stderr?.trim().split('\n').at(-1) || error.message);
  process.exitCode = 2;
}
