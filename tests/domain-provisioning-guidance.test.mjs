import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { parse } from 'smol-toml';

const read = (path) => readFileSync(path, 'utf8');
const bootstrap = read('05-architecture-and-stack/cf-auto-provision.md');
const release = read('06-build-and-slice-loop/domain-provisioning.md');
const tenant = read('05-architecture-and-stack/multi-tenant-subdomain-provisioning.md');
const rules = ['cloudflare-native-provisioning', 'domain-named-project-dns'].map((name) =>
  read('rules/' + name + '.md'),
);

function blocks(doc, lang) {
  return [...doc.matchAll(/^```([a-z]+)\n([\s\S]*?)^```$/gm)]
    .filter((m) => m[1] === lang)
    .map((m) => m[2]);
}

test('owned origins expose only their intended domain', () => {
  for (const [doc, lang, decode, host] of [
    [bootstrap, 'jsonc', JSON.parse, 'app.example.com'],
    [release, 'toml', parse, 'example.com'],
  ]) {
    const [source] = blocks(doc, lang);
    assert.ok(source, lang);
    const config = structuredClone(decode(source));
    assert.equal(config.workers_dev, false);
    assert.equal(config.preview_urls, false);
    assert.deepEqual(config.routes, [{ pattern: host, custom_domain: true }]);
    assert.deepEqual(config.assets, { directory: './public', binding: 'ASSETS' });
    assert.equal(config.main, 'src/index.ts');
  }
  const [cors] = JSON.parse(blocks(bootstrap, 'json')[0]);
  assert.deepEqual(cors.AllowedOrigins, ['https://app.example.com']);
  assert.deepEqual(cors.AllowedMethods, ['PUT']);
  assert.deepEqual(JSON.parse(blocks(release, 'json')[0]), {
    files: ['https://example.com/', 'https://example.com/og.png'],
  });
});

test('provisioning avoids legacy credentials, wildcard purges and guessed CLI operations', () => {
  for (const doc of [bootstrap, release, tenant, ...rules]) {
    assert.doesNotMatch(
      doc,
      /X-Auth-Key|X-Auth-Email|purge_everything|wrangler api\b|workers_dev\s*=\s*true|createUsageRecord/i,
    );
  }
  assert.match(rules[0], /quarantined/i);
  assert.match(rules[0], /CLOUDFLARE_API_TOKEN/);
});

test('tenant claims require current, independent evidence and reject stale work', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(
    "PRAGMA foreign_keys=ON; CREATE TABLE tenants(id TEXT PRIMARY KEY); INSERT INTO tenants VALUES ('a'),('b')",
  );
  const [schema, activate, lookup] = blocks(tenant, 'sql');
  assert.ok(lookup);
  assert.doesNotMatch(activate + lookup, /[:@$][a-z_]/i);
  db.exec(schema);
  const reserve = db.prepare(
    'INSERT INTO hostname_claims (claim_id,tenant_id,hostname,provider_id) VALUES (?,?,?,?)',
  );
  const host = 'a.example.net';
  reserve.run('c1', 'a', host, 'id1');
  assert.throws(() => reserve.run('c2', 'b', host.toUpperCase(), 'id2'), /UNIQUE/i);
  assert.throws(() => reserve.run('c2', 'b', 'other.example.net', 'id1'), /UNIQUE/i);
  assert.throws(() => reserve.run('c2', 'missing', 'other.example.net', 'id2'), /FOREIGN KEY/i);
  const route = (name = host, now = 100) => db.prepare(lookup).get(name, now)?.tenant_id;
  const enable = (overrides = {}) =>
    db.prepare(activate).run(
      ...Object.values({
        proof: 1,
        dns: 1,
        probe: 1,
        hostname_status: 'active',
        ssl_status: 'active',
        expiry: 200,
        now: 100,
        claim: 'c1',
        tenant: 'a',
        provider: 'id1',
        revision: 0,
        ...overrides,
      }),
    ).changes;
  assert.equal(route(), undefined);
  for (const bad of [
    { proof: 0 },
    { dns: 0 },
    { probe: 0 },
    { hostname_status: 'pending' },
    { ssl_status: 'pending' },
    { expiry: 100 },
    { ssl_status: null },
    { tenant: 'b' },
    { provider: 'id2' },
    { revision: 1 },
  ]) {
    assert.equal(enable(bad), 0);
    assert.equal(route(), undefined);
  }
  assert.throws(() => db.exec("UPDATE hostname_claims SET state='active'"), /CHECK/);
  assert.equal(enable(), 1);
  assert.equal(route(), 'a');
  assert.equal(route('a.example.com'), undefined);
  assert.equal(route(host, 200), undefined);
  db.exec("UPDATE hostname_claims SET state='revoking',revision=revision+1");
  assert.equal(enable({ revision: 2 }), 0);
  assert.equal(route(), undefined);
  db.exec('DELETE FROM hostname_claims');
  reserve.run('c2', 'b', host, 'id2');
  assert.equal(enable(), 0);
  assert.equal(route(), undefined);
  assert.equal(enable({ tenant: 'b', provider: 'id2', claim: 'c2' }), 1);
  assert.equal(route(), 'b');
});
