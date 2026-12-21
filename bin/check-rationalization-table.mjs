#!/usr/bin/env node
// check-rationalization-table.mjs — advisory linter for discipline-skill hygiene.
//
// A discipline skill (one that enforces a rule the agent may rationalize away under
// pressure) should carry a rationalization table + red-flags list so the agent can
// self-diagnose when it's about to violate the rule. This scans SKILL.md and rules/*.md
// for markers that indicate discipline content, then checks whether those markers are
// present. Advisory only — NOT a blocking gate. Promote to info-section in lint-all.sh
// after it runs clean a while (matches check-skill-length precedent).
//
// Usage:
//   node bin/check-rationalization-table.mjs           # human-readable
//   node bin/check-rationalization-table.mjs --json     # { meta, violations[], summary }
//   node bin/check-rationalization-table.mjs --ci        # exit 1 on any violation

import { inventory, prose, report } from './lib/skill-advisories.mjs';

// Is this file a discipline rule (prohibits a behavior, not just describing a pattern)?
function isDiscipline(text) {
  const markers = [
    /NO\s+\w+\s+WITHOUT/i,         // "NO SKILL WITHOUT A FAILING TEST"
    /Iron\s+Law/i,                  // "Iron Law: ..."
    /never\s+skip/i,               // "never skip X"
    /delete\s+(it|the|means)/i,   // "delete it, start over"
    /no\s+exception/i,             // "no exceptions"
    /MUST\s+NOT|MUST\s+NEVER/i,   // MUST NOT / MUST NEVER
    /hard\s+gate/i,                // "hard gate"
    /red.flag/i,                   // an existing red-flags list
    /rationalization/i,            // an existing rationalization table
    /stop\s+and\s+start\s+over/i, // "STOP and start over"
  ];
  return markers.some((re) => re.test(text));
}

function cells(line) {
  return line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim());
}

function hasRationalizationTable(lines) {
  return lines.some((line, i) => {
    if (!line.includes('|')) return false;
    const header = cells(line);
    if (!header.some(cell => /\b(excuses?|rationalizations?)\b/i.test(cell)) ||
        !header.some(cell => /\b(reality|rebuttal|response)\b/i.test(cell))) return false;
    const separator = cells(lines[i + 1] ?? '');
    const row = cells(lines[i + 2] ?? '');
    return header.length >= 2 && separator.length === header.length &&
      separator.every(cell => /^:?-+:?$/.test(cell)) && row.filter(Boolean).length >= 2;
  });
}

function hasRedFlags(lines) {
  let section = false;
  for (const line of lines) {
    if (/^ {0,3}#{1,6}\s/.test(line)) section = /\bred[ -]flags?\b/i.test(line);
    else if (section && /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(line)) return true;
  }
  return false;
}

const scan = inventory({ rules: true });
const violations = [];
for (const [file, raw] of scan.documents) {
  const lines = raw.split(/\r\n?|\n/);
  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((line, i) => i > 0 && line.trim() === '---');
    if (end > 0) lines.splice(0, end + 1);
  }
  const body = prose(lines);
  if (!isDiscipline(body.join('\n'))) continue;
  const hasTable = hasRationalizationTable(body);
  const hasFlags = hasRedFlags(body);

  if (!hasTable && !hasFlags) {
    violations.push({ file, kind: 'missing-both', detail: 'discipline rule with no rationalization table or red-flags list' });
  } else if (!hasTable) {
    violations.push({ file, kind: 'missing-table', detail: 'has red-flags but no rationalization table' });
  } else if (!hasFlags) {
    violations.push({ file, kind: 'missing-red-flags', detail: 'has rationalization table but no red-flags list' });
  }
}

violations.sort((a, b) => a.file.localeCompare(b.file));

report(scan, violations, '✓ discipline guidance checks passed', 'Discipline guidance',
  v => '  ' + v.kind.padEnd(18) + ' ' + v.file + ' — ' + v.detail);
