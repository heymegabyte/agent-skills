#!/usr/bin/env node
/**
 * Synchronize shared one-line signatures across assistant mirrors and doctrine.
 * Run without arguments to update drifted text or with --check to report drift.
 * Exit 0 for success, 1 for drift in check mode, 2 for invalid usage or I/O errors.
 */
import { isUtf8 } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import {
  chmodSync, closeSync, lstatSync, openSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(import.meta.url);
const ROOT = join(dirname(SCRIPT), '..');

const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.ruff_cache', 'skills', 'archives']);
const SKIP_EXT = /\.(png|jpe?g|gif|ico|woff2?|ttf|otf|pdf|zip|lock|webp|svg)$/i;

// ── CANONICAL managed values — EDIT HERE ONCE; sync propagates everywhere ──
const MANAGED = [
  {
    name: 'stack-line',
    // Keep each replacement within a single line, including in CRLF mirrors.
    // Mirrors the current canonical runtime, frontend and authentication stack.
    pattern: /CF Workers.*?PostHog[ \t]*\|[ \t]*Sentry/g,
    canonical: "CF Workers + Hono | React 19 + Vite + ui.theme.tools (`@theme.tools/ui` — exclusive component system for ALL sites, apps, dashboards, admin consoles, calendars, and portals; NO Angular / NO Spartan UI) | D1/Neon | Drizzle v1-rc | Better Auth | Stripe + Link (default) · Square on request | Inngest | Amazon SES | Bun | Playwright v1.63+ | PostHog | Sentry",
  },
  {
    name: 'counts-line',
    // The "N categories, N reference docs, N agents." claim in the thin platform
    // stubs (CODEX.md / GEMINI.md / AMP.md / QODO.MD / replit.md). Keep in step
    // with bin/check-doc-counts.sh derived actuals (gate 14 asserts these files).
    pattern: /\d+ categories, \d+ reference docs, \d+ agents\./g,
    canonical: '23 categories, 151 reference docs, 55 agents.',
  },
  {
    name: 'desc-category-count',
    // The "N-category product-building OS" phrase in mirror frontmatter descriptions
    // (.cursor .mdc / .windsurf / .augment / .goose recipe / publish.yml heredocs).
    pattern: /\d+-category product-building OS/g,
    canonical: '23-category product-building OS',
  },
  {
    name: 'desc-stack',
    // The compact stack descriptor inside those same frontmatter descriptions.
    // Match only the compact descriptor, including the optional legacy totals.
    pattern: /CF Workers\+Hono, (?:Angular|React 19\+Vite \/ Angular 22\+Spartan), D1, Drizzle, Clerk, (?:Stripe|Square\/Stripe)\.(?: \d+ reference docs, \d+ agents\.)?/g,
    canonical: 'Cloudflare Workers and Hono, React 19 with Vite and ui.theme.tools, D1, Drizzle, Better Auth and Stripe.',
  },
  {
    name: 'lint-line',
    // Include the previous form in the pattern when changing the lint policy.
    pattern: /- Lint: oxlint \+ ESLint \+ Prettier \(never Biome\); lefthook, not husky/g,
    canonical: '- Lint: oxlint + ESLint + Prettier (never Biome); lefthook, not husky',
  },
];

function walk(dir, changes) {
  for (const name of readdirSync(dir).sort()) {
    // Only root skills is a submodule. Nested skills directories include mirrors.
    if (SKIP_DIRS.has(name) && (name !== 'skills' || dir === ROOT)) continue;
    const path = join(dir, name);
    if (path === SCRIPT) continue;
    const info = lstatSync(path);
    if (info.isDirectory()) {
      walk(path, changes);
      continue;
    }
    if (!info.isFile() || SKIP_EXT.test(name)) continue;
    const bytes = readFileSync(path);
    if (bytes.includes(0) || !isUtf8(bytes)) continue;
    const original = bytes.toString('utf8');
    let updated = original;
    for (const { pattern, canonical } of MANAGED) {
      updated = updated.replace(pattern, () => canonical);
    }
    if (updated !== original) changes.push({ path, info, original, updated });
  }
}

function publish({ path, info, original, updated }) {
  const temp = join(dirname(path), '.mirror-' + randomUUID());
  const fd = openSync(temp, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, updated);
    } finally {
      closeSync(fd);
    }
    chmodSync(temp, info.mode & 0o777);
    const current = lstatSync(path);
    if (!current.isFile() || current.dev !== info.dev || current.ino !== info.ino
      || current.mode !== info.mode || !readFileSync(path).equals(Buffer.from(original))) {
      throw new Error('Mirror changed during sync: ' + relative(ROOT, path));
    }
    renameSync(temp, path);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}

function main(args) {
  if (args.length > 1 || (args.length && args[0] !== '--check')) {
    console.error('Usage: node bin/sync-mirrors.mjs [--check]');
    return 2;
  }
  const changes = [];
  walk(ROOT, changes);
  if (!changes.length) {
    console.log('sync-mirrors: all targets already in sync.');
    return 0;
  }
  if (args[0] === '--check') {
    console.error(`sync-mirrors: ${changes.length} target(s) drifted. Run node bin/sync-mirrors.mjs`);
    for (const { path } of changes) console.error('  ' + relative(ROOT, path));
    return 1;
  }
  for (const change of changes) {
    publish(change);
    console.log('Updated ' + relative(ROOT, change.path));
  }
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error('sync-mirrors:', error.message);
  process.exitCode = 2;
}
