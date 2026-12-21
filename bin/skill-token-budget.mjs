#!/usr/bin/env node
/** Report declared token budgets. Usage: node bin/skill-token-budget.mjs [--pack NAME] */
import { bodyEvidence, inventory, options } from './lib/skill-health.mjs';

export function budgetReport({ skills, packs }) {
  const totals = new Map([...packs.keys()].map(name => [name, 0n]));
  const lines = ['Skill Token Budgets', 'Skill\tPacks\tBudget\tDescription'];
  let total = 0n;
  let missing = 0;
  let invalid = 0;
  for (const skill of skills) {
    const { budget, invalid: malformed } = bodyEvidence(skill.body);
    const memberships = skill.packs.filter(name => packs.has(name));
    const label = memberships.join(', ') || (/^\d\d-/.test(skill.dir) ? '(unassigned)' : 'N/A');
    if (malformed) invalid++;
    else if (budget === null) missing++;
    else {
      total += budget;
      for (const name of memberships) totals.set(name, totals.get(name) + budget);
    }
    lines.push([skill.dir, label, budget ?? (malformed ? 'invalid' : 'missing'),
      skill.description.replace(/\s+/g, ' ').slice(0, 80)].join('\t'));
  }
  lines.push('Pack subtotals include shared skills in each pack.');
  for (const [name, value] of totals) lines.push('Pack total ' + name + ': ' + value);
  lines.push('Grand total budget: ' + total + ' tokens (declared only, unique skills)',
    'Skills without budget marker: ' + missing, 'Invalid or duplicate markers: ' + invalid,
    'Skills scanned: ' + skills.length);
  return lines.join('\n');
}

if (import.meta.main) {
  try {
    console.log(budgetReport(inventory(options().pack)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
