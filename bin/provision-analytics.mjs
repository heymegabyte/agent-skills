import { spawnSync } from 'node:child_process';
import {
  lstatSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  mkdtempSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';

class ProvisionError extends Error {}
function requireValue(value, message = 'Invalid provider response') {
  if (!value) throw new ProvisionError(message);
  return value;
}
function text(value, pattern = /^[a-zA-Z0-9_-]+$/) {
  requireValue(typeof value === 'string' && pattern.test(value));
  return value;
}
const numeric = (value) => text(value, /^\d+$/);
const list = (value) => {
  requireValue(Array.isArray(value));
  return value;
};
function unique(rows, predicate, description) {
  const result = rows.filter(predicate);
  requireValue(result.length < 2, 'Ambiguous ' + description);
  return result[0];
}

function client(request, token, label) {
  return async (url, method = 'GET', body, allowMissing = false) => {
    const response = await request(url, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (allowMissing && response.status === 404) return undefined;
    requireValue(response.ok, label + ' ' + method + ' failed with HTTP ' + response.status);
    const data = await response.json();
    requireValue(data && typeof data === 'object' && !data.error, label + ' returned invalid data');
    return data;
  };
}
async function googlePages(api, url, key) {
  const rows = [],
    seen = new Set();
  const page = new URL(url);
  for (;;) {
    const data = await api(page.href);
    requireValue(
      !Array.isArray(data) &&
        (Object.hasOwn(data, key) || Object.keys(data).every((k) => k === 'nextPageToken')),
    );
    rows.push(...list(data[key] === undefined ? [] : data[key]));
    if (data.nextPageToken === undefined || data.nextPageToken === '') return rows;
    const cursor = data.nextPageToken;
    requireValue(
      typeof cursor === 'string' && !seen.has(cursor) && seen.size < 1000,
      'Invalid pagination',
    );
    seen.add(cursor);
    page.searchParams.set('pageToken', cursor);
  }
}
function account(ids, env, key) {
  const selected = env[key] || (ids.length === 1 ? ids[0] : undefined);
  requireValue(selected && ids.includes(selected), 'Select an accessible account with ' + key);
  return selected;
}
async function googleResources(api, env, domain) {
  const ga = 'https://analyticsadmin.googleapis.com/v1beta';
  const gtm = 'https://tagmanager.googleapis.com/tagmanager/v2';
  const ids = (await googlePages(api, ga + '/accounts', 'accounts')).map((a) =>
    text(a.name, /^accounts\/\d+$/).slice(9),
  );
  const id = account(ids, env, 'GA4_ACCOUNT_ID');
  const parent = 'accounts/' + id;
  const properties = await googlePages(
    api,
    ga + '/properties?filter=parent:' + parent,
    'properties',
  );
  let property = unique(properties, (p) => text(p.displayName, /^.+$/) === domain, 'GA4 property');
  const created = !property;
  if (created)
    property = await api(ga + '/properties', 'POST', {
      parent,
      displayName: domain,
      timeZone: env.GA4_TIMEZONE || 'America/New_York',
      currencyCode: env.GA4_CURRENCY || 'USD',
    });
  requireValue(property.displayName === domain && (!property.parent || property.parent === parent));
  const name = text(property.name, /^properties\/\d+$/);
  const base = ga + '/' + name;
  if (created)
    await api(base + '/dataRetentionSettings?updateMask=eventDataRetention', 'PATCH', {
      eventDataRetention: 'FOURTEEN_MONTHS',
    });
  const streams = base + '/dataStreams';
  const uri = 'https://' + domain;
  const match = (s) =>
    text(s.type) === 'WEB_DATA_STREAM' &&
    [uri, uri + '/'].includes(text(s.webStreamData?.defaultUri, /^.+$/));
  let stream = unique(await googlePages(api, streams, 'dataStreams'), match, 'GA4 stream');
  if (!stream)
    stream = await api(streams, 'POST', {
      displayName: 'Web — ' + domain,
      type: 'WEB_DATA_STREAM',
      webStreamData: { defaultUri: uri },
    });
  requireValue(match(stream));
  const measurement = text(stream.webStreamData.measurementId, /^G-[A-Z0-9]+$/);
  const gtmIds = (await googlePages(api, gtm + '/accounts', 'account')).map((a) =>
    numeric(a.accountId),
  );
  const gtmId = account(gtmIds, env, 'GTM_ACCOUNT_ID');
  const containers = gtm + '/accounts/' + gtmId + '/containers';
  let container = unique(
    await googlePages(api, containers, 'container'),
    (c) => text(c.name, /^.+$/) === domain,
    'GTM container',
  );
  if (!container)
    container = await api(containers, 'POST', {
      name: domain,
      domainName: [domain],
      usageContext: ['web'],
    });
  requireValue(
    container.name === domain && (!container.accountId || container.accountId === gtmId),
  );
  if (container.usageContext) requireValue(list(container.usageContext).includes('web'));
  return {
    VITE_GA4_ID: measurement,
    GA4_PROPERTY_ID: name.slice(11),
    VITE_GTM_ID: text(container.publicId, /^GTM-[A-Z0-9]+$/),
    GTM_CONTAINER_ID: numeric(container.containerId),
  };
}

async function posthogResources(api, env, domain) {
  const host = text(
    env.POSTHOG_HOST || 'https://us.posthog.com',
    /^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?\/?$/,
  ).replace(/\/$/, '');
  const org = await api(host + '/api/organizations/@current/');
  const endpoint = new URL(host + '/api/organizations/' + text(org.id) + '/projects/');
  const seen = new Set(),
    rows = [];
  let page = endpoint;
  while (page) {
    requireValue(
      page.origin === endpoint.origin &&
        page.pathname === endpoint.pathname &&
        !page.username &&
        !page.password &&
        !page.hash &&
        !seen.has(page.href) &&
        seen.size < 1000,
      'Invalid PostHog pagination',
    );
    seen.add(page.href);
    const data = await api(page.href);
    rows.push(...list(data.results));
    if (data.next == null) break;
    page = new URL(text(data.next, /^.+$/), page);
  }
  let project = unique(rows, (p) => text(p.name, /^.+$/) === domain, 'PostHog project');
  if (!project) project = await api(endpoint.href, 'POST', { name: domain });
  requireValue(project.name === domain);
  return {
    VITE_POSTHOG_KEY: text(project.api_token, /^phc_[A-Za-z0-9_-]+$/),
    VITE_POSTHOG_HOST: host,
  };
}

async function sentryResources(api, env, slug, domain) {
  const root = 'https://sentry.io/api/0';
  const org = text(env.SENTRY_ORG || 'megabyte-labs');
  const team = text(env.SENTRY_TEAM || 'megabyte-labs');
  const endpoint = root + '/projects/' + org + '/' + slug + '/';
  let project = await api(endpoint, 'GET', undefined, true);
  if (!project)
    project = await api(root + '/teams/' + org + '/' + team + '/projects/', 'POST', {
      name: domain,
      slug,
      platform: 'javascript-cloudflare-workers',
    });
  requireValue(project.slug === slug);
  const key = list(await api(endpoint + 'keys/')).find((k) => k.isActive === true);
  const dsn = text(key?.dsn?.public, /^https:\/\/[a-zA-Z0-9_-]+@[a-zA-Z0-9.-]+(?::\d+)?\/\d+$/);
  return { SENTRY_DSN: dsn, VITE_SENTRY_DSN: dsn };
}

function localUpdate(file, values) {
  const info = lstatSync(file);
  requireValue(info.isFile() && info.nlink === 1, 'LOCAL_ENV must be a regular unlinked file');
  const original = readFileSync(file, 'utf8');
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  const pending = new Map(Object.entries(values));
  const lines = original.split(/\r?\n/).map((line) => {
    const key = line.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=/)?.[1];
    const quoted = line.match(/^\s*(?:export\s+)?[\w.-]+\s*=\s*(["'\x60])(.*)$/);
    if (quoted) {
      const [, quote, rest] = quoted;
      let closed = false;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '\\') i++;
        else if (rest[i] === quote) {
          closed = true;
          break;
        }
      }
      requireValue(closed, 'Multiline or unclosed LOCAL_ENV value');
    }
    if (!Object.hasOwn(values, key)) return line;
    requireValue(pending.delete(key), 'Duplicate analytics assignment in LOCAL_ENV');
    return key + '=' + values[key];
  });
  if (lines.at(-1) === '') lines.pop();
  for (const [key, value] of pending) lines.push(key + '=' + value);
  const next = lines.join(newline) + newline;
  return () => {
    requireValue(
      readFileSync(file, 'utf8') === original && lstatSync(file).ino === info.ino,
      'LOCAL_ENV changed',
    );
    if (next === original) return;
    const temp = file + '.' + randomUUID();
    writeFileSync(temp, next, { flag: 'wx', mode: 0o600 });
    try {
      renameSync(temp, file);
    } catch (error) {
      unlinkSync(temp);
      throw error;
    }
  };
}

function command(program, args, input) {
  const env = { ...process.env };
  delete env.POSTHOG_PERSONAL_API_KEY;
  delete env.SENTRY_AUTH_TOKEN;
  const result = spawnSync(program, args, {
    env,
    input,
    encoding: 'utf8',
    timeout: 30000,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : undefined;
}
function credentials(env, run) {
  return {
    google: run('gcloud', ['auth', 'application-default', 'print-access-token']),
    posthog: env.POSTHOG_PERSONAL_API_KEY || run('get-secret', ['POSTHOG_PERSONAL_API_KEY']),
    sentry: env.SENTRY_AUTH_TOKEN || run('get-secret', ['SENTRY_AUTH_TOKEN']),
  };
}
export async function provision(args, options = {}) {
  const { env = process.env, request = fetch, command: run = command } = options;
  const [slug, domain, worker = slug] = args;
  requireValue(
    args.length >= 2 && args.length <= 3,
    'Usage: provision-analytics.sh <slug> <domain> [worker]',
  );
  text(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  text(worker, /^[A-Za-z0-9][A-Za-z0-9_-]*$/);
  text(
    domain,
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/,
  );
  if (env.LOCAL_ENV) requireValue(lstatSync(env.LOCAL_ENV).isFile(), 'Invalid LOCAL_ENV');
  const tokens = options.tokens ?? credentials(env, run);
  requireValue(
    env.WRANGLER_PUSH !== '1' || tokens.sentry,
    'Sentry credentials required for WRANGLER_PUSH',
  );
  const values = {};
  if (tokens.google)
    Object.assign(
      values,
      await googleResources(client(request, tokens.google, 'Google'), env, domain),
    );
  if (tokens.posthog)
    Object.assign(
      values,
      await posthogResources(client(request, tokens.posthog, 'PostHog'), env, domain),
    );
  if (tokens.sentry)
    Object.assign(
      values,
      await sentryResources(client(request, tokens.sentry, 'Sentry'), env, slug, domain),
    );
  requireValue(Object.keys(values).length, 'No analytics credentials available');
  const update = env.LOCAL_ENV ? localUpdate(env.LOCAL_ENV, values) : undefined;
  if (env.WRANGLER_PUSH === '1')
    requireValue(
      run(
        'npx',
        ['--no-install', 'wrangler', 'secret', 'put', 'SENTRY_DSN', '--name', worker],
        values.SENTRY_DSN,
      ) !== undefined,
      'Wrangler secret push failed',
    );
  update?.();
  return Object.entries(values)
    .map(([key, value]) => key + '=' + value + '\n')
    .join('');
}

if (import.meta.main) {
  try {
    const output = await provision(process.argv.slice(2));
    for (const [key, label] of [
      ['VITE_GA4_ID', 'GA4 and GTM'],
      ['VITE_POSTHOG_KEY', 'PostHog'],
      ['SENTRY_DSN', 'Sentry'],
    ]) {
      if (!output.includes(key + '='))
        console.error('[analytics] No credentials for ' + label + ' — skipped');
    }
    const file = join(mkdtempSync(join(tmpdir(), 'provision-analytics-')), 'analytics.env');
    writeFileSync(file, output, { mode: 0o600, flag: 'wx' });
    process.stderr.write('[analytics] Output: ' + file + '\n');
    process.stdout.write(output);
  } catch (error) {
    console.error(
      error instanceof ProvisionError ? error.message : 'Analytics provisioning failed',
    );
    process.exitCode = 1;
  }
}
