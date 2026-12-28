#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const REGISTRY_PATH = resolve(process.env.CONTENT_LINK_REGISTRY || join(ROOT, 'config/product-url-registry.json'));
const CONTENT_EXTENSIONS = new Set(['.md', '.mdx']);
const GENERIC_ANCHORS = new Set(['click here', 'here', 'learn more', 'read more', 'this']);

function loadRegistry() {
  return JSON.parse(readFileSync(REGISTRY_PATH, 'utf8'));
}

function validateRegistry(registry) {
  const issues = [];
  const ids = new Set();
  const aliases = new Map();
  for (const product of registry.products || []) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id || '')) issues.push({ code: 'invalid-id', product: product.id });
    if (ids.has(product.id)) issues.push({ code: 'duplicate-id', product: product.id });
    ids.add(product.id);
    if (!isHttps(product.canonicalUrl)) issues.push({ code: 'invalid-canonical-url', product: product.id, url: product.canonicalUrl });
    if (product.lifecycle === 'active' && !/^\d{4}-\d{2}-\d{2}$/.test(product.verifiedAt || '')) issues.push({ code: 'active-unverified', product: product.id });
    if (['retired', 'migrated'].includes(product.lifecycle) && !product.migration) issues.push({ code: 'missing-migration', product: product.id });
    for (const [purpose, url] of Object.entries(product.deepLinks || {})) {
      if (!isHttps(url)) issues.push({ code: 'invalid-deep-link', product: product.id, purpose, url });
    }
    for (const alias of [product.name, ...(product.aliases || [])]) {
      const key = alias.toLocaleLowerCase();
      if (aliases.has(key) && aliases.get(key) !== product.id) issues.push({ code: 'alias-collision', alias, products: [aliases.get(key), product.id] });
      aliases.set(key, product.id);
    }
  }
  return issues;
}

function isHttps(value) {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

function collectFiles(inputs) {
  const files = [];
  for (const input of inputs) {
    const absolute = resolve(input);
    if (!existsSync(absolute)) continue;
    const status = statSync(absolute);
    if (status.isDirectory()) {
      for (const name of readdirSync(absolute)) files.push(...collectFiles([join(absolute, name)]));
    } else if (CONTENT_EXTENSIONS.has(extname(absolute))) files.push(absolute);
  }
  return [...new Set(files)].sort();
}

function lineAt(text, offset) {
  return text.slice(0, offset).split('\n').length;
}

function rangesForProtectedText(text) {
  const ranges = [];
  const addMatches = (regex, kind) => {
    for (const match of text.matchAll(regex)) ranges.push({ start: match.index, end: match.index + match[0].length, kind, text: match[0] });
  };
  addMatches(/^---\s*\n[\s\S]*?\n---\s*(?:\n|$)/g, 'frontmatter');
  addMatches(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, 'code-fence');
  addMatches(/<!--[^]*?-->/g, 'comment');
  addMatches(/`[^`\n]+`/g, 'inline-code');
  addMatches(/!\[[^\]]*\]\([^\n)]*\)/g, 'image');
  addMatches(/<a\b[^>]*>[\s\S]*?<\/a>/gi, 'html-anchor');
  addMatches(/\[[^\]\n]+\]\([^\n)]*\)/g, 'markdown-link');
  addMatches(/https?:\/\/[^\s<>)\]]+/g, 'url-literal');
  addMatches(/<[^>\n]+>/g, 'tag');
  return ranges.sort((a, b) => a.start - b.start || b.end - a.end).filter((range, index, all) => !all.slice(0, index).some((prior) => prior.start <= range.start && prior.end >= range.end));
}

function markdownLinks(text) {
  const links = [];
  for (const match of text.matchAll(/(?<!!)\[([^\]\n]+)\]\(([^\s)]+)(?:\s+["'][^"']*["'])?\)/g)) {
    links.push({ start: match.index, end: match.index + match[0].length, label: match[1], destination: match[2] });
  }
  for (const match of text.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi)) {
    links.push({ start: match.index, end: match.index + match[0].length, label: match[2], destination: match[1] });
  }
  return links;
}

function aliasEntries(registry) {
  const byAlias = new Map();
  for (const product of registry.products) {
    for (const alias of [product.name, ...product.aliases]) byAlias.set(alias.toLocaleLowerCase(), { alias, product });
  }
  return [...byAlias.values()].sort((a, b) => b.alias.length - a.alias.length);
}

function aliasRegex(alias) {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'giu');
}

function entityMatches(text, aliases) {
  const candidates = [];
  for (const entry of aliases) {
    for (const match of text.matchAll(aliasRegex(entry.alias))) candidates.push({ ...entry, start: match.index, end: match.index + match[0].length, text: match[0] });
  }
  return candidates
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((candidate, index, all) => !all.slice(0, index).some((prior) => prior.start <= candidate.start && prior.end >= candidate.end));
}

function destinationMatches(product, destination) {
  if (destination.startsWith('/')) return false;
  try {
    const target = new URL(destination);
    const allowed = [product.canonicalUrl, ...Object.values(product.deepLinks || {})].map((value) => new URL(value).hostname);
    return allowed.includes(target.hostname);
  } catch { return false; }
}

function parseFrontmatter(text) {
  const match = text.match(/^---\s*\n([\s\S]*?)\n---/);
  return match?.[1] || '';
}

function auditText(file, text, registry) {
  const diagnostics = [];
  const protectedRanges = rangesForProtectedText(text);
  const links = markdownLinks(text);
  const aliases = aliasEntries(registry);
  const isProtected = (offset) => protectedRanges.some((range) => range.start <= offset && offset < range.end);

  for (const link of links) {
    if (GENERIC_ANCHORS.has(link.label.trim().toLocaleLowerCase())) diagnostics.push({ code: 'generic-anchor', file, line: lineAt(text, link.start), text: link.label, destination: link.destination });
    for (const { product } of entityMatches(link.label, aliases)) {
      if (product.lifecycle !== 'active') diagnostics.push({ code: 'unresolved-product', file, line: lineAt(text, link.start), product: product.id, text: link.label });
      else if (!destinationMatches(product, link.destination)) diagnostics.push({ code: 'wrong-product-destination', file, line: lineAt(text, link.start), product: product.id, destination: link.destination });
    }
  }

  for (const match of entityMatches(text, aliases)) {
    if (isProtected(match.start)) continue;
    diagnostics.push({ code: match.product.lifecycle === 'active' ? 'unlinked-mention' : 'unresolved-product', file, line: lineAt(text, match.start), product: match.product.id, text: match.text });
  }

  const headings = new Set([...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) => slugify(match[1])));
  for (const link of links) {
    if (link.destination.startsWith('#') && !headings.has(link.destination.slice(1))) diagnostics.push({ code: 'broken-fragment', file, line: lineAt(text, link.start), destination: link.destination });
  }

  const frontmatter = parseFrontmatter(text);
  if (/^discoverable:\s*true\s*$/m.test(frontmatter) && !/^\s*incomingLinks:\s*$/m.test(frontmatter) && !/^\s*incomingLinks:\s*\[[^\]]+\]/m.test(frontmatter)) {
    diagnostics.push({ code: 'missing-incoming-link', file, line: 1 });
  }
  return diagnostics;
}

function slugify(value) {
  return value.toLocaleLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-');
}

function fixText(text, registry) {
  const ranges = rangesForProtectedText(text);
  const aliases = aliasEntries(registry).filter(({ product }) => product.lifecycle === 'active');
  const edits = [];
  for (const match of entityMatches(text, aliases)) {
    if (ranges.some((range) => range.start <= match.start && match.start < range.end)) continue;
    edits.push({ start: match.start, end: match.end, replacement: `[${match.text}](${match.product.canonicalUrl})` });
  }
  const nonOverlapping = edits.sort((a, b) => a.start - b.start || b.end - a.end).filter((edit, index, all) => !all.slice(0, index).some((prior) => prior.end > edit.start));
  let output = text;
  for (const edit of nonOverlapping.reverse()) output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
  return output;
}

function loadExceptions() {
  const path = resolve('.link-exceptions.json');
  if (!existsSync(path)) return [];
  const entries = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(entries)) throw new Error('.link-exceptions.json must contain an array');
  for (const entry of entries) {
    if (!entry.file || !entry.reason || !entry.owner) throw new Error('Every link exception requires file, reason, and owner');
  }
  return entries;
}

function applyExceptions(diagnostics, exceptions) {
  const applied = [];
  const blocking = diagnostics.filter((diagnostic) => {
    const exception = exceptions.find((entry) => entry.file === diagnostic.file && (!entry.code || entry.code === diagnostic.code) && (!entry.product || entry.product === diagnostic.product) && (!entry.text || entry.text === diagnostic.text));
    if (!exception) return true;
    if (exception.expires && exception.expires < new Date().toISOString().slice(0, 10)) return true;
    applied.push({ status: 'exception', file: diagnostic.file, line: diagnostic.line, product: diagnostic.product, reason: exception.reason, owner: exception.owner, expires: exception.expires || null });
    return false;
  });
  return { blocking, applied };
}

async function checkExternal(registry) {
  const cachePath = process.env.CONTENT_LINK_CACHE || join(tmpdir(), 'agent-skills-content-link-cache.json');
  let cache = {};
  try { cache = JSON.parse(readFileSync(cachePath, 'utf8')); } catch {}
  const results = [];
  for (const product of registry.products) {
    if (product.lifecycle !== 'active') continue;
    for (const [purpose, url] of [['canonical', product.canonicalUrl], ...Object.entries(product.deepLinks || {})]) {
      const cached = cache[url];
      if (cached && Date.now() - cached.checkedAt < 24 * 60 * 60 * 1000) { results.push({ ...cached.result, cache: 'hit' }); continue; }
      let response;
      let method = 'HEAD';
      let lastError;
      for (let attempt = 1; attempt <= 2 && !response; attempt += 1) {
        try { response = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(8000) }); } catch (error) { lastError = error; }
      }
      if (!response) { results.push({ product: product.id, purpose, url, status: 'temporary-failure', detail: String(lastError), attempts: 2 }); continue; }
      if ([403, 405].includes(response.status)) {
        method = 'GET';
        try { response = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { Range: 'bytes=0-1024' } }); } catch (error) { results.push({ product: product.id, purpose, url, status: 'temporary-failure', detail: String(error) }); continue; }
      }
      const result = { product: product.id, purpose, url, method, httpStatus: response.status, finalUrl: response.url, status: response.ok ? 'reachable-needs-relevance-review' : response.status === 404 ? 'confirmed-missing' : 'temporary-or-access-limited' };
      results.push({ ...result, cache: 'miss' });
      cache[url] = { checkedAt: Date.now(), result };
    }
  }
  writeFileSync(cachePath, `${JSON.stringify(cache, null, 2)}\n`);
  return results;
}

function print(value, json) {
  if (json) console.log(JSON.stringify(value, null, 2));
  else for (const item of value) console.log(`${item.code || item.status}: ${item.file || item.product || ''}${item.line ? `:${item.line}` : ''} ${item.text || item.url || item.destination || ''}`.trim());
}

export { auditText, fixText, validateRegistry };

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const [command = 'audit', ...rawInputs] = process.argv.slice(2);
  const json = rawInputs.includes('--json');
  const inputs = rawInputs.filter((value) => !value.startsWith('--'));
  const registry = loadRegistry();
  const registryIssues = validateRegistry(registry);
  if (command === 'validate-registry') { print(registryIssues.length ? registryIssues : [{ status: 'pass', product: `${registry.products.length} products` }], json); process.exitCode = registryIssues.length ? 1 : 0; }
  else if (command === 'check-external') { const results = await checkExternal(registry); print(results, json); process.exitCode = results.some((item) => item.status === 'confirmed-missing') ? 1 : 0; }
  else if (['audit', 'fix'].includes(command)) {
    if (registryIssues.length) { print(registryIssues, json); process.exitCode = 1; }
    else {
      const files = collectFiles(inputs.length ? inputs : ['content']);
      const diagnostics = [];
      for (const file of files) {
        const text = readFileSync(file, 'utf8');
        if (command === 'fix') {
          const fixed = fixText(text, registry);
          if (fixed !== text) writeFileSync(file, fixed);
        }
        diagnostics.push(...auditText(relative(process.cwd(), file), command === 'fix' ? readFileSync(file, 'utf8') : text, registry));
      }
      const { blocking, applied } = applyExceptions(diagnostics, loadExceptions());
      print(blocking.length || applied.length ? [...blocking, ...applied] : [{ status: 'pass', product: `${files.length} files` }], json);
      process.exitCode = blocking.length ? 1 : 0;
    }
  } else { console.error('Usage: content-link-audit.mjs <validate-registry|audit|fix|check-external> [paths...] [--json]'); process.exitCode = 2; }
}
