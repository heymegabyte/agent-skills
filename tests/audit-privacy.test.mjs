import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { hashEmail, hashIp, redactPii, scrubPii } from '../template/utils/scrub-pii.ts';

test('structured fields agree with standalone identifiers and retain only unselected data', async () => {
  const row = Object.freeze({ email: ' Example@EXAMPLE.ORG ', remote_ip: ' 2001:DB8::1 ', action: 'login', phone: null });
  const result = await scrubPii(row, ['email', 'remote_ip', 'email', 'phone', 'absent']);
  assert.deepEqual(result, {
    action: 'login',
    email_sha256: await hashEmail('example@example.org'),
    remote_ip_sha256: await hashIp('2001:db8::1'),
  });
  assert.match(result.email_sha256, /^[a-f0-9]{64}$/);
  assert.equal(row.email, ' Example@EXAMPLE.ORG ');
});

test('selected values cannot bypass removal, override digests or leak through diagnostics', async () => {
  for (const value of [123456789, ['private-fixture'], { name: 'private-fixture' }, true, '  ']) {
    await assert.rejects(scrubPii({ phone: value }, ['phone']), error =>
      error instanceof TypeError && !/private-fixture|123456789/.test(error.message));
  }
  await assert.rejects(scrubPii({ name: 'a', name_sha256: 'existing' }, ['name']), TypeError);
  await assert.rejects(scrubPii({ name: 'a' }, ['name', 'name_sha256']), TypeError);
  await assert.rejects(scrubPii({ email: 'private-fixture' }, 'email'), TypeError);
  assert.deepEqual(await scrubPii({ email: undefined }, ['email']), {});
});

test('avoid inherited identifiers and accessor re-reads', async () => {
  const row = Object.create({ email: 'inherited@example.org' });
  let reads = 0;
  Object.defineProperty(row, 'name', { enumerable: true, get() { reads++; return 'fixture'; } });
  const result = await scrubPii(row, ['email', 'name']);
  assert.equal(reads, 1);
  assert.deepEqual(Object.keys(result), ['name_sha256']);
});

test('common free text examples are masked without changing clean messages', () => {
  assert.equal(redactPii("O'Neil+demo@example.org +1 (202) 555-0199 ext. 5 SSN 123-45-6789"),
    '[email] [phone] SSN [ssn]');
  assert.equal(redactPii('Audit complete.'), 'Audit complete.');
});

test('release includes the audit helper and both implementation guides', () => {
  const files = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).files;
  for (const path of ['template/utils/scrub-pii.ts', 'reference/pii-handling-discipline.md', 'reference/right-to-deletion.md']) {
    assert.ok(files.includes(path), path);
  }
});

function statements(name) {
  const guide = readFileSync(new URL('../reference/' + name + '.md', import.meta.url), 'utf8');
  return Array.from(guide.matchAll(/^```sql\n([\s\S]*?)^```/gm), match => match[1]);
}

test('audit schema restricts identifiers, event vocabulary and expiry boundary', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const [schema, preview] = statements('pii-handling-discipline');
  db.exec(schema);
  const insert = db.prepare('INSERT INTO login_attempts(email_sha256,outcome,attempted_at) VALUES (?,?,?)');
  assert.throws(() => insert.run('private@example.org', 'success', 12));
  assert.throws(() => insert.run(null, 'private-fixture', 12));
  insert.run(await hashEmail('example@example.org'), 'success', 12);
  assert.deepEqual(db.prepare(preview).get(12)['count(*)'], 0);
  assert.deepEqual(db.prepare(preview).get(13)['count(*)'], 1);
});

test('only the matching fully verified deletion plan can complete once', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const [schema, complete] = statements('right-to-deletion');
  db.exec(schema);
  const finish = db.prepare(complete);
  const request = db.prepare("INSERT INTO deletion_audit(tenant_id,id,expected_steps,status) VALUES (?, 'same', ?, 'running')");
  request.run('tenant-a', 2);
  request.run('tenant-b', 1);
  const step = db.prepare("INSERT INTO deletion_steps VALUES ('tenant-a','same',?,?)");
  const close = tenant => finish.run(tenant, 'same').changes;
  assert.equal(close('tenant-a'), 0);
  step.run('files', 'confirmed');
  assert.throws(() => step.run('files', 'confirmed'));
  assert.equal(close('tenant-a'), 0);
  step.run('billing', 'pending');
  assert.equal(close('tenant-a'), 0);
  db.exec("UPDATE deletion_steps SET outcome='failed' WHERE step='billing'");
  assert.equal(close('tenant-a'), 0);
  db.exec("UPDATE deletion_steps SET outcome='confirmed' WHERE step='billing'");
  assert.equal(close('tenant-b'), 0);
  assert.equal(close('tenant-a'), 1);
  assert.equal(close('tenant-a'), 0);
});
