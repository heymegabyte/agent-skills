#!/usr/bin/env node
/**
 * Report non-core wildcard rules with specific trigger phrases.
 * node bin/audit-path-scope.mjs [--root DIR] [--json] [--ci]
 * Findings are advisory. Invalid or incomplete scans exit 2.
 * Requires the offline router's Python 3 and PyYAML environment.
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';

// The selected catalog supplies data. Only load the router beside this script.
const scan = String.raw`
import json, runpy, sys
from pathlib import Path
parse = runpy.run_path("skill-router.py")["parse_frontmatter"]
rules = Path(sys.argv[1]) / "rules"
if rules.is_symlink():
    raise ValueError("Expected a local rules directory")
rows = []
for path in sorted(rules.iterdir()):
    if path.suffix != ".md":
        continue
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Expected a local rule file: {path.name}")
    fields, _ = parse(path.read_text(encoding="utf-8"), path.name)
    rows.append([path.name, fields.get("paths", []), fields.get("triggers", []), fields.get("pack", "unknown")])
if not rows:
    raise ValueError("No rules found")
json.dump(rows, sys.stdout)
`;

function readRules(root) {
  if (!root.trim()) throw new Error('Expected a catalog directory');
  const result = spawnSync('python3', ['-B', '-c', scan, resolve(root)], {
    cwd: import.meta.dirname, encoding: 'utf8', timeout: 30000, maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim().split('\n').at(-1) || 'Rule scan failed');
  return JSON.parse(result.stdout);
}

// Match complete terms. Generic billing and multi-provider rules need manual review.
const concerns = [
  ['stripe-billing', /\bstripe\b/],
  ['square-payments', /\bsquare\b/],
  ['email', /\b(email|smtp|dkim|spf|dmarc|resend|deliverability)\b/],
  ['auth', /\b(auth|authentication|clerk|login|session|sso|oauth)\b/],
  ['ai-features', /\b(llm|openai|anthropic|embedding|rag)\b/],
  ['e2e-testing', /\b(playwright|e2e)\b/],
  ['d1-database', /\bd1\b/],
  ['ecommerce', /\b(shopify|cart|product catalog|ecommerce)\b/],
];

function audit(rows) {
  const findings = [];
  let universalRules = 0;
  for (const [name, paths, phrases, pack] of rows) {
    if (!paths.includes('*')) continue;
    universalRules++;
    const distinct = new Set(phrases.map(value => value.trim().toLowerCase()));
    if (pack === 'core' || distinct.size < 2) continue;
    const text = [name.toLowerCase(), ...distinct].join('\n').replaceAll('_', ' ');
    const matches = concerns.filter(([, pattern]) => pattern.test(text));
    if (matches.length !== 1) continue;
    findings.push({ file: 'rules/' + name, pack, triggers: distinct.size,
      suggestConcern: 'concern:' + matches[0][0], kind: 'over-scoped-path', confidence: 'MEDIUM' });
  }
  findings.sort((a, b) => b.triggers - a.triggers);
  return { summary: { universalRules, overScoped: findings.length }, findings };
}

try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  const report = audit(readRules(values.root ?? dirname(import.meta.dirname)));
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('=== path-scope audit (advisory) ===');
    console.log('Wildcard rules', report.summary.universalRules, 'Review candidates', report.summary.overScoped);
    for (const row of report.findings) console.log(row.file, row.triggers, 'triggers', row.suggestConcern);
  }
} catch (error) {
  console.error('Path scope audit failed', error.message);
  process.exitCode = 2;
}
