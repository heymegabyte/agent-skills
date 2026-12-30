#!/usr/bin/env node
/** Validate candidate descriptions or audit a full visible company inventory.
 * Only explicitly reviewed missing descriptions are eligible for backfill.
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';
import { validateDescription } from './paperclip-items.mjs';

const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const requireThat = (condition, message) => {
  if (!condition) throw new Error(message);
};

function client(env, transport) {
  const base = new URL(env.PAPERCLIP_API_URL);
  requireThat(base.protocol === 'https:' && !base.username && !base.password &&
    !base.search && !base.hash && /^\/(api\/?)?$/.test(base.pathname), 'Expected an HTTPS Paperclip API base');
  requireThat(env.PAPERCLIP_API_KEY, 'Missing Paperclip API credential');
  const headers = { Authorization: 'Bearer ' + env.PAPERCLIP_API_KEY, Accept: 'application/json' };
  if (env.PAPERCLIP_RUN_ID) headers['X-Paperclip-Run-Id'] = env.PAPERCLIP_RUN_ID;
  return async (path, payload) => {
    const result = await transport(base.origin + '/api' + path, {
      method: payload ? 'PATCH' : 'GET',
      redirect: 'error',
      headers: payload ? { ...headers, 'Content-Type': 'application/json' } : headers,
      body: payload && JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    requireThat(result.ok && result.headers.get('content-type')?.includes('application/json'),
      'Paperclip did not return JSON success (HTTP ' + result.status + ')');
    return { body: await result.json(), headers: result.headers };
  };
}

async function inventory(request, companyId) {
  const rows = [];
  for (let page = 0; page < 10000; page++) {
    const query = new URLSearchParams({
      limit: '100', offset: String(rows.length), sortField: 'created', sortDir: 'asc',
      includeRoutineExecutions: 'true', includeAgentCreatedTasks: 'true',
    });
    const { body, headers } = await request('/companies/' + companyId + '/issues?' + query);
    requireThat(Array.isArray(body), 'Invalid Paperclip issue list');
    rows.push(...body);
    const more = headers.get('X-Paperclip-Has-More');
    if (more === 'false') return rows;
    requireThat(more === 'true' && body.length &&
      headers.get('X-Paperclip-Next-Offset') === String(rows.length), 'Incomplete Paperclip pagination');
  }
  throw new Error('Exceeded Paperclip page limit');
}

function unchanged(original, row) {
  return ['companyId', 'projectId', 'id', 'status', 'parentId', 'assigneeAgentId', 'assigneeUserId', 'title']
    .every(key => original[key] === row?.[key]);
}

export async function audit(config, { issues, apply = false, env = process.env, transport = fetch } = {}) {
  const { companyId, projects, repairs = {} } = config;
  requireThat(id(companyId) && record(projects) && record(repairs), 'Invalid Paperclip scope');
  requireThat(!apply || (issues === undefined && Object.keys(repairs).length), 'Apply requires a live reviewed map');
  const request = issues === undefined ? client(env, transport) : null;
  const rows = request ? await inventory(request, companyId) : issues;
  requireThat(Array.isArray(rows), 'Expected an issue array');
  const results = [];
  const seen = new Set();
  const pending = [];
  for (const row of rows) {
    requireThat(id(row?.id) && row.companyId === companyId && !seen.has(row.id),
      'Invalid, duplicate or cross-company issue');
    seen.add(row.id);
    const repositories = id(row.projectId) && Object.hasOwn(projects, row.projectId)
      ? projects[row.projectId] : null;
    const historical = ['done', 'cancelled', 'canceled', 'dead_lettered'].includes(row.status);
    const validate = desc => validateDescription(desc, repositories, historical);
    const outcome = record(repositories)
      ? validate(row.description) : { error: 'unmapped-project' };
    const report = { id: row.id, state: outcome.error ?? 'linked', count: outcome.count ?? 0 };
    results.push(report);
    if (!Object.hasOwn(repairs, row.id)) continue;
    const repair = repairs[row.id];
    requireThat(repair?.projectId === row.projectId && Array.isArray(repair.refs) && repair.refs.length &&
      repair.refs.every(ref => typeof ref === 'string' && /^\[openspec:[^\s\[\]]+\]$/.test(ref)) &&
      validate(repair.refs.join('\n')).count === repair.refs.length,
    'Invalid reviewed mapping for ' + row.id);
    const original = row.description ?? '';
    // A confirmed repeat is a no-op even though the previous PATCH advanced updatedAt.
    if (!outcome.error && repair.refs.every(ref => original.split(/\r?\n/).includes(ref))) continue;
    requireThat(outcome.error === 'missing' && typeof row.updatedAt === 'string' &&
      row.updatedAt === repair.updatedAt && Number.isFinite(Date.parse(row.updatedAt)),
    'Changed or conflicting issue ' + row.id);
    const description = original + (original ? '\n\n' : '') + repair.refs.join('\n');
    requireThat(validate(description).count === repair.refs.length,
      'Cannot safely append references to ' + row.id);
    report.state = 'would-link';
    pending.push({ row, description, report, validate });
  }
  requireThat(Object.keys(repairs).every(key => seen.has(key)), 'Reviewed issue missing from inventory');

  if (apply) for (const { row, description, report, validate } of pending) {
    const path = '/issues/' + row.id;
    const current = (await request(path)).body;
    requireThat(unchanged(row, current) && current.updatedAt === row.updatedAt &&
      current.description === row.description && !current.checkoutRunId && !current.executionRunId &&
      !current.archivedAt && !current.hiddenAt && current.status && current.status !== 'in_progress' &&
      !validate(description).error, 'Changed or active issue ' + row.id);
    try {
      const response = (await request(path, { description })).body;
      const observed = (await request(path)).body;
      requireThat(response.id === row.id && unchanged(current, observed) &&
        observed.description === description, 'Write mismatch');
      report.state = 'repaired';
      report.count = validate(observed.description).count;
    } catch {
      throw new Error('Unconfirmed update for ' + row.id + '. Read back before any retry.');
    }
  }
  return {
    source: request ? 'visible-company' : 'supplied-issues',
    total: results.length,
    unresolved: results.filter(row => !row.count).length,
    results,
  };
}

if (isCliEntrypoint(import.meta)) {
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  try {
    const { values } = parseArgs({ options: {
      config: { type: 'string' }, issues: { type: 'string' }, apply: { type: 'boolean' },
    } });
    requireThat(values.config, 'Provide --config <private.json> [--issues <array.json> | --apply]');
    const report = await audit(read(values.config), {
      issues: values.issues && read(values.issues), apply: values.apply,
    });
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.unresolved || !report.total ? 1 : 0;
  } catch (error) {
    // Never echo the JSON parser's input excerpt, headers, URL or upstream body.
    console.error(error.constructor === Error && !('code' in error) ? error.message : 'Invalid input or unavailable Paperclip API');
    process.exitCode = 2;
  }
}
