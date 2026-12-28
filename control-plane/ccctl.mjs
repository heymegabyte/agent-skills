#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// ccctl — Claude Control-Plane CLI (deterministic brain for /ship)
// ─────────────────────────────────────────────────────────────────────────────
// Zero-dependency Node ESM. Turns intent + a domain/cwd into an executable plan so
// the AI orchestrates deterministic tools instead of re-deriving infra every time.
//
//   ccctl resolve [domain|repoPath]      → deployment target (repo, worker, urls, dns…)
//   ccctl classify "<intent>" --files a,b → FAST | NORMAL | HIGH-risk lane + test plan
//   ccctl plan [domain] "<intent>" --files a,b → resolve + classify + cache (one blob)
//   ccctl invalidation-plan --files a,b   → fastest-correct cache strategy
//   ccctl verify <url> [--status 200] [--asset /favicon.svg] [--contains "..."]
//   ccctl verify <https-url> --revision <id> [--asset /api/health]
//   ccctl doctor                          → local runtime and credential presence only
//
// Output: JSON envelope on stdout ({ ok, meta, ... }); human diagnostics in error.
// Machine-parse with: ccctl resolve njsk.org | jq .target
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve as pathResolve } from 'node:path';

const VERSION = '1.2.0';
const HERE = dirname(fileURLToPath(import.meta.url));
const REGISTRY_PATH = join(HERE, 'sites.jsonc');

// Basic diagnostics use browser-style headers. Browser verification remains separate.
// (mirrors rules/fetch-defaults.md — keep in sync on Chrome-major bumps).
const REAL_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36';
const REAL_HEADERS = {
  'User-Agent': REAL_UA,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-User': '?1',
  'Sec-Fetch-Dest': 'document',
  'Upgrade-Insecure-Requests': '1',
};

// ── tiny utils ───────────────────────────────────────────────────────────────
const lower = (s) => typeof s === 'string' ? s.toLowerCase() : null;
const expandHome = (p) => (p && p.startsWith('~') ? join(homedir(), p.slice(1)) : p);
const isDomain = (s) => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9-]+)+$/i.test(s) && !s.includes('/');

/** Strip // and /* *​/ comments from JSONC without corrupting strings (URLs!). */
function stripJsonComments(text) {
  let out = '';
  let inStr = false, esc = false, inLine = false, inBlock = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (inLine) { if (c === '\n') { inLine = false; out += c; } continue; }
    if (inBlock) { if (c === '*' && n === '/') { inBlock = false; i++; } continue; }
    if (inStr) { out += c; if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === '/' && n === '/') { inLine = true; i++; continue; }
    if (c === '/' && n === '*') { out += ' '; inBlock = true; i++; continue; }
    if (c === ',') {
      // Drop trailing commas (JSON.parse rejects them; linters/JSON5 add them):
      // skip a comma whose next significant char (past whitespace/comments) is } or ].
      let j = i + 1;
      while (j < text.length) {
        const d = text[j];
        if (d === ' ' || d === '\t' || d === '\n' || d === '\r') { j++; continue; }
        if (d === '/' && text[j + 1] === '/') { while (j < text.length && text[j] !== '\n') j++; continue; }
        if (d === '/' && text[j + 1] === '*') { j += 2; while (j < text.length && !(text[j] === '*' && text[j + 1] === '/')) j++; j += 2; continue; }
        break;
      }
      if (text[j] === '}' || text[j] === ']') continue;
      out += c; continue;
    }
    out += c;
  }
  if (inBlock) throw new Error("Unterminated JSONC comment");
  return out;
}

function readJson(path, comments = false) {
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, 'utf8');
    const data = JSON.parse(comments ? stripJsonComments(raw) : raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* report only the path, never file contents */ }
  throw new Error(`Invalid configuration: ${path}`);
}

// ── registry ──────────────────────────────────────────────────────────────────
function loadRegistry() {
  // The registry is OPTIONAL — on Claude Code web / a vendored repo copy it's absent
  // and the manifest (.claude/site.json) + inference carry resolution. Silent if missing.
  const reg = readJson(REGISTRY_PATH, true) || { sites: [], defaults: {} };
  reg.sites = reg.sites || [];
  reg.defaults = reg.defaults || {};
  return reg;
}
function matchesDomain(site, domain) {
  return lower(site.domain) === domain || (site.aliases || []).some(alias => lower(alias) === domain);
}
function registryRowFor(reg, { domain, repo }) {
  const byDomain = domain ? reg.sites.filter(site => matchesDomain(site, domain)) : [];
  const rows = byDomain.length ? byDomain : reg.sites.filter(site => repo && site.repo && pathResolve(expandHome(site.repo)) === repo);
  if (rows.length > 1) throw new Error('Ambiguous registry target');
  return rows[0] || null;
}
function repoRoots(reg) {
  const env = process.env.CCCTL_REPO_ROOTS;
  const roots = env ? env.split(':') : (reg.defaults.repoRoots || ['~/emdash/repositories']);
  return roots.map(expandHome).filter(existsSync);
}

// Standalone inference covers simple root assignments and top-level route tables.
const configs = ['wrangler.json', 'wrangler.jsonc', 'wrangler.toml'];
function tomlFacts(text) {
  if (text.includes('"""') || text.includes("'''")) throw new Error('Multiline TOML strings require explicit configuration review');
  const clean = text.replace(/"(?:\\.|[^"\\\n])*"|'[^'\n]*'|#[^\n]*/g, token => token.startsWith('#') ? '' : token);
  const root = clean.split(/^\s*\[\[?[\w"']/m)[0];
  const value = (line, key) => line.match(new RegExp(`\\b${key}\\s*=\\s*["']([^"']+)["']`))?.[1];
  const scalar = key => value(root.match(new RegExp(`^\\s*${key}\\s*=.*$`, 'm'))?.[0] || '', key);
  const routes = [];
  const list = root.match(/^\s*routes\s*=\s*\[([^\]]*)\]/m)?.[1] || '';
  for (const [token] of list.matchAll(/\{[^}]*\}|"[^"]*"|'[^']*'/g)) {
    routes.push(token.startsWith('{') ? value(token, 'pattern') : token.slice(1, -1));
  }
  const single = root.match(/^\s*route\s*=.*$/m)?.[0] || '';
  routes.push(scalar('route') || value(single, 'pattern'));
  for (const [, body] of clean.matchAll(/^\s*\[\[?routes?\]\]?\s*$([\s\S]*?)(?=^\s*\[|(?![\s\S]))/gm)) {
    routes.push(value(body, 'pattern'));
  }
  return { name: scalar('name'), main: scalar('main'), workers_dev: /^\s*workers_dev\s*=\s*true\s*$/m.test(root), routes };
}
function parseWrangler(repoDir) {
  const found = configs.filter(name => existsSync(join(repoDir, name)));
  if (found.length > 1) throw new Error(`Ambiguous Wrangler configuration in ${repoDir}`);
  if (!found.length) return null;
  const path = join(repoDir, found[0]);
  const data = path.endsWith('.toml') ? tomlFacts(readFileSync(path, 'utf8')) : readJson(path, true);
  const patterns = [...(data.routes || []), data.route].map(item => typeof item === 'string' ? item : item?.pattern);
  const hosts = patterns.filter(Boolean).map(pattern => pattern.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase());
  return { name: data.name, main: data.main, workersDev: data.workers_dev === true, routes: [...new Set(hosts.filter(isDomain))] };
}

// ── framework / package manager / scripts inference ────────────────────────────
function detectPackageManager(repoDir, pkg) {
  const declared = pkg?.packageManager?.match(/^(npm|pnpm|yarn|bun)@/)?.[1];
  if (declared) return declared;
  if (existsSync(join(repoDir, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(repoDir, 'yarn.lock'))) return 'yarn';
  if (existsSync(join(repoDir, 'bun.lockb')) || existsSync(join(repoDir, 'bun.lock'))) return 'bun';
  return 'npm';
}
function detectFramework(pkg, wr) {
  const d = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  if (d['@angular/core']) return 'angular';
  if (d.next) return 'next';
  if (d.astro) return 'astro';
  if (d['@sveltejs/kit']) return 'sveltekit';
  if (d.vite && (d.react || d['react-dom'])) return 'react-vite';
  if (d.vite) return 'vite';
  if (wr) return 'worker';
  return 'unknown';
}
function inferScripts(pkg, pm, hasWrangler) {
  const s = pkg?.scripts || {};
  if (!['npm', 'pnpm', 'yarn', 'bun'].includes(pm)) throw new Error('Unsupported package manager');
  const run = `${pm} run`;
  const has = (k) => typeof s[k] === 'string';
  return {
    buildCmd: has('build') ? `${run} build` : null,
    checkCmd: has('check') ? `${run} check` : has('lint') ? `${run} lint` : has('typecheck') ? `${run} typecheck` : null,
    testCmd: has('test') ? `${run} test` : null,
    deployCmd: has('deploy') ? `${run} deploy` : hasWrangler ? 'npx wrangler deploy' : null,
    deployNoBuild: has('deploy:nobuild') ? `${run} deploy:nobuild` : hasWrangler ? 'npx wrangler deploy' : null,
  };
}

// ── repo discovery ─────────────────────────────────────────────────────────────
function findRepoRoot(startDir) {
  let dir = pathResolve(startDir);
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new Error('Repository directory not found');
  while (true) {
    if (['package.json', '.claude/site.json', '.git', ...configs].some(name => existsSync(join(dir, name)))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error('No repository marker found');
    dir = parent;
  }
}
function discoverRepoForDomain(reg, domain) {
  const manifests = new Set(), routes = new Set();
  for (const root of repoRoots(reg)) {
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const repoDir = pathResolve(root, entry.name);
      try {
        const manifest = readJson(join(repoDir, '.claude', 'site.json'));
        if (manifest && matchesDomain(manifest, domain)) manifests.add(repoDir);
        else if (parseWrangler(repoDir)?.routes.includes(domain)) routes.add(repoDir);
      } catch { /* Unreadable unrelated projects cannot supply discovery evidence. */ }
    }
  }
  const matches = manifests.size ? manifests : routes;
  if (matches.size > 1) throw new Error(`Ambiguous target for ${domain}`);
  return [...matches][0];
}

// ── load full facts for a repo ─────────────────────────────────────────────────
function loadRepoFacts(repoDir) {
  const pkg = readJson(join(repoDir, 'package.json'));
  const wr = parseWrangler(repoDir);
  const pm = detectPackageManager(repoDir, pkg);
  const framework = detectFramework(pkg, wr);
  const manifest = readJson(join(repoDir, '.claude', 'site.json'));
  return { repoDir, pkg, wr, pm, framework, manifest };
}

function deriveVerifyUrl(t) {
  if (t.dnsStatus === 'active' && t.prodUrl) return t.prodUrl;
  if (/^pending(?:-|$)|^workers-dev-only$/.test(t.dnsStatus)) return t.liveUrl || null;
  return t.liveUrl || t.prodUrl || null;
}

/** Merge (inference < registry < manifest) into a single target. */
function buildTarget(reg, { repoDir, domain }) {
  const facts = loadRepoFacts(repoDir);
  const row = registryRowFor(reg, { domain, repo: repoDir }) || {};
  const mani = facts.manifest || {};
  if (mani.domain && row.domain && lower(mani.domain) !== lower(row.domain)) throw new Error('Conflicting manifest and registry domains');
  if (domain && mani.domain && !matchesDomain(mani, domain) && !matchesDomain(row, domain)) throw new Error('Requested domain conflicts with manifest');
  const pm = mani.packageManager || row.packageManager || facts.pm;
  const scripts = inferScripts(facts.pkg, pm, !!facts.wr);
  const source = [];
  if (facts.wr || facts.pkg) source.push('inference');
  if (Object.keys(row).length) source.push('registry');
  if (facts.manifest) source.push('manifest');

  const worker = mani.worker || row.worker || facts.wr?.name || null;
  const sub = reg.defaults.workersDevSubdomain;
  const liveUrl =
    mani.liveUrl || row.liveUrl || (worker && sub && facts.wr?.workersDev ? `https://${worker}.${sub}.workers.dev` : null);
  const resolvedDomain = lower(mani.domain) || lower(row.domain) || domain || (facts.wr?.routes?.[0]) || null;
  const prodUrl = mani.prodUrl || row.prodUrl || (resolvedDomain ? `https://${resolvedDomain}` : null);

  const target = {
    domain: resolvedDomain,
    aliases: mani.aliases || row.aliases || facts.wr?.routes?.filter((r) => r !== resolvedDomain) || [],
    repo: repoDir,
    worker,
    prodUrl,
    liveUrl,
    dnsStatus: mani.dnsStatus || row.dnsStatus || (resolvedDomain ? 'unknown' : 'workers-dev-only'),
    framework: mani.framework || row.framework || facts.framework,
    packageManager: pm,
    buildCmd: mani.buildCmd || row.buildCmd || scripts.buildCmd,
    checkCmd: mani.checkCmd || row.checkCmd || scripts.checkCmd,
    testCmd: mani.testCmd || row.testCmd || scripts.testCmd,
    deployCmd: mani.deployCmd || row.deployCmd || scripts.deployCmd,
    deployNoBuildCmd: mani.deployNoBuildCmd || row.deployNoBuildCmd || scripts.deployNoBuild,
    healthPath: mani.healthPath || row.healthPath || '/api/health',
    deployProvider: mani.deployProvider || row.deployProvider || reg.defaults.deployProvider || 'cloudflare',
    notes: mani.notes || row.notes || null,
    source,
  };
  target.verifyUrl = deriveVerifyUrl(target);
  return target;
}

function resolveTarget(query) {
  const reg = loadRegistry();
  if (!query) {
    const repoDir = findRepoRoot(process.cwd());
    return buildTarget(reg, { repoDir, domain: null });
  }
  if (isDomain(query)) {
    query = lower(query);
    const row = registryRowFor(reg, { domain: query });
    if (row?.repo && existsSync(expandHome(row.repo))) return buildTarget(reg, { repoDir: findRepoRoot(expandHome(row.repo)), domain: query });
    const found = discoverRepoForDomain(reg, query);
    if (found) return buildTarget(reg, { repoDir: found, domain: query });
    return { domain: query, repo: null, source: ['unresolved'], error: `No repo found for ${query}. Add it via /claude-bootstrap or sites.jsonc.` };
  }
  // treat as a path
  const repoDir = findRepoRoot(expandHome(query));
  return buildTarget(reg, { repoDir, domain: null });
}

// ── risk classifier ────────────────────────────────────────────────────────────
const HIGH_INTENT = /\b(auth(?:entication|orization)?|login|logout|signin|sign-in|session|password|oauth|token|secret|payments?|donat(?:e|ions?)|billing|checkout|charge|refund|invoice|subscription|migrations?|migrate|schema|drop\s+table|alter\s+table|cron|webhook|security|csp|permission|role|encrypt|delete|wipe|purge|rotate|dns|cutover)\b/i;
const HIGH_PATH = /(worker\/(auth|admin|ops|flows|emails|chat|rout)|migrations?\/|(^|\/)(login|account|admin|auth|billing|checkout|payments?)([./-]|$)|wrangler\.(toml|jsonc?)|\.sql$|secrets?|feature-flags?)/i;
const FAST_INTENT = /\b(favicon|icon|logo|colou?r|css|style|styling|spacing|margin|padding|font|typography|copy|wording|text|label|headline|title|hero|gradient|shadow|image|photo|og[- ]?image|alt text|border|rounded)\b/i;
const FAST_PATH = /\.(css|svg|png|jpe?g|webp|ico|avif|woff2?)$/i;
const RISKY_TOUCH = /(worker\/|migrations?\/|\.sql$|wrangler\.(toml|jsonc?)|package\.json|\.env)/i;

function classifyRisk(intent = '', files = []) {
  const reasons = [];
  const hiFiles = files.filter((f) => HIGH_PATH.test(f));
  const riskyFiles = files.filter((f) => RISKY_TOUCH.test(f));
  const fastFiles = files.filter((f) => FAST_PATH.test(f));
  const highIntent = HIGH_INTENT.test(intent) || /\bworker\s+rout(?:e|es|ing)\b/i.test(intent);
  const fastIntent = FAST_INTENT.test(intent);

  let lane = 'normal';
  if (highIntent || hiFiles.length) {
    lane = 'high';
    if (highIntent) reasons.push(`intent matches high-risk domain (auth/payment/schema/security)`);
    if (hiFiles.length) reasons.push(`touches sensitive paths: ${hiFiles.join(', ')}`);
  } else if (fastIntent && files.length && files.every((f) => FAST_PATH.test(f)) && riskyFiles.length === 0) {
    lane = 'fast';
    reasons.push('presentational change: static/style/asset only, no worker/schema/config');
    if (fastFiles.length) reasons.push(`files: ${fastFiles.join(', ')}`);
  } else if (fastIntent && files.length === 0) {
    lane = 'fast';
    reasons.push('presentational intent, no files known yet (recon will confirm)');
  } else {
    reasons.push('default lane: behavior change without high-risk signals');
    if (riskyFiles.length) reasons.push(`note: touches ${riskyFiles.join(', ')} — escalate to high if auth/schema logic`);
  }

  const plans = {
    fast: {
      tests: 'targeted only: tsc on changed area + directly-related unit test (skip full suite)',
      build: 'required if asset/bundle changes; skip for content-only if provider serves it',
      breakpoints: [1280, 390],
      browser: 'single warm session — screenshot + assert changed element',
      e2e: false,
      preserveRollback: false,
      guardProdData: false,
    },
    normal: {
      tests: 'unit for changed modules + targeted E2E on changed routes',
      build: 'required',
      breakpoints: [1920, 1280, 768, 390],
      browser: 'before/after screenshots on changed routes',
      e2e: 'changed routes',
      preserveRollback: true,
      guardProdData: false,
    },
    high: {
      tests: 'FULL check + worker-runtime tests + failing-test-first regression for the change',
      build: 'required',
      breakpoints: [1920, 1280, 1024, 768, 390, 375],
      browser: 'full before/after + console-error + a11y smoke; verify NO prod-data mutation',
      e2e: 'full suite + new regression spec',
      preserveRollback: true,
      guardProdData: true,
    },
  };
  return { lane, reasons, verify: plans[lane] };
}

// ── cache invalidation planner ──────────────────────────────────────────────────
function invalidationPlan(files = []) {
  const steps = [];
  const urls = new Set();
  const unknown = [];
  const hashed = [];
  let shell = false;
  for (const file of files) {
    if (/^(?:dist\/)?assets\/(?:[^/]+\/)*[^/]+\.[a-f\d]{8,}\.[^/]+$/i.test(file)) {
      hashed.push(file);
      continue;
    }
    if (/(^|\/)(sw|service-worker)\.js$/i.test(file)) {
      steps.push({ strategy: 'bump service-worker CACHE_VERSION', why: 'Refresh versioned caches and verify activation and offline behavior', file });
    }
    const isRoute = /(^|\/)src\/(pages|app)\/|\.html$|\.[jt]sx$/i.test(file);
    if (isRoute) shell = true;
    if (/^(public|dist)\//.test(file)) {
      const path = file.slice(file.indexOf('/') + 1);
      urls.add('/' + path.split('/').map(encodeURIComponent).join('/'));
    } else if (!isRoute) unknown.push(file);
  }
  if (hashed.length === files.length && files.length) {
    steps.push({ strategy: 'none', why: 'Confirm the build emitted new content-hashed URLs and the shell references them' });
  }
  if (urls.size) steps.push({
    strategy: 'versioned-asset + specific-url purge', urls: [...urls],
    why: 'Confirm the public mapping and purge matching cache keys including variants. Keep service worker registration URLs stable.',
  });
  if (shell) steps.push({ strategy: 'purge changed route URLs (or SPA shell)', why: 'Map changed entrypoints to served HTML paths' });
  if (unknown.length || !files.length) steps.push({
    strategy: 'inspect build output', files: unknown, why: 'Identify served URLs and cache keys before selecting a scope',
  });
  steps.push({ rule: 'NEVER purge-everything for a scoped change; prefer hashed > versioned > cache-tag > url > prefix > hostname > purge-all (last resort)' });
  return { files, steps };
}

// ── HTTP verify (fast lane, deterministic) ──────────────────────────────────────
async function verify(url, { status = 200, asset, contains } = {}) {
  const checks = [];
  let ok = true;
  try {
    const res = await fetch(url, { headers: REAL_HEADERS, redirect: 'follow' });
    const body = await res.text();
    const statusOk = res.status === status;
    checks.push({ name: 'status', expected: status, got: res.status, pass: statusOk });
    ok = ok && statusOk;

    const csp = res.headers.get('content-security-policy');
    checks.push({ name: 'security-headers', hsts: !!res.headers.get('strict-transport-security'), csp: !!csp, pass: true });

    if (contains) {
      const found = body.includes(contains);
      checks.push({ name: 'body-contains', needle: contains, pass: found });
      ok = ok && found;
    }
    if (asset) {
      const assetUrl = new URL(asset, url).href;
      const ar = await fetch(assetUrl, { headers: REAL_HEADERS, redirect: 'follow' });
      const aok = ar.status === 200;
      checks.push({ name: 'asset', url: assetUrl, got: ar.status, contentType: ar.headers.get('content-type'), pass: aok });
      ok = ok && aok;
    }
  } catch (e) {
    ok = false;
    checks.push({ name: 'fetch', error: e.message, pass: false });
  }
  return { ok, url, checks };
}

// Strict release evidence is opt-in. Keep the generic diagnostic probe independent.
function releaseTarget(url, { revision, status, asset = '/api/health', contains }) {
  if (status !== undefined && status !== '200') return null;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(revision)) return null;
  if (contains !== undefined && !contains.trim()) return null;
  if (!url.startsWith('https://') || /[?#\\\s]/.test(url)) return null;
  if (!asset.startsWith('/') || asset.startsWith('//') || /[?#\\\s]/.test(asset)) return null;
  if (!URL.canParse(url) || !URL.canParse(asset, url)) return null;
  const page = new URL(url);
  const health = new URL(asset, page);
  if (page.username || page.password || page.origin !== health.origin || page.href === health.href) return null;
  return { page, health, revision, contains };
}

async function verifyRelease({ page, health, revision, contains }) {
  const checks = [];
  const options = { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000) };
  const mime = response => response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  let stage = 'page';
  try {
    const res = await fetch(page, { ...options, headers: { Accept: 'text/html' } });
    const html = await res.text();
    checks.push({
      name: 'page', status: res.status,
      pass: res.status === 200 && mime(res) === 'text/html' && !!html.trim() && (!contains || html.includes(contains)),
    });
    stage = 'health';
    const response = await fetch(health, { ...options, headers: { Accept: 'application/json' } });
    const typeOK = mime(response) === 'application/json';
    const data = typeOK ? await response.json() : null;
    if (!typeOK) await response.body?.cancel();
    checks.push({
      name: 'health', status: response.status,
      pass: response.status === 200 && data?.ok === true && data.revision === revision,
    });
  } catch {
    checks.push({ name: stage, pass: false, error: 'Request or response validation failed' });
  }
  return { ok: checks.every(check => check.pass), url: page.href, revision, checks };
}

// ── doctor ──────────────────────────────────────────────────────────────────────
function doctor() {
  const reg = loadRegistry();
  return {
    ccctlVersion: VERSION,
    registryPath: REGISTRY_PATH,
    registrySites: reg.sites.map((s) => s.domain),
    repoRoots: repoRoots(reg),
    node: process.version,
    hasFetch: typeof fetch === 'function',
    env: {
      CLOUDFLARE_API_TOKEN: !!process.env.CLOUDFLARE_API_TOKEN?.trim(),
      CLOUDFLARE_ACCOUNT_ID: !!process.env.CLOUDFLARE_ACCOUNT_ID?.trim(),
    },
    authenticationVerified: false,
    note: 'Local presence only. Verify provider identity, permissions and target separately.',
  };
}

// ── arg parsing + dispatch ───────────────────────────────────────────────────────
function options(cmd, args) {
  const allowed = ['classify', 'plan', 'invalidation-plan'].includes(cmd) ? { files: { type: 'string', multiple: true } }
    : cmd === 'verify' ? { status: { type: 'string' }, asset: { type: 'string' }, revision: { type: 'string' }, contains: { type: 'string' } } : {};
  try {
    const { values: flags, positionals: positional } = parseArgs({ args, options: allowed, allowPositionals: true });
    const files = (flags.files || []).flatMap(value => value.split(',')).map(path => path.trim().replaceAll('\\', '/').replace(/^\.\//, ''));
    if (files.some(file => !file || file.split('/').some(part => !part || part === '..' || part === '.'))) throw new Error('Expected relative file paths');
    if (cmd === 'verify' && flags.status !== undefined && !/^[1-5]\d\d$/.test(flags.status)) throw new Error('Invalid status');
    if (['resolve', 'verify'].includes(cmd) && positional.length > 1) throw new Error('Expected one target');
    if (['doctor', 'invalidation-plan'].includes(cmd) && positional.length) throw new Error('Unexpected positional argument');
    return { positional, flags, files: [...new Set(files)] };
  } catch (error) {
    out(envelope(cmd, { error: error.message }));
    process.exitCode = 2;
    return null;
  }
}
const envelope = (cmd, extra) => ({ ok: extra.error ? false : true, meta: { cmd, cwd: process.cwd(), generated_at: new Date().toISOString(), version: VERSION }, ...extra });
const out = (obj) => process.stdout.write(JSON.stringify(obj, null, 2) + '\n');

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const parsed = options(cmd, rest);
  if (!parsed) return;
  const { positional, flags, files } = parsed;

  switch (cmd) {
    case 'resolve': {
      const target = resolveTarget(positional[0]);
      out(envelope('resolve', { target, error: target.error }));
      if (target.error) process.exitCode = 1;
      break;
    }
    case 'classify': {
      out(envelope('classify', { intent: positional.join(' '), files, ...classifyRisk(positional.join(' '), files) }));
      break;
    }
    case 'plan': {
      const first = positional[0];
      const domain = first && (isDomain(first) || first.includes('/') && !first.includes(' ') || first === '.' || first === '..' || (positional.length > 1 && statSync(first, { throwIfNoEntry: false })?.isDirectory())) ? first : null;
      const intent = positional.slice(domain ? 1 : 0).join(' ');
      const target = resolveTarget(domain);
      const risk = classifyRisk(intent, files);
      const cache = invalidationPlan(files);
      out(envelope('plan', { intent, target, risk, cache, error: target.error }));
      if (target.error) process.exitCode = 1;
      break;
    }
    case 'invalidation-plan':
      out(envelope('invalidation-plan', invalidationPlan(files)));
      break;
    case 'verify': {
      const url = positional[0];
      if (!url) { out(envelope('verify', { error: 'usage: ccctl verify <url> [--status N] [--asset /p] [--contains "s"]' })); process.exitCode = 2; break; }
      if (flags.revision !== undefined) {
        const target = releaseTarget(url, flags);
        if (!target) {
          out(envelope('verify', { error: 'Expected HTTPS page, revision, status 200 and distinct same-origin health path' }));
          process.exitCode = 2;
          break;
        }
        const result = await verifyRelease(target);
        out(envelope('verify', result));
        if (!result.ok) process.exitCode = 1;
        break;
      }
      const r = await verify(url, { status: flags.status ? Number(flags.status) : 200, asset: flags.asset || undefined, contains: flags.contains || undefined });
      out(envelope('verify', r));
      if (!r.ok) process.exitCode = 1;
      break;
    }
    case 'doctor':
      out(envelope('doctor', doctor()));
      break;
    default:
      out(envelope('help', {
        error: cmd && cmd !== 'help' ? 'Unknown command' : undefined,
        usage: [
          'ccctl resolve [domain|repoPath]',
          'ccctl classify "<intent>" --files a,b',
          'ccctl plan [domain] "<intent>" --files a,b',
          'ccctl invalidation-plan --files a,b',
          'ccctl verify <url> [--status 200] [--asset /favicon.svg] [--contains "text"]',
          'ccctl verify <https-url> --revision <id> [--asset /api/health] [--contains "text"]',
          'ccctl doctor',
        ],
      }));
      if (cmd && cmd !== 'help') process.exitCode = 2;
  }
}
main().catch(error => {
  out(envelope(process.argv[2], { error: error.message }));
  process.exitCode = 1;
});
