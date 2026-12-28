import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, symlinkSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  extract,
  audit,
  probe,
  isPublicAddress,
  inventory,
  type Transport,
} from '../bin/doc-url-audit.ts';

const start = 'https://docs.python.org/page';
const dns = async () => ['93.184.216.34'];
const unavailable: Transport = {
  resolve: async () => {
    throw new Error('unexpected DNS');
  },
  request: async () => {
    throw new Error('unexpected connection');
  },
};

test('retains balanced parentheses and query strings and drops fragments', () => {
  assert.deepEqual(extract('[link](https://docs.python.org/a_(b)?key1=one&n=2#h).'), [
    'https://docs.python.org/a_(b)?key1=one&n=2',
  ]);
  assert.deepEqual(extract('See <https://docs.python.org/a%2Fb#key>.'), [
    'https://docs.python.org/a%2Fb',
  ]);
  assert.deepEqual(extract('HTTPS://DOCS.PYTHON.ORG/path. https://docs.python.org/path#other'), [
    start.replace('page', 'path'),
    start.replace('page', 'path'),
  ]);
});

test('inventory includes nested skills, deduplicates locations and rejects linked files', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'link-source-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'skills/demo'), { recursive: true });
  writeFileSync(join(root, 'README.md'), start + '#a\n' + start + '#b');
  writeFileSync(join(root, 'skills/demo/SKILL.md'), start);
  const links = inventory(root);
  assert.deepEqual(links.get(start), ['README.md:1', 'README.md:2', 'skills/demo/SKILL.md:1']);
  symlinkSync(join(root, 'README.md'), join(root, 'CONVENTIONS.md'));
  assert.throws(() => inventory(root));
});

test('blocks special, ambiguous and non-public targets before transport', async () => {
  for (const ip of [
    '0.0.0.0',
    '127.1.2.3',
    '169.254.169.254',
    '192.168.0.1',
    '100.64.1.2',
    '198.18.1.2',
    '224.0.0.2',
    '192.0.2.2',
    '::1',
    '::',
    '::ffff:127.0.0.1',
    'fc00::1',
    'fe80::1',
    '2001:db8::1',
    '2002::1',
    '3fff::1',
    'bad',
  ])
    assert.equal(isPublicAddress(ip), false, ip);
  assert.ok(isPublicAddress('2606:4700:4700::1111'));
  for (const value of [
    'http://127.1/',
    'http://0x7f000001/',
    'http://[::1]/',
    'http://localhost./',
    'https://foo.example.com/',
    'https://d.megabyte.space/',
    'https://site.local/',
    'https://docs.python.org:81/',
    'https://user:secret@docs.python.org/',
    'https://docs.python.org/?access_token=secret',
  ]) {
    const row = await probe(value, 1000, unavailable);
    assert.equal(row.status, 'skip', value);
  }
  let connects = 0;
  const row = await probe(start, 1000, {
    resolve: async () => ['1.1.1.1', '10.0.0.1'],
    request: async () => {
      connects++;
      return { code: 200 };
    },
  });
  assert.equal(row.status, 'fail');
  assert.equal(connects, 0);
});

test('redirects repeat validation and keep the original deadline', async () => {
  const calls: string[] = [];
  const signals = new Set<AbortSignal>();
  const result = await probe(start, 1000, {
    resolve: dns,
    request: async (url, address, method, signal) => {
      calls.push(url.href);
      signals.add(signal);
      assert.equal(address, '93.184.216.34');
      assert.equal(method, 'HEAD');
      return {
        code: 302,
        location: calls.length === 1 ? '../new?x=2' : 'http://127.0.0.1/private',
      };
    },
  });
  assert.deepEqual(calls, [start, 'https://docs.python.org/new?x=2']);
  assert.equal(signals.size, 1);
  assert.equal(result.status, 'fail');
  for (const location of [
    undefined,
    start,
    'ftp://docs.python.org/',
    'https://admin:secret@docs.python.org/',
  ]) {
    assert.equal(
      (await probe(start, 1000, { resolve: dns, request: async () => ({ code: 301, location }) }))
        .status,
      'fail',
    );
  }
});

test('HTTP outcomes and method fallback are explicit', async () => {
  for (const [code, status] of [
    [200, 'pass'],
    [204, 'pass'],
    [401, 'skip'],
    [403, 'skip'],
    [404, 'fail'],
    [410, 'fail'],
    [429, 'skip'],
    [500, 'fail'],
    [304, 'fail'],
  ] as const) {
    const row = await probe(start, 1000, { resolve: dns, request: async () => ({ code }) });
    assert.equal(row.status, status);
    assert.equal(row.http_code, code);
  }
  for (const code of [405, 501]) {
    const methods: string[] = [];
    const result = await probe(start, 1000, {
      resolve: dns,
      request: async (_url, _address, method) => {
        methods.push(method);
        return { code: method === 'GET' ? 200 : code };
      },
    });
    assert.equal(result.status, 'pass');
    assert.deepEqual(methods, ['HEAD', 'GET']);
  }
});

test('reports failures without leaking query values or errors, rejects empty live audits', async () => {
  for (const values of [[], ['https://example.org']]) {
    const report = await audit(
      new Map(values.map((key) => [key, ['README.md:1']])),
      1000,
      false,
      unavailable,
    );
    assert.notEqual(report.summary.exit, 0);
  }
  const report = await audit(new Map([[start + '?x=secret', ['README.md:1']]]), 1000, false, {
    resolve: dns,
    request: async () => {
      throw new Error('secret');
    },
  });
  assert.equal(report.summary.fail, 1);
  assert.equal(report.summary.exit, 1);
  assert.ok(!JSON.stringify(report).includes('secret'));
});

test('limits concurrency and enforces a deadline even with stalled DNS', async () => {
  let active = 0,
    peak = 0;
  const report = await audit(
    new Map(Array.from({ length: 24 }, (_, i) => ['https://site' + i + '.org/', ['README.md:1']])),
    500,
    false,
    {
      resolve: dns,
      request: async () => {
        peak = Math.max(peak, ++active);
        await new Promise((r) => setTimeout(r, 5));
        active--;
        return { code: 200 };
      },
    },
  );
  assert.ok(peak > 1 && peak <= 8);
  assert.equal(report.summary.pass, 24);
  const result = await probe(start, 25, { ...unavailable, resolve: () => new Promise(() => {}) });
  assert.equal(result.reason, 'timeout');
});

test('shell entrypoint supports both timeout forms and inventory without a live request', () => {
  for (const args of [['--timeout=3'], ['--timeout', '3']]) {
    const result = spawnSync('bash', ['bin/check-doc-urls.sh', '--json', '--offline', ...args], {
      encoding: 'utf8',
      maxBuffer: 10000000,
    });
    assert.equal(result.status, 0, result.stderr);
    const data = JSON.parse(result.stdout);
    assert.equal(data.meta.timeout_seconds, 3);
    assert.equal(data.summary.pass, 0);
    assert.ok(data.urls.length > 0);
    assert.equal(data.summary.skip, data.urls.length);
  }
  for (const arg of ['--timeot', '--timeout=0', '--timeout=NaN', '--timeout=9999'])
    assert.equal(spawnSync('bash', ['bin/check-doc-urls.sh', '--offline', arg]).status, 2);
});

test('prose punctuation, placeholders and query encoding stay distinct', () => {
  assert.deepEqual(extract('[link](' + start + '): next'), [start]);
  assert.deepEqual(extract('https://... https://<domain>/ https://docs.python.org/{version}/'), []);
  assert.deepEqual(extract(start + '?a=1&amp;b=2'), [start + '?a=1&b=2']);
  assert.deepEqual(extract('http://[::1]/bad'), ['http://[::1]/bad']);
});

test('aliases only reuse regular sibling agent files', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'doc-alias-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'agents'));
  writeFileSync(join(root, 'agents/source.md'), start);
  symlinkSync('source.md', join(root, 'agents/alias.md'));
  assert.deepEqual(inventory(root).get(start), ['agents/source.md:1']);
  symlinkSync('../README.md', join(root, 'agents/outside.md'));
  assert.throws(() => inventory(root));
});

test('a large host queue drains with at most two active requests', async () => {
  let active = 0,
    peak = 0;
  const links = new Map(Array.from({ length: 16 }, (_, i) => [start + '/' + i, ['README.md:2']]));
  const report = await audit(links, 500, false, {
    resolve: dns,
    request: async () => {
      peak = Math.max(peak, ++active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return { code: 204 };
    },
  });
  assert.equal(peak, 2);
  assert.equal(report.summary.pass, 16);
});

test('uses another validated address on connection failure without refreshing the deadline', async () => {
  const calls: string[] = [];
  const deadlines = new Set<AbortSignal>();
  const result = await probe(start, 1000, {
    resolve: async () => ['1.1.1.1', '2606:4700:4700::1111'],
    request: async (_url, address, _method, signal) => {
      calls.push(address);
      deadlines.add(signal);
      if (calls.length === 1) throw new Error('network unavailable');
      return { code: 200 };
    },
  });
  assert.equal(result.status, 'pass');
  assert.equal(deadlines.size, 1);
  assert.equal(calls.length, 2);
});

test('five redirects is the limit, including relative hops', async () => {
  let count = 0;
  const result = await probe(start, 1000, {
    resolve: dns,
    request: async () => ({ code: 308, location: '/hop' + ++count }),
  });
  assert.equal(result.status, 'fail');
  assert.equal(result.redirects, 5);
  assert.equal(count, 6);
});

test('blocked query strings and userinfo never appear in inventory output', async () => {
  const links = new Map([
    [start + '?token=test-secret', ['README.md:1']],
    ['https://user:test-secret@docs.python.org/', ['README.md:2']],
  ]);
  for (const offline of [false, true]) {
    const report = await audit(links, 1000, offline, unavailable);
    assert.ok(!JSON.stringify(report).includes('test-secret'));
    assert.equal(report.summary.skip, 2);
  }
});

test('confirms a HEAD 404 once and records both methods without changing the deadline', async () => {
  for (const final of [200, 403, 404, 410, 500]) {
    const calls: string[] = [];
    const deadlines = new Set<AbortSignal>();
    const result = await probe(start, 1000, {
      resolve: dns,
      request: async (_url, _address, method, signal) => {
        calls.push(method);
        deadlines.add(signal);
        return { code: method === 'HEAD' ? 404 : final };
      },
    });
    assert.deepEqual(calls, ['HEAD', 'GET']);
    assert.equal(deadlines.size, 1);
    assert.equal(result.http_code, final);
    assert.equal(result.head_code, 404);
    assert.equal(result.status, final === 200 ? 'pass' : final === 403 ? 'skip' : 'fail');
  }
});

test('classifies placeholder destinations before DNS in both modes', async () => {
  const examples = [
    'https://admin.yourdomain.com/api/internal',
    'https://your-team.cloudflareaccess.com/cdn-cgi/access/certs',
    'https://doi.org/10.xxxx/xxxxx',
    'https://*.posthog.com',
    'http://localhost:8000',
  ];
  let calls = 0;
  for (const mode of [false, true]) {
    const data = await audit(new Map(examples.map((url) => [url, ['README.md:1']])), 1000, mode, {
      ...unavailable,
      resolve: async () => {
        calls++;
        return [];
      },
    });
    assert.equal(data.summary.skip, examples.length);
    assert.ok(data.urls.every((row) => row.reason !== 'offline'));
  }
  assert.equal(calls, 0);
  const genuine = await probe('https://doi.org/10.1000/182', 1000, {
    resolve: dns,
    request: async () => ({ code: 200 }),
  });
  assert.equal(genuine.status, 'pass');
});
