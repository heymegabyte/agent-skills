import { readFileSync } from 'node:fs';

// Older runtimes leave import.meta.main undefined and would silently skip both CLIs.
if (typeof import.meta.main !== 'boolean') throw Error('Use Node 24.2 or later');

export function readPlan(args) {
  if (args.length !== 2) throw Error('Supply <origin> <planned-pages.json>');
  const [base, file] = args;
  const site = new URL(base);
  if (!/^https?:\/\/[^/?#@\\\s]+\/?$/i.test(base) || site.pathname !== '/') {
    throw Error('Expected a bare HTTP(S) origin');
  }
  const list = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(list) || !list.length) throw Error('Expected a nonempty JSON array of public paths');
  const paths = new Set();
  for (const [index, path] of list.entries()) {
    if (typeof path !== 'string' || !/^\/(?!\/)/.test(path) ||
        /[?#\\\s\x00-\x1f\x7f]|%(?![\da-f]{2})/i.test(path) ||
        path.split('/').some(part => /^(?:\.|%2e){1,2}$/i.test(part))) {
      throw Error('Invalid public path at index ' + index);
    }
    const page = new URL(path, site);
    if (page.origin !== site.origin) throw Error('Unexpected page origin at index ' + index);
    paths.add(page.pathname);
  }
  return { origin: site.origin, paths: [...paths] };
}

// Validate the complete release list before starting either check.
export async function runChecks({ origin, paths }, check) {
  const results = new Array(paths.length);
  const entries = paths.entries();
  async function worker() {
    for (const [index, path] of entries) {
      try {
        results[index] = { path, ...await check(origin + path) };
      } catch (error) {
        results[index] = { path, error: String(error?.message || error) };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, paths.length) }, worker));
  return results;
}

async function checkStatus(url) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  await response.body?.cancel();
  return { status: response.status };
}

async function main() {
  const results = await runChecks(readPlan(process.argv.slice(2)), checkStatus);
  const bad = results.filter(row => row.status !== 200);
  for (const row of bad) console.error('BAD ' + (row.status ?? row.error) + ' -> ' + row.path);
  console.log('Checked ' + results.length + ' routes. ' + bad.length + ' failed.');
  process.exitCode = bad.length ? 1 : 0;
}

if (import.meta.main) main().catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
