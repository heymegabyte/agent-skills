#!/usr/bin/env node
/**
 * check-global-homes-policy.mjs — verify the EMDASH:POLICY managed block in each
 * DEPLOYED GLOBAL agent home matches the repo canonical digest.
 *
 * WHY: the repo-mirror gates (sync-mirrors --check, harness-manifests, codex-mirror)
 * only cover files INSIDE the repo. The live global homes agents actually load
 * (~/.claude, ~/.codex, ~/.gemini, ~/.config/opencode) are NOT repo-tracked and are
 * NOT chezmoi-managed — so they drift silently. On 2026-11-28, ~/.config/opencode/
 * AGENTS.md sat stale at policy v1.2.0 (sha256:c30476a5) while every other surface
 * had advanced to v1.3.0 (sha256:ab50d27f). Nothing caught it. This gate closes that
 * hole: it compares each present home's installed policy digest to the canonical
 * digest in config/instruction-targets.json.
 *
 * Deterministic digest comparison, zero false-positive, skips gracefully when a home
 * is absent (CI/headless) — same class as the route-health / generated-artifact gates
 * (no soak period; runs as a hard runGate in local pre-commit where the homes exist).
 *
 * Usage:
 *   node bin/check-global-homes-policy.mjs          # human report (stderr)
 *   node bin/check-global-homes-policy.mjs --ci     # exit 1 if any PRESENT home drifts
 *   node bin/check-global-homes-policy.mjs --json    # uniform-json envelope (stdout)
 *   node bin/check-global-homes-policy.mjs --fix     # re-sync drifted homes from canonical
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_OUT = process.argv.includes('--json');
const FIX = process.argv.includes('--fix');

// The deployed global homes agents load. Extend as new agent harnesses are added.
const HOMES = [
  join(homedir(), '.claude/CLAUDE.md'),
  join(homedir(), '.codex/AGENTS.md'),
  join(homedir(), '.gemini/GEMINI.md'),
  join(homedir(), '.config/opencode/AGENTS.md'),
];

const BLOCK_RE = /<!--\s*EMDASH:POLICY:BEGIN[\s\S]*?EMDASH:POLICY:END[^>]*-->/;
const DIGEST_RE = /EMDASH:POLICY:BEGIN[^>]*digest="(sha256:[0-9a-f]+)"/;
const digestOf = (text) => (text.match(DIGEST_RE) || [])[1] || null;

function canonicalDigest() {
  try {
    const t = JSON.parse(readFileSync(join(ROOT, 'config/instruction-targets.json'), 'utf8'));
    return (t.targets || []).map((x) => x.canonicalSourceDigest).find(Boolean) || null;
  } catch {
    return null;
  }
}
function canonicalBlock() {
  // Repo mirrors are held at canonical by the governed tooling; CLAUDE.md is the richest.
  try {
    return (readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8').match(BLOCK_RE) || [])[0] || null;
  } catch {
    return null;
  }
}

const canonical = canonicalDigest();
const block = canonicalBlock();
if (!canonical) {
  process.stderr.write('✗ global-homes-policy: cannot read canonical digest from config/instruction-targets.json\n');
  process.exit(2);
}

const results = [];
for (const path of HOMES) {
  if (!existsSync(path)) {
    results.push({ path, status: 'absent' });
    continue;
  }
  const content = readFileSync(path, 'utf8');
  if (!BLOCK_RE.test(content)) {
    results.push({ path, status: 'no-block' });
    continue;
  }
  const installed = digestOf(content);
  if (installed === canonical) {
    results.push({ path, status: 'ok', digest: installed });
  } else if (FIX && block && digestOf(block) === canonical) {
    writeFileSync(path, content.replace(BLOCK_RE, block));
    results.push({ path, status: 'fixed', from: installed, to: canonical });
  } else {
    results.push({ path, status: 'drift', installed, canonical });
  }
}

const drift = results.filter((r) => r.status === 'drift');
const fixed = results.filter((r) => r.status === 'fixed');
const present = results.filter((r) => r.status !== 'absent');

if (JSON_OUT) {
  const meta = { repo: ROOT, generated_at: new Date().toISOString(), canonical_digest: canonical };
  const summary = {
    present: present.length,
    ok: present.filter((r) => r.status === 'ok').length,
    drift: drift.length,
    fixed: fixed.length,
    absent: results.length - present.length,
  };
  process.stdout.write(JSON.stringify({ meta, homes: results, summary }) + '\n');
}

for (const r of results) {
  if (r.status === 'ok') process.stderr.write(`  ok     ${r.path}\n`);
  else if (r.status === 'absent') process.stderr.write(`  skip   ${r.path} (absent)\n`);
  else if (r.status === 'no-block') process.stderr.write(`  skip   ${r.path} (no policy block)\n`);
  else if (r.status === 'fixed') process.stderr.write(`  FIXED  ${r.path}  ${r.from} -> ${r.to}\n`);
  else process.stderr.write(`  DRIFT  ${r.path}  installed=${r.installed}  canonical=${r.canonical}\n`);
}

if (drift.length) {
  process.stderr.write(
    `✗ global-homes-policy: ${drift.length} global home(s) drifted from canonical — run \`node bin/check-global-homes-policy.mjs --fix\`\n`,
  );
  process.exit(1);
}
process.stderr.write(
  `✓ global-homes-policy: ${present.filter((r) => r.status === 'ok').length}/${present.length} present home(s) at canonical${fixed.length ? `, ${fixed.length} fixed` : ''}; ${results.length - present.length} absent (skipped)\n`,
);
process.exit(0);
