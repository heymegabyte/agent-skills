#!/usr/bin/env node
/**
 * Audit metadata for rules/*.md and every top-level skill directory.
 * Requires Python 3 with the router's PyYAML dependency.
 * --root DIR selects a catalog. --json prints the dashboard envelope.
 * --ci leaves all findings advisory. Operational failures return 2.
 */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { hasIntroduction, scanCatalog } from './lib/audit-catalog.mjs';

// This is a naming heuristic, not a schema requirement. Keep activity nouns
// accepted by the existing catalog, including short names such as "brief".
const ACTIVITY_SUFFIX = /(?:ing|tion|sion|ity|ance|ence|ment|ics|ine|loop|system|style|brief|memory|defaults|recovery|polish|research)$/i;

function audit(entries) {
  const findings = [];
  const byKind = {};
  for (const { file, skipped, invalid, name, body, hasMoscowTag } of entries) {
    if (skipped) continue;
    function advisory(kind, detail) {
      findings.push({ file, kind, confidence: 'MEDIUM', detail });
      byKind[kind] = (byKind[kind] ?? 0) + 1;
    }
    if (invalid) {
      advisory('invalid-frontmatter', 'Check the YAML delimiters, unique keys and routing field types.');
      continue;
    }
    if (!hasMoscowTag) {
      advisory('missing-moscow', 'Optional priority tags include [MUST], [SHOULD] and [COULD].');
    }
    if (name && !ACTIVITY_SUFFIX.test(name.trim())) {
      advisory('non-gerund-name', `Name ${JSON.stringify(name)} has no recognized activity suffix.`);
    }
    if (!hasIntroduction(body, { stopAtQuote: true })) {
      advisory('no-summary', 'Add an introduction after the H1 before the next heading or blockquote.');
    }
  }
  return { summary: { scanned: entries.length, flagged: findings.length, byKind }, findings };
}

function printReport({ summary, findings }) {
  let last;
  for (const { file, confidence, kind, detail } of findings) {
    if (file !== last) console.log('\n' + file);
    console.log(`  [${confidence}] ${kind}: ${detail}`);
    last = file;
  }
  console.log('\n--- summary ---');
  console.log(`scanned : ${summary.scanned}`);
  console.log(`flagged : ${summary.flagged}`);
  for (const [kind, count] of Object.entries(summary.byKind)) console.log(`  ${kind}: ${count}`);
}

try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  const report = audit(scanCatalog(values.root ?? resolve(import.meta.dirname, '..')));
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printReport(report);
} catch (error) {
  console.error('Metadata audit failed:', error.message);
  process.exitCode = 2;
}
