#!/usr/bin/env node
/**
 * skill-health-report.mjs — advisory scores for numbered skills.
 * Requires Python 3 and PyYAML 6, as used by the release validator.
 *
 * Health combines:
 *   - token cost: estimated tokens (Unicode code points / 4) across all *.md files in the skill dir
 *   - retrieval proxy: count of distinct trigger phrases in SKILL.md frontmatter
 *   - health = normalizedTriggers / (normalizedTokens + 0.01)  (leaner + more discoverable = better)
 *
 * Activation counts from ~/.claude/agent-memory/ if present; else "unknown".
 *
 * @example
 *   node bin/skill-health-report.mjs
 *   node bin/skill-health-report.mjs --json
 *   node bin/skill-health-report.mjs --ci
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const JSON_FLAG = process.argv.includes('--json');

function estimateTokens(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += estimateTokens(path);
    else if (entry.isFile() && entry.name.endsWith('.md')) {
      const text = readFileSync(path, 'utf8');
      total += Math.ceil([...text].length / 4);
    }
  }
  return total;
}

// Batch the same header validation used by the release tools. Do not rank partial data.
function triggerCounts(dirs) {
  const paths = dirs.map(dir => join(dir, 'SKILL.md'));
  for (const path of paths) {
    if (!lstatSync(join(ROOT, path)).isFile()) throw new Error('Expected a regular file at ' + path);
  }
  const raw = execFileSync('python3', ['-B', 'bin/lib/skill_metadata.py', '--triggers-only', ...paths], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 30000,
  });
  return JSON.parse(raw).map(list =>
    new Set(list.map(phrase => phrase.trim().toLowerCase().normalize('NFC'))).size);
}

function loadActivations() {
  const counts = new Map();
  if (!process.env.HOME) return counts;
  const memDir = join(process.env.HOME, '.claude', 'agent-memory');
  let entries;
  try { entries = readdirSync(memDir, { withFileTypes: true }); } catch { return counts; }

  function count(event) {
    const key = event?.skill ?? event?.skillId ?? event?.name;
    if (typeof key === 'string' && key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const entry of entries) {
    if (!entry.isFile() || !/\.jsonl?$/i.test(entry.name)) continue;
    let text;
    try { text = readFileSync(join(memDir, entry.name), 'utf8'); } catch { continue; }
    if (/\.jsonl$/i.test(entry.name)) {
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try { count(JSON.parse(line)); } catch { /* Ignore individual malformed records. */ }
      }
    } else {
      let data;
      try { data = JSON.parse(text); } catch { continue; }
      if (Array.isArray(data)) data.forEach(count);
      else count(data);
    }
  }
  return counts;
}

/**
 * Normalize an array of numbers to [0,1] using min-max.
 * @param {number[]} arr
 * @returns {number[]}
 */
function minMaxNormalize(arr) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  if (max === min) return arr.map(() => 0.5);
  return arr.map(v => (v - min) / (max - min));
}

const dirs = readdirSync(ROOT, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && /^\d{2}-/.test(entry.name))
  .map(entry => entry.name)
  .sort();
if (!dirs.length) throw new Error('No numbered skills found');
const triggers = triggerCounts(dirs);
const activationMap = loadActivations();
const skills = dirs.map((id, index) => {
  const activations = (activationMap.get(id.slice(3)) ?? 0) + (activationMap.get(id) ?? 0);
  return {
    id,
    tokens: estimateTokens(join(ROOT, id)),
    triggers: triggers[index],
    activations: activations || 'unknown',
    health: 0,
  };
});

// Compute health scores — attach norm values to each skill object before sorting
const tokenArr = skills.map(s => s.tokens);
const triggerArr = skills.map(s => s.triggers);

const normTokens = minMaxNormalize(tokenArr);
const normTriggers = minMaxNormalize(triggerArr);

for (let i = 0; i < skills.length; i++) {
  const s = skills[i];
  const nt = normTokens[i];
  const ntr = normTriggers[i];
  // health = normalizedTriggers / (normalizedTokens + epsilon)
  // Higher triggers + lower tokens = better health
  s.health = parseFloat((ntr / (nt + 0.01)).toFixed(4));
  // Store for review-candidate badness (must be attached BEFORE sort reorders array)
  s._normToken = nt;
  s._normTrigger = ntr;
}

// Sort best → worst health
skills.sort((a, b) => b.health - a.health);

// Flag top-5 highest-token / lowest-trigger as review candidates
// badness = high _normToken + low _normTrigger
const reviewCandidates = [...skills]
  .sort((a, b) => (b._normToken + (1 - b._normTrigger)) - (a._normToken + (1 - a._normTrigger)))
  .slice(0, 5)
  .map(s => s.id);

// ── output ────────────────────────────────────────────────────────────────────

if (JSON_FLAG) {
  process.stdout.write(JSON.stringify({
    generated: new Date().toISOString(),
    skills: skills.map(s => ({
      id: s.id,
      tokens: s.tokens,
      triggers: s.triggers,
      activations: s.activations,
      health: s.health,
      reviewCandidate: reviewCandidates.includes(s.id),
    })),
    reviewCandidates,
  }, null, 2) + '\n');
} else {
  const col = (s, w) => String(s).padEnd(w);
  const rpad = (s, w) => String(s).padStart(w);

  console.log('\n── Skill Health Report ──────────────────────────────────────────────');
  console.log(
    col('Rank', 5) + col('Skill', 42) + rpad('Tokens', 9) + rpad('Triggers', 10) +
    rpad('Activations', 13) + rpad('Health', 9) + '  Flags'
  );
  console.log('─'.repeat(90));

  skills.forEach((s, i) => {
    const flag = reviewCandidates.includes(s.id) ? '⚠ review' : '';
    console.log(
      col(i + 1, 5) +
      col(s.id, 42) +
      rpad(s.tokens.toLocaleString(), 9) +
      rpad(s.triggers, 10) +
      rpad(String(s.activations), 13) +
      rpad(s.health.toFixed(3), 9) +
      '  ' + flag
    );
  });

  console.log('\n── Review Candidates (high-token / low-trigger) ─────────────────────');
  reviewCandidates.forEach((id, i) => {
    const s = skills.find(x => x.id === id);
    console.log(`  ${i + 1}. ${id}  (tokens: ${s?.tokens?.toLocaleString()}, triggers: ${s?.triggers})`);
  });
  console.log('');
}
