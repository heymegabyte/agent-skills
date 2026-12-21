/**
 * @module provisioning
 * @description Cloudflare provisioning tools — the "give my new site real edge
 * resources" half of the one-prompt launch flow.
 *
 * Safety model (deliberate, tested):
 *  1. **Plan first.** Every mutating tool runs as a dry run unless the caller
 *     passes `confirm: true`. The dry run returns the exact argv that *would*
 *     run, so a reviewer can approve a concrete command rather than a promise.
 *  2. **No shell.** Commands are `spawn(bin, argv)` — nothing is ever
 *     interpolated into a shell string, so a slug like `x; rm -rf /` is inert.
 *  3. **Secrets never travel through argv.** `cf_set_worker_secret` reads the
 *     value from a *named* env var and writes it to the child's stdin. The value
 *     is never logged, echoed, or returned; an unset var fails closed.
 *  4. **Config edits are additive.** `cf_attach_binding` refuses to edit when the
 *     binding name already exists, and otherwise appends a TOML array-of-tables
 *     at EOF — a valid TOML position — so no existing content is rewritten.
 */
import { spawn } from 'node:child_process';
import { lstatSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { parse } from 'smol-toml';
import { z } from 'zod';
import { cloudflare } from './config.js';
import type { Runtime } from './http.js';

/** Truncate CLI output so a verbose wrangler log cannot flood context. */
const MAX_OUTPUT = 8_000;

const trim = (value: string): string =>
  value.length > MAX_OUTPUT ? `${value.slice(0, MAX_OUTPUT)}… [truncated]` : value;

/** Result of one child-process invocation. */
export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

/**
 * Run a binary with an argv array. No shell, no interpolation.
 *
 * @param bin  Executable name or absolute path.
 * @param argv Arguments, each already a distinct string.
 * @param opts `stdin` is written then closed; `timeoutMs` kills a wedged child.
 */
export function runCli(
  bin: string,
  argv: string[],
  opts: { env?: NodeJS.ProcessEnv; stdin?: string; timeoutMs?: number } = {},
): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, argv, { env: opts.env, shell: false, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let failed = false;
    const timer = setTimeout(() => {
      failed = true;
      child.kill('SIGKILL');
      child.stdout.destroy();
      child.stderr.destroy();
      child.stdin.destroy();
      resolve({ code: 1, stdout: '', stderr: 'Wrangler timed out. Verify before retrying.' });
    }, opts.timeoutMs ?? 120_000);
    const capture = (text: string, chunk: string) => {
      if (opts.stdin !== undefined || failed) return '';
      if (text.length + chunk.length <= 1_048_576) return text + chunk;
      failed = true;
      child.kill('SIGKILL');
      return '';
    };
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => { stdout = capture(stdout, chunk); });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => { stderr = capture(stderr, chunk); });
    for (const stream of [child.stdin, child.stdout, child.stderr]) {
      stream.on('error', () => { failed = true; });
    }
    child.on('error', () => {
      clearTimeout(timer);
      reject(new Error('Wrangler could not start.'));
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (failed) return resolve({ code: 1, stdout: '', stderr: 'Wrangler IO failed. Verify before retrying.' });
      const token = opts.env?.CLOUDFLARE_API_TOKEN;
      const safe = (text: string) => token ? text.replaceAll(token, '[redacted]') : text;
      resolve({ code: code ?? 1, stdout: safe(stdout), stderr: safe(stderr) });
    });
    child.stdin.end(opts.stdin);
  });
}

function wranglerEnv(rt: Runtime, source?: string) {
  const { apiToken, accountId } = cloudflare(rt.env);
  const env = { ...rt.env };
  delete env.PROJECT_SITES_API_KEY;
  delete env.CF_API_TOKEN;
  delete env.CF_ACCOUNT_ID;
  if (apiToken) env.CLOUDFLARE_API_TOKEN = apiToken;
  if (accountId) env.CLOUDFLARE_ACCOUNT_ID = accountId;
  if (source) delete env[source];
  return env;
}

/** Parse `stdout` as JSON when possible, else `undefined`. */
function parseJson(stdout: string): unknown {
  const text = stdout.trim();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // Wrangler sometimes prefixes a banner line before the JSON payload.
    const start = text.search(/[[{]/);
    if (start > 0) {
      try {
        return JSON.parse(text.slice(start));
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
}

/** Shape a completed CLI run into a tool result. */
function result(tool: string, r: CliResult) {
  if (r.code !== 0) {
    return {
      ok: false as const,
      tool,
      exitCode: r.code,
      error: trim(r.stderr || r.stdout || `exit ${r.code}`),
    };
  }
  return {
    ok: true as const,
    tool,
    exitCode: 0,
    parsed: parseJson(r.stdout),
    output: trim(r.stdout.trim()),
  };
}

/** Dry-run envelope: the exact command that would run. */
function plan(tool: string, bin: string, argv: string[], note: string) {
  return {
    ok: true as const,
    applied: false as const,
    tool,
    plan: { bin, argv },
    note,
  };
}

// ── input schemas ────────────────────────────────────────────────────────────

/** Cloudflare resource names: lowercase, digits, dashes — safe on every surface. */
const resourceName = z
  .string()
  .min(1)
  .max(63)
  .regex(/^[a-z0-9][a-z0-9-]*$/, 'Use lowercase letters, digits, and dashes (no leading dash).');

export const ProvisionD1Input = z.object({
  name: resourceName.describe('D1 database name, e.g. "njsk-db".'),
  confirm: z.boolean().default(false).describe('Actually create the database. Default false = dry run.'),
});
export const ListD1Input = z.object({});

export const ProvisionKvInput = z.object({
  title: resourceName.describe('KV namespace title, e.g. "njsk-cache".'),
  confirm: z.boolean().default(false),
});
export const ListKvInput = z.object({});

export const ProvisionR2Input = z.object({
  name: resourceName.describe('R2 bucket name, e.g. "njsk-assets".'),
  confirm: z.boolean().default(false),
});
export const ListR2Input = z.object({});

export const AttachBindingInput = z.object({
  config_path: z.string().min(1).default('wrangler.toml').describe('Path to the wrangler config to edit.'),
  kind: z.enum(['d1', 'kv', 'r2']).describe('Binding family.'),
  binding: z
    .string()
    .regex(/^[A-Z][A-Z0-9_]*$/, 'Bindings are conventionally UPPER_SNAKE, e.g. DB.')
    .describe('Binding name as referenced in code, e.g. DB.'),
  resource_id: z.string().min(1).describe('D1 database id, KV namespace id, or R2 bucket name.'),
  resource_name: z.string().min(1).optional().describe('Human name recorded alongside the id (D1 only).'),
  confirm: z.boolean().default(false),
});

export const SetWorkerSecretInput = z.object({
  worker: resourceName.describe('Worker script name (wrangler --name).'),
  name: z
    .string()
    .regex(/^[A-Z][A-Z0-9_]*$/, 'Secret names are UPPER_SNAKE, e.g. SESSION_SECRET.')
    .describe('Secret name as it appears in the Worker env.'),
  from_env: z
    .string()
    .min(1)
    .describe('Name of the *local* env var holding the value. The value itself is never sent to the model or argv.'),
  config_path: z.string().min(1).optional().describe('Optional --config path.'),
  confirm: z.boolean().default(false),
});

export type ProvisionD1Input = z.infer<typeof ProvisionD1Input>;
export type ProvisionKvInput = z.infer<typeof ProvisionKvInput>;
export type ProvisionR2Input = z.infer<typeof ProvisionR2Input>;
export type AttachBindingInput = z.infer<typeof AttachBindingInput>;
export type SetWorkerSecretInput = z.infer<typeof SetWorkerSecretInput>;

// ── handlers ─────────────────────────────────────────────────────────────────

/** Create a D1 database. Dry run unless `confirm`. */
export async function provisionD1(rt: Runtime, input: ProvisionD1Input) {
  const { wranglerBin } = cloudflare(rt.env);
  const argv = ['d1', 'create', input.name];
  if (!input.confirm) return plan('cf_provision_d1', wranglerBin, argv, 'Re-call with confirm: true to create.');
  return result('cf_provision_d1', await runCli(wranglerBin, argv, { env: wranglerEnv(rt) }));
}

/** List D1 databases. Read-only. */
export async function listD1Databases(rt: Runtime) {
  const { wranglerBin } = cloudflare(rt.env);
  return result('list_d1_databases', await runCli(wranglerBin, ['d1', 'list', '--json'], { env: wranglerEnv(rt) }));
}

/** Create a KV namespace. Dry run unless `confirm`. */
export async function provisionKv(rt: Runtime, input: ProvisionKvInput) {
  const { wranglerBin } = cloudflare(rt.env);
  const argv = ['kv', 'namespace', 'create', input.title];
  if (!input.confirm) return plan('cf_provision_kv', wranglerBin, argv, 'Re-call with confirm: true to create.');
  return result('cf_provision_kv', await runCli(wranglerBin, argv, { env: wranglerEnv(rt) }));
}

/** List KV namespaces. Read-only. */
export async function listKvNamespaces(rt: Runtime) {
  const { wranglerBin } = cloudflare(rt.env);
  return result('list_kv_namespaces', await runCli(wranglerBin, ['kv', 'namespace', 'list'], { env: wranglerEnv(rt) }));
}

/** Create an R2 bucket. Dry run unless `confirm`. */
export async function provisionR2(rt: Runtime, input: ProvisionR2Input) {
  const { wranglerBin } = cloudflare(rt.env);
  const argv = ['r2', 'bucket', 'create', input.name];
  if (!input.confirm) return plan('cf_provision_r2', wranglerBin, argv, 'Re-call with confirm: true to create.');
  return result('cf_provision_r2', await runCli(wranglerBin, argv, { env: wranglerEnv(rt) }));
}

/** List R2 buckets. Read-only. */
export async function listR2Buckets(rt: Runtime) {
  const { wranglerBin } = cloudflare(rt.env);
  return result('list_r2_buckets', await runCli(wranglerBin, ['r2', 'bucket', 'list'], { env: wranglerEnv(rt) }));
}

/** Render the TOML array-of-tables block for one binding. */
export function renderBindingToml(input: AttachBindingInput): string {
  switch (input.kind) {
    case 'd1':
      return [
        '[[d1_databases]]',
        `binding = ${JSON.stringify(input.binding)}`,
        `database_name = ${JSON.stringify(input.resource_name ?? input.resource_id)}`,
        `database_id = ${JSON.stringify(input.resource_id)}`,
      ].join('\n');
    case 'kv':
      return ['[[kv_namespaces]]', `binding = ${JSON.stringify(input.binding)}`, `id = ${JSON.stringify(input.resource_id)}`].join('\n');
    case 'r2':
      return ['[[r2_buckets]]', `binding = ${JSON.stringify(input.binding)}`, `bucket_name = ${JSON.stringify(input.resource_id)}`].join('\n');
  }
}

const tables = { d1: 'd1_databases', kv: 'kv_namespaces', r2: 'r2_buckets' } as const;

/** Edit only top-level bindings. Recheck the source before replacing it. */
export async function attachBinding(_rt: Runtime, input: AttachBindingInput) {
  const tool = 'cf_attach_binding';
  const refuse = (error: string) => ({ tool, ok: false, applied: false, error, note: error });
  const path = input.config_path;
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 1_048_576) return refuse('Expected a regular config up to 1 MiB.');
    const current = new TextDecoder('utf8', { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
    const config = parse(current);
    const snippet = renderBindingToml(input) + '\n';
    const target = tables[input.kind];
    const expected = parse(snippet)[target];
    if (!Array.isArray(expected) || !expected[0]) return refuse('Invalid binding.');
    const matches: boolean[] = [];
    for (const [key, entries] of Object.entries(config)) {
      if (key === 'env') continue;
      if (key === 'vars' && entries && typeof entries === 'object' && Object.hasOwn(entries, input.binding)) {
        return refuse('Binding already present in vars.');
      }
      if (key === target && !Array.isArray(entries)) return refuse('Invalid binding table.');
      for (const entry of Array.isArray(entries) ? entries : [entries]) {
        if (!entry || typeof entry !== 'object' || !('binding' in entry) || entry.binding !== input.binding) continue;
        matches.push(key === target && Object.entries(expected[0]).every(([field, value]) =>
          Object.hasOwn(entry, field) && Reflect.get(entry, field) === value));
      }
    }
    if (matches.length) {
      if (matches.length !== 1 || !matches[0]) return refuse('Binding already present with conflicting configuration.');
      return { tool, ok: true, applied: false, note: 'Binding already present.', snippet };
    }
    const next = current + (current.endsWith('\n') || !current ? '' : '\n') + '\n' + snippet;
    if (Buffer.byteLength(next) > 1_048_576) return refuse('Updated config exceeds 1 MiB.');
    parse(next);
    if (!input.confirm) return { tool, ok: true, applied: false, plan: { append_to: path, snippet },
      note: 'Re-call with confirm: true to append this block.' };
    const temp = path + '.' + randomUUID();
    writeFileSync(temp, next, { flag: 'wx', mode: stat.mode & 0o777 });
    try {
      const check = lstatSync(path);
      if (check.ino !== stat.ino || check.dev !== stat.dev || readFileSync(path, 'utf8') !== current) {
        return refuse('Config changed during update.');
      }
      renameSync(temp, path);
    } finally {
      rmSync(temp, { force: true });
    }
    return { tool, ok: true, applied: true, config_path: path, appended: snippet };
  } catch {
    return refuse('Unable to validate or update the TOML configuration.');
  }
}

/**
 * Upload a Worker secret.
 *
 * The value comes from `process.env[from_env]` and is piped to the child's
 * stdin. It is never placed in argv, the plan, the result, or a log line.
 */
export async function setWorkerSecret(rt: Runtime, input: SetWorkerSecretInput) {
  const { wranglerBin } = cloudflare(rt.env);
  const value = Object.hasOwn(rt.env, input.from_env) ? rt.env[input.from_env] : undefined;
  if (value === undefined || value === '') {
    return {
      ok: false as const,
      tool: 'cf_set_worker_secret',
      error: `Env var "${input.from_env}" is unset or empty — refusing to upload an empty secret.`,
    };
  }
  const argv = ['secret', 'put', input.name, '--name', input.worker];
  if (input.config_path) argv.push('--config', input.config_path);

  if (!input.confirm) {
    const planned = plan('cf_set_worker_secret', wranglerBin, argv, 'Re-call with confirm: true to upload.');
    return { ...planned, secret_source: input.from_env, secret_bytes: Buffer.byteLength(value) };
  }

  const r = await runCli(wranglerBin, argv, { env: wranglerEnv(rt, input.from_env), stdin: `${value}\n` });
  return result('cf_set_worker_secret', { code: r.code, stdout: '[redacted]', stderr: '[redacted]' });
}
