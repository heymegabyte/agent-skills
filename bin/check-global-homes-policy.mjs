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
 * hole: it compares each present home's policy block with the canonical mirror and
 * verifies the canonical marker against config/instruction-targets.json.
 *
 * Deterministic managed block comparison, skips gracefully when a home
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
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_OUT = process.argv.includes('--json');
const FIX = process.argv.includes('--fix');
const rootArg = process.argv.indexOf('--installed-root');
if (rootArg !== -1 && (!process.argv[rootArg + 1] || process.argv[rootArg + 1].startsWith('--'))) {
  throw new Error('--installed-root requires a directory');
}
const installedRoot = rootArg === -1 ? homedir() : resolve(process.argv[rootArg + 1]);

// The deployed global homes agents load. Extend as new agent harnesses are added.
const HOMES = [
  join(installedRoot, '.claude/CLAUDE.md'),
  join(installedRoot, '.codex/AGENTS.md'),
  join(installedRoot, '.gemini/GEMINI.md'),
  join(installedRoot, '.config/opencode/AGENTS.md'),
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
if (!canonical || !block || digestOf(block) !== canonical) {
  process.stderr.write('✗ global-homes-policy: canonical block or configured digest is missing or inconsistent\n');
  process.exit(2);
}

const results = [];
for (const path of HOMES) {
  if (!existsSync(path)) {
    results.push({ path, status: 'absent' });
    continue;
  }
  const content = readFileSync(path, 'utf8');
  const beginMarkers = content.match(/<!--\s*EMDASH:POLICY:BEGIN/g) ?? [];
  const endMarkers = content.match(/<!--\s*EMDASH:POLICY:END/g) ?? [];
  const installedBlock = content.match(BLOCK_RE)?.[0];
  if (beginMarkers.length !== 1 || endMarkers.length !== 1 || !installedBlock) {
    results.push({ path, status: 'drift', installed: null, canonical, reason: 'missing, duplicate, or malformed policy block' });
    continue;
  }
  const installed = digestOf(installedBlock);
  if (installedBlock === block) {
    results.push({ path, status: 'ok', digest: installed });
  } else if (FIX) {
    writeFileSync(path, content.replace(BLOCK_RE, () => block));
    results.push({ path, status: 'fixed', from: installed, to: canonical });
  } else {
    results.push({ path, status: 'drift', installed, canonical, reason: 'policy content or metadata differs' });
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
  else if (r.status === 'fixed') process.stderr.write(`  FIXED  ${r.path}  ${r.from} -> ${r.to}\n`);
  else process.stderr.write(`  DRIFT  ${r.path}  ${r.reason}  installed=${r.installed}  canonical=${r.canonical}\n`);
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
