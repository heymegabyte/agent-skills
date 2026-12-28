# Amazon SES delivery reference

Use the [implementation rule](../rules/email-deliverability-implementation.md) to choose the correct DNS profile. The runnable examples below cover a dedicated custom MAIL FROM with Easy DKIM and application-managed opt-outs.

## Publish the identity records

- Get the identity in the sending region. Copy all three Easy DKIM CNAME pairs from SES into the authoritative zone as DNS-only records. Preserve unrelated records.
- For each token the owner is `token._domainkey.DOMAIN` and target is `token.DKIM_ZONE`. Use the actual signing hosted zone from SES.
- For a dedicated custom MAIL FROM, publish the exact MX and SPF supplied by SES. A US East example follows.

```dns
bounce.example.org. MX 10 feedback-smtp.us-east-1.amazonses.com.
bounce.example.org. TXT "v=spf1 include:amazonses.com ~all"
_dmarc.example.org. TXT "v=DMARC1; p=none; rua=mailto:reports@example.org"
```

- Review aggregate reports before replacing the single DMARC record with `p=quarantine` and later `p=reject`. Retain reporting.
- For BIMI after enforcement, replace these example URLs with the approved logo and certificate chain.

```dns
default._bimi.example.org. TXT "v=BIMI1; l=https://example.org/logo.svg; a=https://example.org/bimi.pem"
```

## DNS gate

Save as `scripts/validate-email-auth.mjs` on Node 24.2 or later. Export the approved identity as `DOMAIN`, the custom subdomain as `MAIL_FROM`, and the regional MX hostname as `SES_MX`.
Set `DKIM_ZONE` and comma-separated `DKIM_TOKENS` from verified SES output independently of live DNS. Run `node scripts/validate-email-auth.mjs`.

```js
import * as resolver from 'node:dns/promises';

function check(ok, label) {
  if (!ok) throw new Error('email.unauthenticated: ' + label);
}

function host(input) {
  const value = (input ?? '').toLowerCase().replace(/\.$/, '');
  check(value.length <= 253 && value.split('.').every(
    label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
  ), 'DNS name');
  return value;
}

export async function validate(env, dns = resolver) {
  const domain = host(env.DOMAIN);
  const mail = host(env.MAIL_FROM);
  const exchange = host(env.SES_MX);
  const zone = host(env.DKIM_ZONE);
  const keys = (env.DKIM_TOKENS ?? '').toLowerCase().split(',').map(k => k.trim());
  check(domain.includes('.') && mail.endsWith('.' + domain), 'custom MAIL FROM');
  check(keys.length === 3 && new Set(keys).size === 3 && keys.every(k => /^[a-z0-9]+$/.test(k)), 'DKIM tokens');

  const mx = await dns.resolveMx(mail);
  check(mx.length === 1 && mx[0].priority === 10 && host(mx[0].exchange) === exchange, 'MX');
  const records = async (name, prefix) => {
    const matches = (await dns.resolveTxt(name)).map(r => r.join('')).filter(s => prefix.test(s));
    check(matches.length === 1, name);
    return matches[0];
  };
  const spf = await records(mail, /^v=spf1(?: |$)/i);
  check(/^v=spf1 +include:amazonses\.com +~all$/i.test(spf), 'dedicated SES SPF');
  for (const key of keys) {
    const names = await dns.resolveCname(key + '._domainkey.' + domain);
    check(names.length === 1 && host(names[0]) === key + '.' + zone, 'Easy DKIM');
  }
  const record = await records('_dmarc.' + domain, /^v=DMARC1(?:\s*;|$)/i);
  const tags = new Map();
  for (const field of record.replace(/;\s*$/, '').split(';')) {
    const match = /^\s*([a-z][a-z0-9_-]*)\s*=\s*(.+?)\s*$/i.exec(field);
    check(match && match[2].trim(), 'DMARC syntax');
    const name = match[1].toLowerCase();
    check(!tags.has(name) && name !== 'pct', 'duplicate or obsolete DMARC tag');
    tags.set(name, match[2]);
  }
  check(tags.get('v') === 'DMARC1', 'DMARC version');
  const policy = tags.get('p');
  check(['none', 'quarantine', 'reject'].includes(policy), 'DMARC policy');
  return policy;
}

check(typeof import.meta.main === 'boolean', 'requires Node 24.2 or later');
if (import.meta.main) {
  const policy = await validate(process.env);
  if (policy === 'none') console.warn('DMARC monitoring only');
  console.log('SES DNS profile verified. DMARC policy', policy);
}
```

This checks the declared DNS profile only. Verify SES identity, signing and MAIL FROM status, then check SPF, DKIM, DMARC alignment and signed headers in a delivered test message. Use a separate profile for default MAIL FROM or BYODKIM.

## Application-managed one-click unsubscribe

Use this flow when your application owns suppression. Omit SES list-management options and disable competing header injection. Keep Listmonk and the sending queue in sync with the suppression table.

```sql
CREATE TABLE opt_out_links (
  digest TEXT PRIMARY KEY NOT NULL,
  subscriber TEXT NOT NULL,
  list_id TEXT NOT NULL
);
CREATE TABLE suppressions (
  subscriber TEXT NOT NULL,
  list_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (subscriber, list_id)
);
```

Use stable internal subscriber and list identifiers. Resolve them from the authorized send, never from request parameters. Generate one URL per recipient and list. Redact request URLs and keep raw tokens out of logs and analytics.

```js
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
async function digest(token) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}

export async function issue(db, origin, subscriber, list) {
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.origin !== origin || !subscriber || !list) throw new Error('Invalid send context');
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.prepare('INSERT INTO opt_out_links (digest, subscriber, list_id) VALUES (?, ?, ?)')
    .bind(await digest(token), subscriber, list).run();
  return origin + '/api/unsubscribe?token=' + token;
}

export async function unsubscribe(request, db) {
  const reply = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return reply(405);
  const params = new URL(request.url).searchParams;
  const token = params.get('token');
  if (params.size !== 1 || !token || !/^[a-f0-9]{64}$/.test(token)) return reply(400);
  let fields;
  try {
    fields = [...(await request.formData()).entries()];
  } catch {
    return reply(400);
  }
  if (fields.length !== 1 || fields[0][0] !== 'List-Unsubscribe' || fields[0][1] !== 'One-Click') return reply(400);
  try {
    const saved = await db.prepare(
      'INSERT INTO suppressions (subscriber, list_id) ' +
      'SELECT subscriber, list_id FROM opt_out_links WHERE digest = ? ' +
      'ON CONFLICT (subscriber, list_id) DO UPDATE SET subscriber = excluded.subscriber RETURNING 1 AS ok'
    ).bind(await digest(token)).first();
    return reply(saved?.ok === 1 ? 200 : 404);
  } catch {
    return reply(503);
  }
}
```

- Bind the POST handler in Hono with `app.post('/api/unsubscribe', c => unsubscribe(c.req.raw, c.env.DB))`. Enforce a small request body limit before parsing.
- Provide a separate visible unsubscribe link in the message body. GET requests must never change subscriptions.
- Call `issue` with a trusted HTTPS origin without a trailing slash. Substitute its return value for URL in these marketing headers before DKIM signing.

```text
List-Unsubscribe: <URL>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

- Keep links usable for at least 30 days after the last associated send and longer where required. The example retains them until deliberate cleanup.
- Check suppressions at import, enqueue and dispatch. Preserve the original opt-out timestamp across retries. Reconcile downstream lists before resuming sends after a sync failure.
- Test on an authorized seed inbox. Require one valid DKIM signature covering both headers, a successful POST, durable suppression and a blocked subsequent send.
