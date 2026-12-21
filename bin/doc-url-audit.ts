import { execFileSync } from 'node:child_process';
import { Resolver } from 'node:dns/promises';
import { readFileSync, readdirSync, lstatSync, readlinkSync } from 'node:fs';
import { request as http } from 'node:http';
import { request as https } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const indexFiles = new Set([
  'CONVENTIONS.md',
  'SKILL_PROFILES.md',
  '_router.md',
  'README.md',
  'llms.txt',
]);
const skipFolders = new Set([
  '.git',
  'node_modules',
  '.venv',
  '.cache',
  'coverage',
  'dist',
  'build',
  'vendor',
]);
const specialHosts = [
  'localhost',
  'local',
  'internal',
  'onion',
  'invalid',
  'test',
  'example',
  'example.org',
  'example.net',
  'example.com',
  'home.arpa',
  'alt',
  'domain.com',
  'yourdomain.com',
  'your-team.cloudflareaccess.com',
  'related-site.com',
  'megabyte.space',
];
const sensitive =
  /^(?:.*[-_])?(?:auth|authorization|token|password|passwd|pwd|secret|key|apikey|signature|sig|credential|session|jwt|code)$/i;
const restricted = new BlockList();
for (const subnet of [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.31.196.0/24',
  '192.52.193.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '192.175.48.0/24',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
  '2001::/23',
  '2001:db8::/32',
  '2002::/16',
  '3fff::/20',
  '2620:4f:8000::/48',
]) {
  const [address, prefix] = subnet.split('/');
  restricted.addSubnet(address!, Number(prefix), address!.includes(':') ? 'ipv6' : 'ipv4');
}
const globalV6 = new BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');
export function isPublicAddress(address: string) {
  if (isIP(address) === 4) return !restricted.check(address, 'ipv4');
  return (
    isIP(address) === 6 && globalV6.check(address, 'ipv6') && !restricted.check(address, 'ipv6')
  );
}

function hostname(url: URL) {
  return url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
}
function policy(url: URL) {
  const host = hostname(url);
  if (!['https:', 'http:'].includes(url.protocol) || url.port || url.username || url.password)
    return 'restricted-url';
  if ([...url.searchParams.keys()].some((key) => sensitive.test(key))) return 'sensitive-query';
  if (host === 'doi.org' && /^\/10\.x+\/x+\/?$/i.test(url.pathname)) return 'placeholder';
  if (isIP(host)) return isPublicAddress(host) ? null : 'restricted-address';
  if (
    !host.includes('.') ||
    !host.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
  )
    return 'invalid-host';
  if (specialHosts.some((name) => host === name || host.endsWith('.' + name)))
    return 'excluded-host';
  return null;
}

export function extract(line: string): string[] {
  const found: string[] = [];
  for (const match of line.matchAll(
    /https?:\/\/[^\s<>"'\x60\[\]]+|https?:\/\/\[[a-f0-9:.]+\][^\s<>"'\x60\]]*/gi,
  )) {
    let raw = match[0].replace(/[.,;!:]+$/, '');
    if (/^https?:\/\/\s*$/i.test(raw)) continue;
    const opens = raw.split('(').length - 1;
    let extra = raw.split(')').length - 1 - opens;
    while (extra-- > 0 && raw.endsWith(')')) raw = raw.slice(0, -1);
    if (
      /[{}$\\]|YYYY|2YYY/i.test(raw) ||
      (line[match.index + match[0].length] === '<' &&
        line[match.index + match[0].length + 1] !== '/')
    )
      continue;
    const url = URL.parse(raw.replaceAll('&amp;', '&'));
    if (!url) {
      found.push(raw);
      continue;
    }
    url.hash = '';
    found.push(url.href);
  }
  return found;
}

export function inventory(directory: string) {
  const links = new Map<string, string[]>();
  const files: string[] = [];
  function visit(relative: string) {
    for (const entry of readdirSync(join(directory, relative), { withFileTypes: true })) {
      const path = join(relative, entry.name);
      if (skipFolders.has(entry.name)) continue;
      if (entry.isDirectory()) {
        visit(path);
        continue;
      }
      const wanted =
        entry.name === 'SKILL.md' ||
        indexFiles.has(path) ||
        /^(?:rules|agents|commands|\d\d-[^/]+)\/[^/]+\.md$|^scripts\/[^/]+\.sh$/.test(path);
      if (!wanted) continue;
      if (relative === 'agents' && entry.isSymbolicLink()) {
        const target = readlinkSync(join(directory, path));
        if (
          /^[a-zA-Z0-9._-]+[.]md$/.test(target) &&
          lstatSync(join(directory, relative, target)).isFile()
        )
          continue;
      }
      if (!entry.isFile() || lstatSync(join(directory, path)).isSymbolicLink())
        throw new Error('Unsafe documentation input');
      files.push(path);
    }
  }
  visit('');
  for (const path of files.sort()) {
    const lines = new TextDecoder('utf-8', { fatal: true })
      .decode(readFileSync(join(directory, path)))
      .split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const link of new Set(extract(line))) {
        if (!links.has(link)) links.set(link, []);
        links.get(link)!.push(path + ':' + (i + 1));
      }
    });
  }
  return links;
}

interface Reply {
  code: number;
  location?: string | undefined;
}
export interface Transport {
  resolve(host: string, signal: AbortSignal): Promise<string[]>;
  request(url: URL, address: string, method: 'GET' | 'HEAD', signal: AbortSignal): Promise<Reply>;
}

const network: Transport = {
  async resolve(host, signal) {
    const resolver = new Resolver();
    const abort = () => resolver.cancel();
    signal.addEventListener('abort', abort, { once: true });
    try {
      const records = await Promise.allSettled([
        resolver.resolve4(host + '.'),
        resolver.resolve6(host + '.'),
      ]);
      return records.flatMap((record) => (record.status === 'fulfilled' ? record.value : []));
    } finally {
      signal.removeEventListener('abort', abort);
    }
  },
  request(url, address, method, signal) {
    return new Promise((done, reject) => {
      const send = url.protocol === 'https:' ? https : http;
      const req = send(
        url,
        {
          method,
          signal,
          agent: false,
          family: isIP(address),
          lookup: (_host, _options, callback) => callback(null, address, isIP(address)),
          headers: { 'user-agent': 'agent-skills-doc-check/1.0', accept: '*/*' },
        },
        (response) => {
          done({ code: response.statusCode ?? 0, location: response.headers.location });
          response.destroy();
        },
      );
      req.on('error', reject);
      req.end();
    });
  },
};

type Outcome = {
  status: 'pass' | 'fail' | 'skip';
  http_code: number;
  head_code?: number;
  reason: string;
  redirects: number;
};
export async function probe(
  value: string,
  timeoutMs: number,
  io: Transport = network,
): Promise<Outcome> {
  const controller = new AbortController();
  const { signal } = controller;
  let redirects = 0;
  let headCode: number | undefined;
  const result = (status: Outcome['status'], reason: string, http_code = 0): Outcome => ({
    status,
    reason,
    http_code,
    ...(headCode === undefined ? {} : { head_code: headCode }),
    redirects,
  });
  async function check(): Promise<Outcome> {
    let url = URL.parse(value);
    let method: 'HEAD' | 'GET' = 'HEAD';
    const seen = new Set<string>();
    while (url) {
      signal.throwIfAborted();
      url.hash = '';
      const blocked = policy(url);
      if (blocked) return result(redirects ? 'fail' : 'skip', blocked);
      const key = method + ':' + url.href;
      if (seen.has(key)) return result('fail', 'redirect-loop');
      seen.add(key);
      const host = hostname(url);
      const addresses = isIP(host) ? [host] : await io.resolve(host, signal);
      signal.throwIfAborted();
      if (!addresses.length) return result('fail', 'dns');
      if (!addresses.every(isPublicAddress)) return result('fail', 'restricted-address');
      const first = addresses[0]!;
      let reply: Reply;
      try {
        reply = await io.request(url, first, method, signal);
      } catch {
        signal.throwIfAborted();
        const fallback =
          addresses.find((address) => isIP(address) !== isIP(first)) ??
          addresses.find((address) => address !== first);
        if (!fallback) return result('fail', 'network');
        reply = await io.request(url, fallback, method, signal);
      }
      const { code, location } = reply;
      if (method === 'HEAD' && [404, 405, 501].includes(code)) {
        headCode = code;
        method = 'GET';
        continue;
      }
      if ([301, 302, 303, 307, 308].includes(code)) {
        if (!location?.trim() || redirects >= 5) return result('fail', 'invalid-redirect', code);
        const next = URL.parse(location, url);
        if (!next || (url.protocol === 'https:' && next.protocol === 'http:'))
          return result('fail', 'invalid-redirect', code);
        url = next;
        redirects++;
        continue;
      }
      if (code >= 200 && code < 300) return result('pass', 'reachable', code);
      if ([401, 403, 407, 429].includes(code))
        return result('skip', code === 429 ? 'rate-limited' : 'access-restricted', code);
      return result('fail', code === 404 || code === 410 ? 'missing' : 'http', code);
    }
    return result('fail', 'invalid-url');
  }
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<Outcome>((done) => {
    timer = setTimeout(() => {
      controller.abort();
      done(result('fail', 'timeout'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([check(), timeout]);
  } catch {
    return result('fail', signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

function display(raw: string) {
  const url = URL.parse(raw);
  if (!url) return '[invalid URL]';
  url.password = '';
  url.username = '';
  if (url.search) url.search = '?redacted';
  return url.href;
}

export async function audit(
  links: Map<string, string[]>,
  timeoutMs: number,
  offline: boolean,
  io: Transport = network,
) {
  const entries = [...links.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const urls: Array<Outcome & { url: string; locations: string[] }> = [];
  // Spread adjacent links across origins and keep at most two requests per host.
  const queues = new Map<string, number[]>();
  const running = new Map<string, number>();
  entries.forEach(([raw], index) => {
    const key = URL.parse(raw)?.hostname ?? '';
    if (!queues.has(key)) queues.set(key, []);
    queues.get(key)!.push(index);
  });
  function claim() {
    for (const [host, queue] of queues) {
      const count = running.get(host) ?? 0;
      if (count >= 2) continue;
      const index = queue.shift()!;
      queues.delete(host);
      if (queue.length) queues.set(host, queue);
      running.set(host, count + 1);
      return { host, index };
    }
    return undefined;
  }
  async function worker() {
    for (let item = claim(); item; item = claim()) {
      const { host, index } = item;
      const [raw, locations] = entries[index]!;
      const parsed = URL.parse(raw);
      const outcome: Outcome = offline
        ? {
            status: 'skip',
            reason: parsed ? (policy(parsed) ?? 'offline') : 'invalid-url',
            http_code: 0,
            redirects: 0,
          }
        : await probe(raw, timeoutMs, io);
      urls[index] = { url: display(raw), locations, ...outcome };
      running.set(host, running.get(host)! - 1);
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, entries.length) }, worker));
  const summary = { pass: 0, fail: 0, skip: 0, exit: 0 };
  for (const row of urls) summary[row.status]++;
  summary.exit = summary.fail ? 1 : !urls.length || (!offline && !summary.pass) ? 2 : 0;
  return { urls, summary };
}

async function main() {
  const { values } = parseArgs({
    options: {
      json: { type: 'boolean' },
      offline: { type: 'boolean' },
      timeout: { type: 'string', default: '10' },
      help: { type: 'boolean' },
    },
  });
  if (values.help) {
    console.log('Usage: check-doc-urls.sh [--json] [--offline] [--timeout 1..120]');
    return;
  }
  if (!/^[1-9]\d{0,2}$/.test(values.timeout) || Number(values.timeout) > 120)
    throw new Error('Invalid timeout');
  const seconds = Number(values.timeout);
  const offline = values.offline ?? false;
  const report = await audit(inventory(root), seconds * 1000, offline);
  let git_sha = 'unknown';
  try {
    git_sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    /* Unversioned installations have no commit ID. */
  }
  const meta = {
    repo: root,
    generated_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    git_sha,
    filter: offline ? 'offline' : 'default',
    timeout_seconds: seconds,
  };
  if (values.json) console.log(JSON.stringify({ meta, ...report }));
  else {
    for (const row of report.urls)
      console.error(row.status, row.http_code, row.url, row.reason, row.locations[0]);
    const { pass, fail, skip } = report.summary;
    console.error('SUMMARY: ' + pass + ' pass · ' + fail + ' fail · ' + skip + ' skip');
  }
  process.exitCode = report.summary.exit;
}

if (isCliEntrypoint(import.meta.url))
  main().catch(() => {
    console.error(
      'Documentation audit failed. Check arguments and source files. Use --help for usage.',
    );
    process.exitCode = 2;
  });
