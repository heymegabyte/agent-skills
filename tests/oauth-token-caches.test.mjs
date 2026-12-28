import { auth0Domain } from '../template/utils/auth0-domain.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createOAuth2ClientCredentialsCache, OAuth2AuthError } from '../template/utils/oauth2-client-credentials-cache.ts';
import { getAuth0Token, invalidateAuth0Token } from '../template/utils/auth0-token-cache.ts';
import { getBitwardenToken, invalidateBitwardenToken } from '../template/utils/bitwarden-token-cache.ts';
import { getCognitoToken, invalidateCognitoToken } from '../template/utils/cognito-token-cache.ts';
import { getOktaToken, invalidateOktaToken } from '../template/utils/okta-token-cache.ts';
import { createAuth0PkceClient, Oauth2PkceError } from '../template/utils/oauth2-pkce-cache.ts';

const opts = { tokenEndpoint: 'https://issuer.example/token', clientId: 'fixture', clientSecret: 'old' };
const response = (name, ttl = 3600) => Response.json({ access_token: name, token_type: 'Bearer', expires_in: ttl });
function transport(t) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, init, form: new URLSearchParams(init.body) });
    return response('token-' + requests.length);
  });
  return requests;
}

test('generic handles never share tokens and preserve a changed scope', async t => {
  const requests = transport(t);
  const a = createOAuth2ClientCredentialsCache({ ...opts, scope: 'read' });
  const b = createOAuth2ClientCredentialsCache({ ...opts, scope: 'write' });
  assert.equal(await a.getToken(), 'token-1');
  assert.equal(await b.getToken(), 'token-2');
  assert.equal(await a.getToken(), 'token-1');
  assert.deepEqual(requests.map(r => r.form.get('scope')), ['read', 'write']);
});

test('rotation, invalidation and provider-specific form fields', async t => {
  const requests = transport(t);
  const providers = [
    [getAuth0Token, invalidateAuth0Token, { domain: 'tenant.example', audience: 'https://api.example' }],
    [getBitwardenToken, invalidateBitwardenToken, {}],
    [getCognitoToken, invalidateCognitoToken, { region: 'us-east-1', userPoolDomain: 'example', scope: 'api/read' }],
    [getOktaToken, invalidateOktaToken, { orgDomain: 'tenant.example', scope: 'read' }],
  ];
  for (const [get, invalidate, config] of providers) {
    const input = { ...opts, ...config };
    const next = { ...input, clientSecret: 'new' };
    const original = await get(input);
    assert.equal(await get(input), original);
    const rotated = await get(next);
    assert.notEqual(rotated, original);
    const { init, form } = requests.at(-1);
    assert.equal(init.redirect, 'error');
    if (get === getOktaToken) {
      assert.equal(new Headers(init.headers).get('Authorization'), 'Basic ' + btoa('fixture:new'));
      assert.equal(form.has('client_secret'), false);
      assert.equal(form.has('client_id'), false);
    } else assert.equal(form.get('client_secret'), 'new');
    if (get === getAuth0Token) {
      assert.equal(form.get('audience'), config.audience);
      assert.equal(form.has('scope'), false);
    }
    invalidate(next);
    assert.notEqual(await get(next), rotated);
    invalidate();
  }
});

test('a late response cannot undo invalidation', async t => {
  const previous = Promise.withResolvers();
  const cache = createOAuth2ClientCredentialsCache({ ...opts, clientId: 'race' });
  let count = 0;
  t.mock.method(globalThis, 'fetch', async () => ++count === 1 ? previous.promise : response('current'));
  const stale = cache.getToken();
  cache.invalidate();
  assert.equal(await cache.getToken(), 'current');
  previous.resolve(response('stale'));
  await assert.rejects(stale, OAuth2AuthError);
  assert.equal(await cache.getToken(), 'current');
});

test('no guessed TTL or unsafe refresh window', async t => {
  let count = 0;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ token_type: 'bearer', access_token: 'uncached-' + ++count }));
  const cache = createOAuth2ClientCredentialsCache({ ...opts, clientId: 'ttl' });
  assert.notEqual(await cache.getToken(), await cache.getToken());
  for (const refreshBufferSec of [-1, Infinity, NaN]) {
    assert.throws(() => createOAuth2ClientCredentialsCache({ ...opts, refreshBufferSec }));
  }
  for (const tokenEndpoint of ['http://example.com', 'https://user:pass@example.com/', 'https://example.com/#fragment']) {
    assert.throws(() => createOAuth2ClientCredentialsCache({ ...opts, tokenEndpoint }));
  }
});

test('invalid and expired responses fail without disclosing provider text', async t => {
  const pkce = createAuth0PkceClient({ domain: 'issuer.example', clientId: 'app', redirectUri: 'https://app.example/callback' });
  const cache = createOAuth2ClientCredentialsCache({ ...opts, clientId: 'invalid' });
  let make;
  t.mock.method(globalThis, 'fetch', async () => make());
  for (make of [
    () => response('private-marker', 0), () => response('private-marker', -1),
    () => Response.json(null), () => Response.json({ token_type: 'basic', access_token: 'private-marker' }),
    () => new Response('private-marker'), () => new Response('private-marker', { status: 401 }),
    () => { throw Error('private-marker'); },
  ]) {
    for (const [request, Type] of [[() => cache.getToken(), OAuth2AuthError], [() => pkce.refreshToken('refresh'), Oauth2PkceError]]) {
      await assert.rejects(request, error => {
        assert.ok(error instanceof Type);
        assert.doesNotMatch(error.message + JSON.stringify(error), /private-marker/);
        return true;
      });
    }
  }
});

test('malformed configuration fails before fetch and network latency counts against expiry', async t => {
  for (const invalid of [{ scope: 7 }, { audience: [] }, { clientSecret: 1 }]) {
    assert.throws(() => createOAuth2ClientCredentialsCache({ ...opts, ...invalid }), OAuth2AuthError);
  }
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async () => {
    now += 2000;
    return response('expired', 1);
  });
  await assert.rejects(createOAuth2ClientCredentialsCache(opts).getToken(), OAuth2AuthError);
});

test('Auth0 presets reject malformed domains before transport', async t => {
  const calls = transport(t);
  for (const domain of [null, 12, '', 'tenant', 'https://tenant.example', 'user@tenant.example',
    'tenant.example/path', 'tenant.example?private-marker', 'tenant.example:443', 'tenant.example.',
    'bad..example', '-bad.example', 'bad-.example', 'a'.repeat(64) + '.example',
    '127.0.0.1', '127.1', '0x7f.1', '0x7f.0x01', 'tenant.example\n']) {
    const input = { ...opts, domain, audience: 'api', redirectUri: 'https://app.example/callback' };
    await assert.rejects(getAuth0Token(input), OAuth2AuthError);
    assert.throws(() => createAuth0PkceClient(input), Oauth2PkceError);
  }
  assert.equal(calls.length, 0);
});

test('Auth0 uses a canonical tenant and requires an explicit machine audience', async t => {
  const calls = transport(t);
  const input = { ...opts, domain: 'Login.Customer.Example', audience: 'orders' };
  t.after(() => invalidateAuth0Token(input));
  for (const audience of [null, undefined, ' ', 3, ' orders']) {
    await assert.rejects(getAuth0Token({ ...input, audience }), OAuth2AuthError);
  }
  assert.equal(await getAuth0Token({ ...input, domain: input.domain + '/' }), 'token-1');
  assert.equal(await getAuth0Token({ ...input, domain: input.domain.toLowerCase() }), 'token-1');
  const client = createAuth0PkceClient({ ...input, redirectUri: 'https://app.example/callback' });
  await client.refreshToken('fresh');
  assert.deepEqual(calls.map(r => String(r.url)), Array(2).fill('https://login.customer.example/oauth/token'));
  assert.equal(calls[0].form.get('audience'), 'orders');
});

test('PKCE rejects incomplete transactions before submitting credentials', async t => {
  const calls = transport(t);
  const input = { domain: 'tenant.example', clientId: 'fixture', redirectUri: 'https://app.example/cb' };
  for (const redirectUri of ['', 'relative', 'https:relative', 'http://app.example', 'file:///app', 'data:text/html,example',
    'https://app.example/cb#fragment', 'https://user@app.example/']) {
    assert.throws(() => createAuth0PkceClient({ ...input, redirectUri }), Oauth2PkceError);
  }
  for (const redirectUri of ['http://127.0.0.1:1234/cb', 'com.example.app:/cb']) {
    assert.doesNotThrow(() => createAuth0PkceClient({ ...input, redirectUri }));
  }
  const client = createAuth0PkceClient(input);
  const { generatePkceVerifierAndChallenge } = await import('../template/utils/oauth2-pkce-cache.ts');
  const { challenge, verifier } = await generatePkceVerifierAndChallenge();
  assert.throws(() => client.getAuthorizeUrl({ challenge, state: ' ' }), Oauth2PkceError);
  assert.throws(() => client.getAuthorizeUrl({ challenge: 'short', state: 'ok' }), Oauth2PkceError);
  await assert.rejects(client.exchangeCodeForToken('', verifier), Oauth2PkceError);
  await assert.rejects(client.exchangeCodeForToken('code', 'short'), Oauth2PkceError);
  await assert.rejects(client.refreshToken(' '), Oauth2PkceError);
  assert.equal(calls.length, 0);
  const url = new URL(client.getAuthorizeUrl({ challenge, state: 'bound' }));
  assert.equal(url.searchParams.get('state'), 'bound');
  assert.equal(url.searchParams.get('code_challenge'), challenge);
  await client.exchangeCodeForToken('code', verifier);
  assert.equal(calls[0].form.get('code_verifier'), verifier);
});

test('Auth0 accepts DNS limits and rejects overlong tenant names', () => {
  const name = ['a'.repeat(63), 'b'.repeat(63), 'c'.repeat(63), 'd'.repeat(61)].join('.');
  assert.equal(auth0Domain(name), name);
  assert.equal(auth0Domain(name + 'd'), undefined);
  assert.equal(auth0Domain('Login.Customer.Example'), 'login.customer.example');
});

test('malformed bearer responses are rejected before reuse and a later valid token succeeds', async t => {
  const cache = createOAuth2ClientCredentialsCache(opts);
  const pkce = createAuth0PkceClient({ domain: 'issuer.example', clientId: 'app', redirectUri: 'https://app.example/callback' });
  let value;
  const fetch = t.mock.method(globalThis, 'fetch', async () => response(value));
  const invalid = ['private-marker:bad', 'a\u0000b', 'a,b', 'a=b', '===', 'ü'];
  for (value of invalid) {
    await assert.rejects(cache.getToken(), OAuth2AuthError);
    await assert.rejects(pkce.refreshToken('refresh'), Oauth2PkceError);
  }
  value = 'test._~+/a-b==';
  assert.equal(await cache.getToken(), value);
  assert.equal(await cache.getToken(), value);
  assert.equal((await pkce.refreshToken('refresh')).access_token, value);
  assert.equal(fetch.mock.calls.length, 2 * invalid.length + 2);
});
