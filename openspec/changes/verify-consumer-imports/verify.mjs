import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!isAbsolute(process.env.TS_API ?? '')) throw Error('Set TS_API to the absolute path of trusted TypeScript 5.9.3 lib/typescript.js');
const ts = createRequire(import.meta.url)(process.env.TS_API);
if (ts.version !== '5.9.3') throw Error('Expected TypeScript 5.9.3');

export function matchesOrigin(url, fullName) {
  const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^/]+\/[^/]+)$/i.exec(url);
  return !!match && match[1].replace(/\.git$/i, '').toLowerCase() === fullName.toLowerCase();
}

export function isSource(path) {
  return /\.[cm]?[jt]sx?$/i.test(path) && !/\.(?:test|spec|d)\.[cm]?[jt]sx?$/i.test(path)
    && !/(^|\/)(?:node_modules|dist|vendor|coverage|tests?|__tests__|fixtures|__fixtures__|build|\.next)(\/|$)/i.test(path);
}

function parse(path, source) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false);
  if (tree.parseDiagnostics.length) throw Error('Cannot parse ' + path);
  return tree;
}

export function imports(path, source) {
  const tree = parse(path, source);
  const rows = [];
  for (const stmt of tree.statements) {
    const isImport = ts.isImportDeclaration(stmt);
    if (!isImport && !ts.isExportDeclaration(stmt)) continue;
    const specifier = stmt.moduleSpecifier?.text;
    if (!/^@theme[.-]tools\/[^/]+(?:\/|$)/.test(specifier)) continue;
    const clause = isImport ? stmt.importClause : stmt;
    const bindings = isImport ? clause?.namedBindings : stmt.exportClause;
    for (const item of bindings?.elements ?? []) {
      const name = (item.propertyName ?? item.name).text;
      const line = tree.getLineAndCharacterOfPosition(item.getStart(tree)).line + 1;
      rows.push({ path, line, specifier, name, kind: isImport ? 'import' : 'export', typeOnly: !!(clause.isTypeOnly || item.isTypeOnly) });
    }
  }
  return rows;
}

export function packageSymbols(rows) {
  const symbols = new Map();
  for (const {specifier, name} of rows) {
    const pkg = specifier.split('/').slice(0, 2).join('/');
    if (!symbols.has(pkg)) symbols.set(pkg, new Set());
    symbols.get(pkg).add(name);
  }
  return Object.fromEntries([...symbols.keys()].sort().map(k => [k, [...symbols.get(k)].sort()]));
}

function git(cwd, args, input) {
  // A hook can export its own repository settings even when Git receives -C.
  const env = { PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  return execFileSync('git', ['--no-lazy-fetch', '--no-replace-objects', '-C', cwd, ...args], {
    env, input, maxBuffer: 128 * 1024 * 1024, stdio: 'pipe',
  });
}

function collect(cwd, revision) {
  const blobs = new Map();
  const files = git(cwd, ['ls-tree', '-rz', revision]).toString().split('\0');
  for (const entry of files) {
    const [mode, type, id] = entry.split('\t', 1)[0].split(' ');
    const path = entry.slice(entry.indexOf('\t') + 1);
    if (!mode.startsWith('100') || type !== 'blob' || !isSource(path)) continue;
    if (!blobs.has(id)) blobs.set(id, []);
    blobs.get(id).push(path);
  }
  const rows = [], errors = [];
  const ids = [...blobs.keys()];
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const data = git(cwd, ['cat-file', '--batch'], batch.join('\n') + '\n');
    let start = 0;
    for (const id of batch) {
      const end = data.indexOf(10, start);
      const [oid, type, size] = data.toString('ascii', start, end).split(' ');
      if (oid !== id || type !== 'blob' || !/^\d+$/.test(size)) throw Error('Invalid Git blob record');
      const content = data.subarray(end + 1, end + 1 + Number(size));
      start = end + 2 + Number(size);
      if (data[start - 1] !== 10) throw Error('Truncated Git blob');
      if (!content.includes('@theme') && !content.includes('\\')) continue;
      for (const path of blobs.get(id)) {
        try {
          rows.push(...imports(path, new TextDecoder('utf8', { fatal: true }).decode(content)));
        } catch (error) {
          if (error.message !== 'Cannot parse ' + path && error.code !== 'ERR_ENCODING_INVALID_ENCODED_DATA') throw error;
          errors.push(path);
        }
      }
    }
    if (start !== data.length) throw Error('Unexpected Git batch suffix');
  }
  return { files: [...blobs.values()].reduce((n, list) => n + list.length, 0), errors, rows, packages: packageSymbols(rows) };
}

export function summarize(results) {
  const consumers = results.filter(r => r.repo !== 'heymegabyte/theme.tools' && r.rows?.length);
  const rows = consumers.flatMap(r => r.rows);
  const packages = packageSymbols(rows);
  const count = status => results.filter(r => r.status === status).length;
  return {
    repositories: results.length, scanned: count('scanned'), partial: count('partial'),
    missing: count('missing'), mismatched: count('origin-mismatch'),
    files: results.reduce((n, r) => n + (r.files ?? 0), 0),
    consumers: consumers.length, references: rows.length,
    packageCount: Object.keys(packages).length,
    pairs: Object.values(packages).reduce((n, list) => n + list.length, 0), packages,
  };
}

export function verifyCopilot(barrel, declarations, rows) {
  const path = './gitlink-copilot-actions.ts';
  const forwarded = parse('index.ts', barrel).statements.some(s =>
    ts.isExportDeclaration(s) && !s.isTypeOnly && !s.exportClause && s.moduleSpecifier?.text === path);
  if (!forwarded) throw Error('Missing agent-ui barrel export');
  const declared = new Map();
  for (const s of parse(path, declarations).statements) {
    if (!s.name || !s.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)
        || s.modifiers.some(m => m.kind === ts.SyntaxKind.DefaultKeyword)) continue;
    if (ts.isClassDeclaration(s) || ts.isFunctionDeclaration(s)) declared.set(s.name.text, 'value');
    if (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) declared.set(s.name.text, 'type');
  }
  const used = rows.filter(r => r.specifier === '@theme.tools/agent-ui' && r.kind === 'export');
  if (!used.length || used.some(r => !declared.has(r.name) || (!r.typeOnly && declared.get(r.name) !== 'value'))) {
    throw Error('Missing or incompatible agent-ui declaration');
  }
  return [...new Set(used.map(r => r.name))].sort();
}

if (process.argv[1] && existsSync(process.argv[1]) && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  const base = process.argv[2];
  if (!base || !isAbsolute(base)) throw Error('Expected absolute checkout parent');
  const inventory = JSON.parse(readFileSync(new URL('../adopt-engineering-standards-kit/scope-inventory.json', import.meta.url), 'utf8'));
  const results = [];
  const seen = new Set();
  for (const { full_name: repo, name } of inventory.repos) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || repo.split('/')[1] !== name || ['.', '..'].includes(name) || seen.has(repo)) throw Error('Invalid repository identity');
    seen.add(repo);
    // Measure this checkout even if a stale clone with the same basename is present.
    const cwd = repo === 'heymegabyte/agent-skills' ? resolve(import.meta.dirname, '../../..') : join(base, name);
    if (!existsSync(join(cwd, '.git'))) { results.push({ repo, status: 'missing' }); continue; }
    if (!matchesOrigin(git(cwd, ['remote', 'get-url', 'origin']).toString().trim(), repo)) {
      results.push({ repo, status: 'origin-mismatch' });
      continue;
    }
    const revision = git(cwd, ['rev-parse', '--verify', 'HEAD^{commit}']).toString().trim();
    const scan = collect(cwd, revision);
    results.push({ repo, revision, status: scan.errors.length ? 'partial' : 'scanned', ...scan });
  }
  const provider = results.find(r => r.repo === 'heymegabyte/theme.tools');
  const consumer = results.find(r => r.repo === 'heymegabyte/gitl.ink');
  let copilot = null;
  if (provider?.status === 'scanned' && consumer?.status === 'scanned') {
    const source = name => git(join(base, 'theme.tools'), ['show',
      provider.revision + ':packages/agent-ui/src/' + name]).toString();
    copilot = verifyCopilot(source('index.ts'), source('gitlink-copilot-actions.ts'), consumer.rows);
  }
  const summary = summarize(results);
  console.log(JSON.stringify({ compiler: ts.version, results, summary, copilot }, null, 2));
  if (!copilot || summary.partial || !summary.scanned) process.exitCode = 1;
}
