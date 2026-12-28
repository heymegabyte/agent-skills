#!/usr/bin/env node
// Static plugin diagnostics. Never execute commands from settings or manifests.
import { execFileSync } from 'node:child_process';
import { accessSync, constants, existsSync, lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
const hydrationModules = await import('./lib/hydration-modules.mjs').then(m => m.hydrationModules).catch(() => []);

const root = resolve(import.meta.dirname, '..');
const user = join(homedir(), '.claude');
const state = resolve(process.env.AGENT_SKILLS_STATE_ROOT || user);
const day = 86400000;
const checks = [];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function parseEvidence(text) {
  // Validate the grammar first. JSON.parse alone silently retains the last duplicate field.
  const value = JSON.parse(text, (_, item) => {
    if (typeof item === 'number' && !Number.isFinite(item)) throw new Error('Nonfinite number');
    return item;
  });
  const objects = [];
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
    if (token === '{') objects.push(new Set());
    else if (token === '}') objects.pop();
    else if (token.endsWith(':')) {
      const name = JSON.parse(token.slice(0, -1));
      const fields = objects.at(-1);
      if (fields.has(name)) throw new Error('Duplicate field');
      fields.add(name);
    }
  }
  return value;
}
const read = path => parseEvidence(new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path)));
const result = (pass, detail) => ({ pass, detail });

function check(name, probe, failure) {
  try {
    checks.push({ name, ...probe() });
  } catch {
    checks.push({ name, pass: false, detail: failure });
  }
}

function run(executable, args, env = process.env) {
  return execFileSync(executable, args, {
    cwd: root, env, encoding: 'utf8', timeout: 10000, maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function accessible(path, mode) {
  try {
    accessSync(path, mode);
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function hookWiring() {
  const { hooks } = read(join(root, 'hooks/hooks.json'));
  const targets = {
    UserPromptSubmit: ['node', 'bin/prompt-hydration-hook.mjs'],
    SessionStart: ['bash', 'hooks/openspec-ownership-session-start.sh'],
    PreCompact: ['bash', 'hooks/openspec-ownership-precompact.sh'],
  };
  const failures = [];
  if (!hydrationModules.includes('prompt-hydrator.ts')) failures.push('lib/hydration-modules.mjs');
  for (const [event, [exe, script]] of Object.entries(targets)) {
    const groups = hooks?.[event];
    const handlers = groups?.[0]?.hooks;
    const handler = handlers?.[0];
    const command = exe + ' "${CLAUDE_PLUGIN_ROOT}/' + script + '"';
    const available = (process.env.PATH || '').split(delimiter).some(dir =>
      dir && accessible(join(dir, exe), constants.X_OK));
    if (!Array.isArray(groups) || groups.length !== 1 || !Array.isArray(handlers) || handlers.length !== 1
      || handler?.type !== 'command' || handler.command !== command || 'args' in handler
      || !available || !accessible(join(root, script), constants.R_OK)) failures.push(event);
  }
  for (const file of ['change-ownership.mjs', 'change-ownership.ts', 'lib/plugin-typescript.mjs',
    'emdash-hydrate-prompt.mjs', 'maintenance-recursion.mjs', ...hydrationModules]) {
    if (!accessible(join(root, 'bin', file), constants.R_OK)) failures.push(file);
  }
  return failures.length ? result(false, 'Invalid or missing plugin targets: ' + failures.join(', '))
    : result(true, '3 shipped command hooks present (static check)');
}

function settings() {
  const config = read(join(user, 'settings.json'));
  if (!record(config) || ('disableAllHooks' in config && typeof config.disableAllHooks !== 'boolean')
    || ('enabledPlugins' in config && !record(config.enabledPlugins))
    || ('hooks' in config && !record(config.hooks))) return result(false, 'Invalid user settings shape');
  if (config.disableAllHooks) return result(false, 'Hooks disabled in user settings');
  const enabled = config.enabledPlugins?.['claude-skills@claude-skills'];
  if (enabled === false) return result(false, 'Plugin disabled in user settings');
  const groups = Object.values(config.hooks || {});
  for (const list of groups) {
    if (!Array.isArray(list) || !list.length || !list.every(group =>
      Array.isArray(group?.hooks) && group.hooks.length && group.hooks.every(handler =>
        record(handler) && typeof handler.type === 'string' && handler.type.trim()
        && (handler.type !== 'command' || (typeof handler.command === 'string' && handler.command.trim()))))) {
      return result(false, 'Malformed user hook group');
    }
  }
  if (enabled !== true && !groups.length) return result(false, 'No user hook groups or explicit plugin enablement');
  return result(true, 'User settings shape checked only. Runtime activation unverified');
}

function freshness(timestamp, label) {
  const age = Date.now() - timestamp;
  if (!Number.isFinite(age) || age < 0) return result(false, 'Invalid or future ' + label);
  return result(age < 7 * day, Math.floor(age / day) + 'd since ' + label);
}

function update() {
  const receipt = read(join(user, '.last-update-result.json'));
  if (!record(receipt)) return result(false, 'Invalid update receipt');
  const successful = new Set(['success', 'succeeded', 'ok', 'updated', 'installed', 'up_to_date', 'already_up_to_date']);
  for (const key of ['success', 'ok']) {
    if (Object.hasOwn(receipt, key) && receipt[key] !== true) return result(false, 'Last update unsuccessful');
  }
  for (const key of ['status', 'outcome']) {
    if (Object.hasOwn(receipt, key)
      && (typeof receipt[key] !== 'string' || !successful.has(receipt[key].toLowerCase()))) {
      return result(false, 'Last update unsuccessful');
    }
  }
  if (receipt.error || receipt.error_code || receipt.errorCode) return result(false, 'Last update failed');
  const times = ['timestamp', 'updatedAt'].filter(key => Object.hasOwn(receipt, key)).map(key => receipt[key]);
  if (!times.length || times.some(value =>
    typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)
    || !Number.isFinite(Date.parse(value)) || new Date(value.slice(0, 10)).toISOString().slice(0, 10) !== value.slice(0, 10)
    || Date.parse(value) !== Date.parse(times[0]))) {
    return result(false, 'Missing or inconsistent update timestamp');
  }
  return freshness(Date.parse(times[0]), 'plugin update');
}

function entries(dir) {
  try {
    const stat = lstatSync(dir);
    if (stat.isSymbolicLink()) return [];
    return readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function bytes(dir) {
  let total = 0;
  for (const item of entries(dir)) {
    const path = join(dir, item.name);
    if (item.isDirectory()) total += bytes(path);
    if (item.isFile()) total += lstatSync(path).size;
  }
  return total;
}

function usage() {
  const projects = entries(join(state, 'projects')).filter(entry => entry.isDirectory()).length;
  return result(true, bytes(join(user, 'cache')) + ' cache bytes, ' + bytes(join(root, 'hook-logs'))
    + ' log bytes, ' + projects + ' project directories');
}

function index() {
  let snapshot;
  try {
    snapshot = parseEvidence(run('python3', ['-B', join(root, 'bin/skill-router.py'), 'check-index'], {
      ...process.env, AGENT_SKILLS_STATE_ROOT: state, AGENT_SKILLS_ROOT: resolve(process.env.AGENT_SKILLS_ROOT || root),
    }));
  } catch (error) {
    const reason = parseEvidence(error.stdout).error;
    if (['index integrity', 'index source mismatch', 'index row mismatch'].includes(reason)) {
      return result(false, reason + '. Run python3 bin/skill-router.py sync-metadata from the intended source');
    }
    throw error;
  }
  if (!Number.isSafeInteger(snapshot.entries) || snapshot.entries < 1 || !Number.isSafeInteger(snapshot.syncedAt)) {
    return result(false, 'Invalid index report');
  }
  return freshness(snapshot.syncedAt * 1000, 'metadata sync for ' + snapshot.entries + ' entries');
}

function crosslinks() {
  const { summary, broken } = parseEvidence(run(process.execPath, [join(root, 'bin/audit-crosslinks.mjs'), '--json']));
  if (!Number.isSafeInteger(summary.filesScanned) || summary.filesScanned < 1
    || !Array.isArray(broken) || summary.brokenCount !== broken.length) return result(false, 'Invalid crosslink report');
  return result(!broken.length, broken.length + ' broken links in ' + summary.filesScanned + ' files');
}

function gitStatus() {
  if (!existsSync(join(root, '.git'))) return { pass: null, applicable: false, detail: 'Package is not a Git checkout' };
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete env[key];
  const changes = run('git', ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all'], env);
  return result(!changes, changes ? (changes.split('\0').length - 1) + ' changed paths' : 'clean');
}

function main() {
  let flags;
  try {
    flags = parseArgs({ options: { json: { type: 'boolean' }, quiet: { type: 'boolean' } } }).values;
  } catch {
    console.error('Usage: node bin/doctor.mjs [--json] [--quiet]');
    return 2;
  }
  check('Hook wiring', hookWiring, 'Plugin hook manifest unavailable or invalid');
  check('Update status', update, 'Missing or invalid update receipt');
  check('Disk usage', usage, 'Cannot measure local files');
  check('Skills.db', index, 'Index unavailable or inconsistent. Check Python and run skill-router.py sync-metadata');
  check('Settings integrity', settings, 'Missing or invalid user settings.json');
  check('Crosslinks', crosslinks, 'Crosslink audit unavailable');
  check('Git status', gitStatus, 'Cannot read plugin checkout status');
  const passed = checks.filter(c => c.pass).length;
  const skipped = checks.filter(c => c.applicable === false).length;
  const ok = passed + skipped === checks.length;
  if (flags.json) console.log(JSON.stringify({ ok, passed, skipped, total: checks.length, checks }));
  else if (!flags.quiet) {
    for (const c of checks) console.log((c.applicable === false ? 'N/A' : c.pass ? 'PASS' : 'FAIL') + ' ' + c.name + ' — ' + c.detail);
    console.log((ok ? 'PASS' : 'FAIL') + ' ' + passed + '/' + (checks.length - skipped) + ' applicable checks passed, ' + skipped + ' skipped');
  }
  return ok ? 0 : 1;
}

process.exitCode = main();
