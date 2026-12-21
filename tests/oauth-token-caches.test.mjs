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
