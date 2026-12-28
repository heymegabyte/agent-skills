import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../15-site-generation/', import.meta.url);
const guide = readFileSync(new URL('build-breaking-rules.md', root), 'utf8');
const blocks = [...guide.matchAll(/^```(\w*)\n([\s\S]*?)^```$/gm)];

test('parse every published JSON example and exercise the real brand validator', (t) => {
  const examples = blocks
    .filter(([, lang]) => lang === 'json')
    .map(([, , body]) => JSON.parse(body));
  const brand = examples.find((item) => item.primary);
  assert.equal(examples.find((item) => item['@type'] === 'Person').name, 'Alex Example');
  assert.ok(brand);
  const dir = mkdtempSync(join(tmpdir(), 'brand-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('validate-brand-colors.mjs', root));
  function validate(color) {
    writeFileSync(join(dir, '_brand.json'), JSON.stringify(brand));
    writeFileSync(
      join(dir, 'index.html'),
      `<head><meta name="theme-color" content="${color}"></head>`,
    );
    return spawnSync(process.execPath, [script, dir], { encoding: 'utf8', timeout: 5000 });
  }
  const valid = validate(brand.primary);
  assert.equal(valid.status, 0, valid.stderr);
  const invalid = validate('#123456');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /theme-color must match primary/);
});

test('the example migration rejects duplicate referrals and negative balances', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE sites (id TEXT PRIMARY KEY); CREATE TABLE builds (id TEXT PRIMARY KEY);');
  db.exec(blocks.find(([, lang]) => lang === 'sql')[2]);
  db.exec("INSERT INTO sites(id) VALUES ('a'), ('b'), ('c')");
  db.exec("INSERT INTO builds(id) VALUES ('x')");
  db.exec("INSERT INTO achievements(site_id,slug) VALUES ('a','first_build')");
  assert.throws(
    () => db.exec("INSERT INTO achievements(site_id,slug) VALUES ('a','first_build')"),
    /UNIQUE/,
  );
  const refer = db.prepare('INSERT INTO referrals(referrer_id, referee_id) VALUES (?, ?)');
  refer.run('a', 'b');
  assert.throws(() => refer.run('c', 'b'), /UNIQUE/);
  assert.throws(() => refer.run('c', 'c'), /CHECK/);
  assert.throws(() => refer.run('b', 'absent'), /FOREIGN KEY/);
  assert.throws(() => db.exec('UPDATE builds SET budget_remaining_cents = -1'), /CHECK/);
  assert.throws(() => db.exec('UPDATE sites SET build_credits = -1'), /CHECK/);
});

test('public event examples include the delimiter and exclude owner state', () => {
  const stream = blocks.find(([, , body]) => body.startsWith('event: '))[2];
  assert.ok(stream.endsWith('\n\n'));
  const [, data] = stream.match(/^data: (.+)$/m);
  assert.deepEqual(Object.keys(JSON.parse(data)).sort(), [
    'elapsed_ms',
    'percent',
    'phase',
    'step',
  ]);
  assert.doesNotMatch(guide, /achievements_minted|auth-via-Turnstile|object\.status === 404/);
});

test('repeat builds preserve pinned inputs and project purpose', () => {
  assert.doesNotMatch(
    guide,
    /templates\/projectsites\/latest\/|regardless of prompt|< 50% of total slot count/,
  );
  assert.match(guide, /template_digest/);
  assert.match(guide, /approved site type/);
});
