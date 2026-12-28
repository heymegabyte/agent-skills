import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { provision } from '../bin/provision-analytics.mjs';

const args = ['demo', 'demo.example'];
const google = { google: 'test-google' };
const posthog = { posthog: 'test-personal' };
const sentry = { sentry: 'test-sentry' };
const org = { id: 'org1' };
const project = { name: args[1], api_token: 'phc_target' };
const accounts = { accounts: [{ name: 'accounts/1' }] };
const property = { name: 'properties/7', displayName: args[1] };
const stream = {
  type: 'WEB_DATA_STREAM',
  webStreamData: { defaultUri: 'https://demo.example', measurementId: 'G-AB12' },
};
const container = { name: args[1], containerId: '8', publicId: 'GTM-XYZ' };
const dsn = 'https://abc123@o1.ingest.sentry.io/99';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'provision-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const calls = [];
  const run = (
    tokens,
    queue,
    env = {},
    command = () => {
      throw Error('unexpected command');
    },
  ) =>
    provision(args, {
      env: { TMPDIR: root, ...env },
      tokens,
      command,
      request: async (url, options) => {
        calls.push([String(url), options]);
        assert.equal(options.redirect, 'error');
        assert.equal(
          options.headers.Authorization,
          'Bearer ' +
            (String(url).includes('googleapis')
              ? google.google
              : String(url).includes('posthog')
                ? posthog.posthog
                : sentry.sentry),
        );
        assert.ok(queue.length, 'unexpected request');
        const item = queue.shift();
        return typeof item === 'number'
          ? new Response('private response', { status: item })
          : Response.json(item);
      },
    });
  return { root, calls, run };
}

test('second pages and explicit accounts reuse the correct Google resources', async (t) => {
  const { run, calls } = fixture(t);
  const result = await run(
    google,
    [
      { ...accounts, nextPageToken: 'a&b' },
      { accounts: [{ name: 'accounts/2' }] },
      { nextPageToken: 'p' },
      { properties: [property] },
      { dataStreams: [stream] },
      { account: [{ accountId: '4' }] },
      { container: [container] },
    ],
    { GA4_ACCOUNT_ID: '2' },
  );
  assert.match(calls[1][0], /pageToken=a%26b/);
  assert.equal(new URL(calls[2][0]).searchParams.get('filter'), 'parent:accounts/2');
  assert.ok(calls.every(([, o]) => o.method === 'GET'));
  assert.match(result, /VITE_GA4_ID=G-AB12/);
  assert.match(result, /GTM_CONTAINER_ID=8/);
});

test('ambiguous accounts, failed reads and repeated cursors never trigger creation', async (t) => {
  for (const queue of [
    [{ accounts: [{ name: 'accounts/1' }, { name: 'accounts/2' }] }],
    [accounts, 403],
    [accounts, { message: 'unavailable' }],
    [accounts, { properties: {} }],
    [accounts, { nextPageToken: 'x' }, { nextPageToken: 'x' }],
    [accounts, { properties: [property, property] }],
  ]) {
    const { run, calls } = fixture(t);
    await assert.rejects(run(google, queue));
    assert.ok(calls.every(([, o]) => o.method === 'GET'));
  }
});

test('PostHog follows only same-project list pages and never substitutes the first project', async (t) => {
  const { run, calls } = fixture(t);
  const other = { name: 'other', api_token: 'phc_wrong' };
  const page = {
    results: [other],
    next: 'https://us.posthog.com/api/organizations/org1/projects/?offset=1',
  };
  const result = await run(posthog, [org, page, { results: [project] }]);
  assert.match(result, /VITE_POSTHOG_KEY=phc_target/);
  assert.doesNotMatch(result, /wrong|personal/);
  assert.equal(calls.length, 3);
  for (const next of ['https://other.example/', '/api/organizations/another/projects/']) {
    const f = fixture(t);
    await assert.rejects(f.run(posthog, [org, { ...page, next }]));
    assert.equal(f.calls.length, 2);
  }
  await assert.rejects(run(posthog, [org, { results: [other] }, 403]), /403/);
  await assert.rejects(run(posthog, [org, { results: [] }, other]));
  await assert.rejects(
    run(posthog, [org, { results: [{ ...project, api_token: 'phc_x\nOTHER=1' }] }]),
  );
});

test('Sentry creates only on project absence and selects an active public key', async (t) => {
  const { run, calls } = fixture(t);
  const result = await run(sentry, [
    404,
    { slug: 'demo' },
    [
      { isActive: false, dsn: { public: 'wrong' } },
      { isActive: true, dsn: { public: dsn } },
    ],
  ]);
  assert.match(result, /SENTRY_DSN=https:/);
  assert.equal(calls[1][1].method, 'POST');
  for (const queue of [
    [403],
    [{ slug: 'demo' }, 404],
    [{ slug: 'other' }],
    [{ slug: 'demo' }, []],
  ]) {
    const f = fixture(t);
    await assert.rejects(f.run(sentry, queue));
    assert.ok(f.calls.every(([, o]) => o.method === 'GET'));
  }
});

test('creation uses scoped resources and explicit JSON with no retry after denial', async (t) => {
  const { run, calls } = fixture(t);
  const result = await run({ ...google, ...posthog }, [
    accounts,
    {},
    property,
    { eventDataRetention: 'FOURTEEN_MONTHS' },
    {},
    stream,
    { account: [{ accountId: '3' }] },
    {},
    container,
    org,
    { results: [] },
    project,
  ]);
  assert.match(result, /GA4_PROPERTY_ID=7\n/);
  const writes = calls.filter(([, o]) => o.method !== 'GET');
  assert.deepEqual(
    writes.map(([, o]) => o.method),
    ['POST', 'PATCH', 'POST', 'POST', 'POST'],
  );
  assert.equal(JSON.parse(writes[0][1].body).parent, 'accounts/1');
  assert.equal(JSON.parse(writes[2][1].body).webStreamData.defaultUri, 'https://demo.example');
  assert.match(writes[3][0], /accounts\/3\/containers$/);
  assert.equal(JSON.parse(writes[4][1].body).name, args[1]);
});

test('local writes are private, idempotent and withheld on remote failures', async (t) => {
  const { root, run } = fixture(t);
  const file = join(root, '.env.local');
  const env = { LOCAL_ENV: file };
  const original = 'KEEP=a&b\r\nexport VITE_POSTHOG_KEY=old';
  writeFileSync(file, original);
  await assert.rejects(run(posthog, [org, { results: [] }, 403], env));
  assert.equal(readFileSync(file, 'utf8'), original);
  for (let i = 0; i < 2; i++) {
    await run(posthog, [org, { results: [project] }], env);
    assert.equal(
      readFileSync(file, 'utf8'),
      'KEEP=a&b\r\nVITE_POSTHOG_KEY=phc_target\r\nVITE_POSTHOG_HOST=https://us.posthog.com\r\n',
    );
  }
  assert.equal(statSync(file).mode & 0o777, 0o600);
  const multiline = 'KEEP="a\nVITE_POSTHOG_KEY=x\nb"';
  writeFileSync(file, multiline);
  await assert.rejects(run(posthog, [org, { results: [project] }], env), /Multiline/);
  assert.equal(readFileSync(file, 'utf8'), multiline);
  const link = join(root, 'link');
  symlinkSync(file, link);
  await assert.rejects(run(posthog, [], { LOCAL_ENV: link }), /LOCAL_ENV/);
  writeFileSync(file, 'VITE_POSTHOG_KEY=x\nVITE_POSTHOG_KEY=y');
  await assert.rejects(run(posthog, [org, { results: [project] }], env), /Duplicate/);
});

test('Wrangler uses stdin and failed push leaves local configuration unchanged', async (t) => {
  const { root, run } = fixture(t);
  const file = join(root, '.env');
  writeFileSync(file, 'KEEP=1');
  const env = { LOCAL_ENV: file, WRANGLER_PUSH: '1' };
  for (const success of [false, true]) {
    const pending = run(
      sentry,
      [{ slug: 'demo' }, [{ isActive: true, dsn: { public: dsn } }]],
      env,
      (program, argv, input) => {
        assert.equal(program, 'npx');
        assert.deepEqual(argv, [
          '--no-install',
          'wrangler',
          'secret',
          'put',
          'SENTRY_DSN',
          '--name',
          'demo',
        ]);
        assert.equal(input, dsn);
        return success ? '' : undefined;
      },
    );
    if (!success) {
      await assert.rejects(pending, /Wrangler/);
      assert.equal(readFileSync(file, 'utf8'), 'KEEP=1');
    } else assert.match(await pending, /SENTRY_DSN=/);
  }
});

test('shell entry point emits only validated assignments and unique private artifacts', (t) => {
  const { root } = fixture(t);
  const preload = join(root, 'fixture.mjs');
  writeFileSync(
    preload,
    `globalThis.fetch=async url=>Response.json(url.endsWith('/@current/')?{id:'org1'}:{results:[{name:'demo.example',api_token:'phc_target'}]});`,
  );
  for (const name of ['get-secret', 'gcloud'])
    writeFileSync(join(root, name), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  const launch = (argv) =>
    spawnSync('bash', [join(import.meta.dirname, '../bin/provision-analytics.sh'), ...argv], {
      encoding: 'utf8',
      env: {
        PATH: root + ':' + join(process.execPath, '..') + ':/usr/bin:/bin',
        HOME: root,
        TMPDIR: root,
        NODE_OPTIONS: '--import="' + preload + '"',
        POSTHOG_PERSONAL_API_KEY: 'test-personal',
      },
    });
  const files = new Set();
  for (let i = 0; i < 2; i++) {
    const result = launch(args);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.stdout,
      'VITE_POSTHOG_KEY=phc_target\nVITE_POSTHOG_HOST=https://us.posthog.com\n',
    );
    assert.doesNotMatch(result.stderr, /test-personal|phc_target/);
    const file = result.stderr.match(/Output: (.+)/)[1];
    files.add(file);
    assert.equal(readFileSync(file, 'utf8'), result.stdout);
    assert.equal(statSync(file).mode & 0o777, 0o600);
  }
  assert.equal(files.size, 2);
  const rejected = launch(['../invalid', 'bad domain']);
  assert.equal(rejected.status, 1);
  assert.equal(rejected.stdout, '');
});

test('analytics commands keep administrative credentials out of helper environments', (t) => {
  const { root } = fixture(t);
  const preload = join(root, 'fixture.mjs');
  writeFileSync(
    preload,
    `
    globalThis.fetch = async (url, { headers }) => {
      const sentry = url.startsWith('https://sentry.io/');
      if (headers.Authorization !== 'Bearer ' + (sentry ? 'test-sentry' : 'test-personal')) throw Error();
      if (sentry) return Response.json(url.endsWith('/keys/') ? [{isActive:true,dsn:{public:'${dsn}'}}] : {slug:'demo'});
      return Response.json(url.endsWith('/@current/') ? {id:'org1'} : {results:[{name:'demo.example',api_token:'phc_target'}]});
    };`,
  );
  for (const [name, action] of Object.entries({
    dirname: 'exec /usr/bin/dirname "$@"',
    gcloud: 'exit 1',
    'get-secret': '[ "$1" = SENTRY_AUTH_TOKEN ] && printf test-sentry',
    npx: `[ "$CLOUDFLARE_API_TOKEN" = test-worker ] && [ "$(cat)" = "${dsn}" ]`,
  })) {
    writeFileSync(
      join(root, name),
      `#!/bin/sh
if [ -n "\${POSTHOG_PERSONAL_API_KEY+x}\${SENTRY_AUTH_TOKEN+x}" ]; then
  printf '%s\\n' "${name}" >> "$HOME/leaks"
fi
printf '%s\\n' "${name}" >> "$HOME/calls"
${action}
`,
      { mode: 0o700 },
    );
  }
  for (const direct of [true, false]) {
    for (const file of ['leaks', 'calls']) writeFileSync(join(root, file), '');
    const result = spawnSync(
      'bash',
      [join(import.meta.dirname, '../bin/provision-analytics.sh'), ...args],
      {
        encoding: 'utf8',
        env: {
          PATH: root + ':' + join(process.execPath, '..') + ':/usr/bin:/bin',
          HOME: root,
          TMPDIR: root,
          NODE_OPTIONS: '--import="' + preload + '"',
          POSTHOG_PERSONAL_API_KEY: 'test-personal',
          ...(direct ? { SENTRY_AUTH_TOKEN: 'test-sentry' } : {}),
          CLOUDFLARE_API_TOKEN: 'test-worker',
          WRANGLER_PUSH: '1',
        },
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes('SENTRY_DSN=' + dsn));
    assert.doesNotMatch(result.stdout + result.stderr, /test-(personal|sentry|worker)/);
    assert.equal(readFileSync(join(root, 'leaks'), 'utf8'), '');
    assert.deepEqual(
      readFileSync(join(root, 'calls'), 'utf8').trim().split('\n'),
      direct ? ['gcloud', 'npx'] : ['gcloud', 'get-secret', 'npx'],
    );
  }
});
