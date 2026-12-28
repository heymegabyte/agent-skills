#!/usr/bin/env node
// check-skill-length.mjs — advisory line-budget audit for skills.
//
// Locks in compression: a SKILL.md is a lean table of contents (depth lives one
// level deep in sibling refs). This flags SKILL.md / supporting docs that drift
// back over budget. Standalone tool (like audit-instruction-files.mjs), NOT yet a
// blocking lint-all gate — promote to an info section after it runs clean a while.
//
// Usage:
//   node bin/check-skill-length.mjs           # human-readable
//   node bin/check-skill-length.mjs --json     # { meta, violations[], summary }
//   node bin/check-skill-length.mjs --ci       # exit 1 on any violation
//
// Budgets (lines): SKILL.md ≤ 250 (lean TOC), supporting *.md ≤ 350.
// Override per-file with a standalone `<!-- length-ok -->` marker (intentional length).

import { inventory, prose, report } from './lib/skill-advisories.mjs';

const skillBudget = 250;
const supportBudget = 350;
const scan = inventory({ support: true });
const violations = [];
for (const [file, text] of scan.documents) {
  const rows = text.split(/\r\n?|\n/);
  if (rows.at(-1) === '') rows.pop();
  const lines = rows.length;
  const isSkill = file.endsWith('/SKILL.md');
  const budget = isSkill ? skillBudget : supportBudget;
  if (lines <= budget) continue;
  if (prose(rows).some(row => /^\s*<!--\s*length-ok\s*-->\s*$/.test(row))) continue;
  violations.push({ file, lines, budget, kind: isSkill ? 'SKILL.md' : 'support' });
}
violations.sort((a, b) => b.lines - a.lines || a.file.localeCompare(b.file));
report(scan, violations, '✓ all skill docs within line budget', 'Skill line budget',
  v => '  ' + v.lines + ' > ' + v.budget + '  ' + v.kind.padEnd(8) + ' ' + v.file,
  { skillBudget, supportBudget });
