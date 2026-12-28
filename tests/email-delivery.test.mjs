import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const path = 'reference/email-deliverability-implementation.md';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const reference = read(path);
function block(language, marker) {
  const parts = reference.split('```' + language + '\n').slice(1).map(s => s.split('\n```')[0]);
  const matches = parts.filter(s => s.includes(marker));
  assert.equal(matches.length, 1, marker);
  return matches[0];
}
const example = marker => import('data:text/javascript;base64,' + Buffer.from(block('js', marker)).toString('base64'));

test('ship the sender reference and keep both rules consistent', () => {
  assert.ok(JSON.parse(read('package.json')).files.includes(path));
  for (const text of [reference, read('rules/email-deliverability.md'), read('rules/email-deliverability-implementation.md')]) {
    assert.doesNotMatch(text, /resend\.com|pct=25|104\.18\.0\.0|default selector|startsWith\(sig\)/i);
    assert.match(text, /Easy DKIM/);
    assert.match(text, /List-Unsubscribe-Post/);
  }
});

const domain = 'example.org';
const mail = 'bounce.example.org';
const mx = 'feedback-smtp.us-east-1.amazonses.com';
const tokens = ['alpha', 'bravo', 'charlie'];
const zone = 'dkim.amazonses.com';
const env = { DOMAIN: domain, MAIL_FROM: mail, SES_MX: mx, DKIM_ZONE: zone, DKIM_TOKENS: tokens.join(',') };
const spf = ['v=spf1 include:', 'amazonses.com ~all'];
const policy = ['v=DMARC1; sp=reject; ', 'p=none; rua=mailto:reports@example.org'];
const dns = {
  resolveTxt: async name => ({ [mail]: [spf, ['unrelated']], ['_dmarc.' + domain]: [policy] })[name],
  resolveMx: async () => [{ priority: 10, exchange: mx.toUpperCase() + '.' }],
  resolveCname: async name => tokens.filter(t => name === t + '._domainkey.' + domain).map(t => t + '.' + zone),
};

test('join TXT chunks within each record and distinguish monitoring from enforcement', async () => {
  const { validate } = await example('function validate(');
  assert.equal(await validate(env, dns), 'none');
  for (const p of ['quarantine', 'reject']) {
    const resolver = { ...dns, resolveTxt: name => name === mail ? [spf] : [['v=DMARC1; p=' + p]] };
    assert.equal(await validate(env, resolver), p);
  }
});

test('reject absent inputs, duplicate records, partial delegation and misleading policies', async () => {
  const { validate } = await example('function validate(');
  for (const key of Object.keys(env)) await assert.rejects(validate({ ...env, [key]: '' }, dns));
  for (const bad of [{ DKIM_TOKENS: 'a,a,b' }, { DKIM_TOKENS: 'a,b' }, { MAIL_FROM: 'otherexample.org' },
    { DOMAIN: 'example..org' }, { MAIL_FROM: domain }]) await assert.rejects(validate({ ...env, ...bad }, dns));
  for (const records of [[], [spf, spf], [['v=spf1'], ['include:amazonses.com ~all']], [['v=spf1 +all']]]) {
    await assert.rejects(validate(env, { ...dns, resolveTxt: n => n === mail ? records : [policy] }));
  }
  for (const records of [[], [policy, policy], [['v=DMARC1; sp=reject']], [['v=DMARC1; p=none; p=reject']],
    [['v=DMARC1; p=rejectjunk']], [['v=DMARC1; p=reject; pct=25']]]) {
    await assert.rejects(validate(env, { ...dns, resolveTxt: n => n === mail ? [spf] : records }));
  }
  const [good] = await dns.resolveMx();
  for (const result of [[], [good, good], [{ ...good, priority: 20 }], [{ ...good, exchange: mx + '.invalid' }]]) {
    await assert.rejects(validate(env, { ...dns, resolveMx: async () => result }));
  }
  for (const result of [[], ['bad.example.org'], ['a', 'b'], null]) {
    await assert.rejects(validate(env, { ...dns, resolveCname: n => {
      if (!n.startsWith('charlie.')) return dns.resolveCname(n);
      if (!result) throw new Error('DNS unavailable');
      return result;
    } }));
  }
});

test('one-click forms suppress only the intended list and tolerate retries', async t => {
  const { issue, unsubscribe } = await example('function unsubscribe(');
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(block('sql', 'CREATE TABLE opt_out_links'));
  const db = { prepare: query => ({ bind: (...values) => ({
    run: async () => sql.prepare(query).run(...values),
    first: async () => sql.prepare(query).get(...values),
  }) }) };
  const url = await issue(db, 'https://news.example.org', 'subscriber-123', 'weekly');
  assert.match(url, /^https:\/\/news\.example\.org\/api\/unsubscribe\?token=[a-f0-9]{64}$/);
  await assert.rejects(issue(db, 'http://news.example.org', 'subscriber-123', 'weekly'));
  const post = (target, body, binding = db) => unsubscribe(new Request(target, { method: 'POST', body }), binding);
  const field = 'List-Unsubscribe=One-Click';
  const form = () => new URLSearchParams(field);
  const rows = () => sql.prepare('SELECT subscriber, list_id FROM suppressions').all().map(r => ({ ...r }));
  assert.equal((await unsubscribe(new Request(url), db)).status, 405);
  for (const bad of [field, new URLSearchParams('x' + field), new URLSearchParams(field + '&' + field), new URLSearchParams(field + 'x')]) {
    assert.equal((await post(url, bad)).status, 400);
  }
  for (const invalid of [url + '&token=extra', url.slice(0, -1), url.split('=')[0] + '=' + '0'.repeat(64)]) {
    assert.ok((await post(invalid, form())).status >= 400);
  }
  assert.equal((await post(url, form(), { prepare() { throw new Error('offline'); } })).status, 503);
  assert.deepEqual(rows(), []);
  const multi = new FormData();
  multi.set('List-Unsubscribe', 'One-Click');
  for (const body of [multi, form()]) {
    const response = await post(url, body);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
  }
  assert.deepEqual(rows(), [{ subscriber: 'subscriber-123', list_id: 'weekly' }]);
});

test('running the standalone gate without a sender fails before DNS resolution', async t => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const root = mkdtempSync(join(tmpdir(), 'ses docs '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'validate-email-auth.mjs');
  writeFileSync(file, block('js', 'function validate('));
  const result = spawnSync(process.execPath, [file], { encoding: 'utf8', env: {}, timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /email\.unauthenticated: DNS name/);
  assert.equal(result.stdout, '');
});
