#!/usr/bin/env node
/**
 * Estimate always-eligible source costs before provider-specific truncation.
 * Retain the historical per-file ceiling of UTF-8 bytes / 4, including metadata.
 * Use --json for machine output and --ci to fail on either budget overage.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BUDGET = 38_000;
const ELIGIBLE_BUDGET = 68_000;
const JSON_OUT = process.argv.includes('--json');
const CI = process.argv.includes('--ci');

// Share validated YAML and canonical alias discovery without opening the router database.
const projection = String.raw`
import json, runpy
from pathlib import Path
router = runpy.run_path("bin/skill-router.py")
rows = []
for entry in router["discover_skills"]():
    priority = entry["priority"]
    tier1 = priority == 1 and not entry["id"].startswith("skills/")
    if tier1 or (priority > 1 and "*" in entry["paths"]):
        path = Path(entry["path"])
        rows.append(dict(file=path.as_posix(), tokens=(path.stat().st_size + 3) // 4, tier1=tier1))
print(json.dumps(rows))
`;

const rows = JSON.parse(execFileSync('python3', ['-B', '-c', projection], {
  cwd: ROOT,
  env: { ...process.env, AGENT_SKILLS_ROOT: ROOT },
  encoding: 'utf8',
}));
const tier1 = rows.filter(row => row.tier1);
const eligible = rows.map(({ file, tokens }) => ({ file, tokens }))
  .sort((a, b) => b.tokens - a.tokens || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
const tier1Total = tier1.reduce((s, f) => s + f.tokens, 0);
const eligTotal = eligible.reduce((s, f) => s + f.tokens, 0);
const tier1Over = tier1Total > BUDGET;
const eligOver = eligTotal > ELIGIBLE_BUDGET;
const over = tier1Over || eligOver;

if (JSON_OUT) {
  process.stdout.write(JSON.stringify({
    tier1: { rules: tier1.length, tokens: tier1Total, budget: BUDGET, over: tier1Over },
    eligible: { rules: eligible.length, tokens: eligTotal, budget: ELIGIBLE_BUDGET, over: eligOver },
    heaviest: eligible.slice(0, 8),
  }, null, 2) + '\n');
} else {
  console.log(`=== always-load budget (estimated before routing limits) ===`);
  console.log(`  tier-1 (priority:1):  ${tier1.length} rules · ~${tier1Total} tok · budget ${BUDGET} · ${tier1Over ? '✗ OVER' : '✓ under'}`);
  console.log(`  eligible (+paths:*):  ${eligible.length} rules · ~${eligTotal} tok · budget ${ELIGIBLE_BUDGET} · ${eligOver ? '✗ OVER' : '✓ under'}`);
  if (over) {
    console.log('  FIX: compress the heaviest (per [[instruction-compression-playbook]]) or scope a domain/log rule off paths:["*"]. Heaviest always-eligible:');
    for (const f of eligible.slice(0, 8)) console.log(`    ${String(f.tokens).padStart(5)}  ${f.file}`);
  }
}
process.exitCode = CI && over ? 1 : 0;
