#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createInterface } from 'node:readline';
import {
  closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readFileSync, realpathSync,
} from 'node:fs';
import { homedir } from 'node:os';

// Never print or persist the rendered prompt. Compare aliases after expansion.
export function catalog(messages) {
  const blocks = messages.filter(m => m.role === 'developer')
    .flatMap(m => Array.isArray(m.content) ? m.content : [])
    .flatMap(v => [...(v.text ?? '').matchAll(/<skills_instructions>([\s\S]*?)<\/skills_instructions>/g)]);
  if (blocks.length !== 1) throw Error('Expected one skill catalog');
  const body = blocks[0][1];
  const aliases = [...body.matchAll(/^- `(r\d+)` = `([^`]+)`/gm)];
  const roots = new Map(aliases.map(m => [m[1], m[2]]));
  if (roots.size !== aliases.length || body.split('### Available skills\n').length !== 2) {
    throw Error('Ambiguous skill listing');
  }
  const entries = [];
  const rows = body.split('### Available skills\n')[1].trim().split('\n');
  for (const row of rows) {
    const short = /^- (\S+) \[(r\d+)\](?:: .+)?$/.exec(row);
    const full = /^- (\S+): (?:.* )?\(file: (.+)\)$/.exec(row);
    if (!short && !full) throw Error('Unsupported skill listing format');
    const name = (short ?? full)[1];
    const path = short ? [short[2], name.split(':').at(-1), 'SKILL.md'].join('/') : full[2];
    const expanded = path.replace(/^(r\d+)\//, (_, id) => {
      if (!roots.has(id)) throw Error('Unknown skill root');
      return roots.get(id) + '/';
    });
    entries.push(JSON.stringify([name, expanded]));
  }
  return { entries: entries.sort(), bytes: Buffer.byteLength(body) };
}

// Read only a designated single-turn chat. Never use paths or commands from the chat to start Codex.
export function orcaSession(events) {
  if (events.filter(e => e.type === 'session_meta').length !== 1) throw Error('Expected one session');
  const meta = events[0]?.payload;
  if (events[0]?.type !== 'session_meta' || meta?.originator !== 'orca_desktop' ||
      ![process.cwd(), realpathSync(process.cwd())].includes(meta.cwd)) {
    throw Error('Expected native Orca chat in current project');
  }
  const messages = events.filter(e => e.type === 'response_item').map(e => e.payload);
  const log = events.filter(e => e.type === 'event_msg').map(e => e.payload);
  const turns = log.filter(e => e.type === 'task_started' || e.type === 'task_complete');
  if (turns.length !== 2 || turns[0].type !== 'task_started' || turns[1].type !== 'task_complete' ||
      !turns[0].turn_id || turns[0].turn_id !== turns[1].turn_id ||
      log.some(e => ['error', 'turn_aborted'].includes(e.type))) throw Error('Expected a single complete turn');
  const warning = log.some(e => ['warning', 'deprecation_notice'].includes(e.type) &&
    /exceeded skills? context budget|skills were not included in the model-visible/i.test(e.message ?? e.summary ?? ''));
  return { ...catalog(messages), warning };
}

function explicitOnly(file) {
  const yaml = join(dirname(file), 'agents/openai.yaml');
  if (!existsSync(yaml)) return false;
  const value = Bun.YAML.parse(readFileSync(yaml, 'utf8'))?.policy?.allow_implicit_invocation;
  if (value !== undefined && typeof value !== 'boolean') throw Error('Invalid invocation policy');
  return value === false;
}

export function compareInventory(session, skills, manual = explicitOnly, real = realpathSync) {
  // Resolve only provider inventory paths and known portable aliases. A transcript
  // may name arbitrary files or network mounts, even when it looks like a chat.
  const expected = [];
  const plugins = new Set();
  const known = new Map();
  const visible = new Set(session.entries);
  let explicitOnlyCount = 0;
  for (const { enabled, name, path } of skills) {
    if (typeof enabled !== 'boolean') throw Error('Unknown skill status');
    if (!enabled) continue;
    if (!name || !isAbsolute(path)) throw Error('Invalid skill metadata');
    if (manual(path)) {
      explicitOnlyCount++;
      continue;
    }
    const key = JSON.stringify([name, real(path)]);
    expected.push(key);
    if (path.includes('/plugins/cache/')) plugins.add(key);
    known.set(JSON.stringify([name, path]), key);
    const slug = name.split(':').at(-1);
    if (!/^[\w-][\w.-]*$/.test(slug)) continue;
    const alias = join(homedir(), '.agents/skills', slug, 'SKILL.md');
    const entry = JSON.stringify([name, alias]);
    if (visible.has(entry)) known.set(entry, JSON.stringify([name, real(alias)]));
  }
  // Keep a multiset. A path change loses an expected pair and adds an unexpected one,
  // even when the total and every displayed name are unchanged.
  const available = new Map();
  for (const entry of session.entries) {
    const key = known.get(entry) ?? entry;
    available.set(key, (available.get(key) ?? 0) + 1);
  }
  let missing = 0, missingFromPluginCache = 0;
  for (const key of expected) {
    const count = available.get(key);
    if (count) available.set(key, count - 1);
    else {
      missing++;
      if (plugins.has(key)) missingFromPluginCache++;
    }
  }
  const unexpected = session.entries.length - (expected.length - missing);
  const matches = !session.warning && expected.length > 0 && missing === 0 && unexpected === 0;
  return { visible: session.entries.length, eligible: expected.length, explicitOnly: explicitOnlyCount,
    bytes: session.bytes, warning: session.warning, matches, missing, unexpected, missingFromPluginCache };
}

const wrapper = join(homedir(), '.agentskills/bin/with-subscription-cli.sh');
const visuals = '/Applications/Orca.app/Contents/Resources/native-chat-visuals/skills';

// A new server lists local skills first. Wait for account plugins and two
// matching inventories. Any intervening change invalidates the previous sample.
export async function collectInventory(lines, send, settle = () => delay(250), latest = false) {
  const cwd = process.cwd();
  let accountReady = false;
  let skillsReady = false;
  let request = 0;
  let previous;
  let stable;
  send(1, 'initialize', { clientInfo: { name: 'worker_skill_budget', version: '1.0' },
    capabilities: { experimentalApi: true } });
  for await (const line of lines) {
    const msg = JSON.parse(line);
    if (msg.error) throw Error('Discovery failed');
    if (stable) {
      if (msg.method === 'account/updated' || msg.method === 'skills/changed') {
        throw Error('Discovery changed during lookup');
      }
      if (msg.id === 10) return { skills: stable, threads: msg.result.data };
      continue;
    }
    if (msg.id === 1) {
      send(undefined, 'initialized', {});
      send(2, 'skills/list', { cwds: [cwd] });
    } else if (msg.method === 'account/updated' || msg.method === 'skills/changed') {
      // The plugin refresh can precede the account notice on a warm start.
      if (msg.method === 'account/updated') {
        if (accountReady) throw Error('Account changed during probe');
        accountReady = true;
      } else {
        skillsReady = true;
        previous = undefined;
      }
      if (accountReady && skillsReady && !request) {
        request = 3;
        send(request, 'skills/extraRoots/set', { extraRoots: [visuals] });
      }
    } else if (request && msg.id === request) {
      if (request > 3) {
        const entries = msg.result.data;
        if (entries.length !== 1 || entries[0].cwd !== cwd || entries[0].errors.length) {
          throw Error('Incomplete inventory');
        }
        const skills = entries[0].skills;
        const ids = skills.map(s => JSON.stringify([s.name, s.path, s.enabled])).sort();
        if (previous && isDeepStrictEqual(ids, previous)) {
          if (!latest) return skills;
          // Local Codex rejects the hosted originators filter. Read indexed metadata
          // for this project and account only, then select the native client below.
          stable = skills;
          send(10, 'thread/list', {
            cwd, currentAccountOnly: true, useStateDbOnly: true,
            sourceKinds: ['vscode'], modelProviders: ['openai'], archived: false,
            sortKey: 'created_at', sortDirection: 'desc', limit: 16,
          });
          continue;
        }
        if (request >= 9) throw Error('Unstable inventory');
        previous = ids;
        await settle();
      }
      send(++request, 'skills/list', { cwds: [cwd], forceReload: true });
    }
  }
  throw Error('Catalog refresh unavailable');
}

async function nativeInventory(latest = false) {
  const child = spawn(wrapper, ['codex', 'app-server', '--listen', 'stdio://'],
    { stdio: ['pipe', 'pipe', 'ignore'], timeout: 25000 });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  child.on('error', () => lines.close());
  child.stdin.on('error', () => lines.close());
  try {
    return await collectInventory(lines, (id, method, params) => {
      child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
    }, undefined, latest);
  } finally {
    lines.close();
    child.stdin.end();
    if (child.exitCode === null) child.kill();
  }
}

function readSession(path, expected) {
  if (!isAbsolute(path) || !path.endsWith('.jsonl')) throw Error('Expected a local rollout');
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > 32_000_000 || stat.nlink !== 1 || stat.uid !== process.getuid()) {
      throw Error('Invalid local rollout');
    }
    const events = readFileSync(fd, 'utf8').trim().split('\n').map(line => JSON.parse(line));
    if (expected) {
      const meta = events[0]?.payload;
      if (meta?.id !== expected.id || Math.floor(Date.parse(meta.timestamp) / 1000) !== expected.createdAt) {
        throw Error('Session identity mismatch');
      }
    }
    return orcaSession(events);
  } finally {
    closeSync(fd);
  }
}

export function latestOrcaSession(threads, home, now = Math.floor(Date.now() / 1000)) {
  // Do not skip a newer, incomplete turn in favor of an earlier passing result.
  const matches = threads.filter(t => t.originator === 'orca_desktop' && t.cwd === process.cwd());
  const top = matches[0];
  if (!top || !Number.isSafeInteger(top.createdAt) || top.createdAt > now || now - top.createdAt >= 86400 ||
      matches.slice(1).some(t => !Number.isSafeInteger(t.createdAt) || t.createdAt >= top.createdAt)) {
    throw Error('No unique recent thread');
  }
  if (!isAbsolute(home) || !isAbsolute(top.path)) throw Error('Invalid index');
  const parts = relative(home, top.path).split('/');
  const file = /^rollout-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-([a-f0-9-]{36})\.jsonl$/.exec(parts[4]);
  if (parts.length !== 5 || parts[0] !== 'sessions' || !/^\d{4}\/\d{2}\/\d{2}$/.test(parts.slice(1, 4).join('/')) ||
      !file || file[1] !== top.id) throw Error('Invalid rollout location');
  let dir = home;
  for (const part of parts.slice(0, -1)) {
    dir = join(dir, part);
    if (!lstatSync(dir).isDirectory()) throw Error('Unexpected session directory');
  }
  return readSession(join(dir, parts[4]), top);
}

async function verifyChat(path) {
  if (!globalThis.Bun?.YAML || !existsSync(visuals)) throw Error('Expected Bun and Orca');
  let session, skills;
  if (path) {
    session = readSession(path);
    skills = await nativeInventory();
  } else {
    const inventory = await nativeInventory(true);
    session = latestOrcaSession(inventory.threads, process.env.CODEX_HOME || join(homedir(), '.codex'));
    skills = inventory.skills;
  }
  const result = compareInventory(session, skills);
  console.log(JSON.stringify(result));
  if (!result.matches) process.exitCode = 1;
}

function render(args) {
  const run = spawnSync(wrapper, ['codex', 'debug', 'prompt-input', ...args, 'Check skill visibility'], {
    timeout: 45000, maxBuffer: 8000000, encoding: 'utf8',
  });
  if (run.status !== 0) throw Error('Codex prompt rendering unavailable');
  return catalog(JSON.parse(run.stdout));
}
if (import.meta.main && process.argv[2] === '--help') {
  console.log('node bin/worker-skill-budget.mjs                     Compare local CLI renders.\n' +
    'bun bin/worker-skill-budget.mjs --latest-orca         Check the most recent native Mac chat in this project.\n' +
    'bun bin/worker-skill-budget.mjs --orca-session FILE   Check one completed Mac Orca chat against the loaded account inventory.\n' +
    'Run in the original project. FILE must be an absolute local JSONL path. Prints counts and flags only.');
} else if (import.meta.main && process.argv.length > 2) {
  try {
    if (process.argv[2] === '--latest-orca' && process.argv.length === 3) await verifyChat();
    else if (process.argv[2] === '--orca-session' && process.argv.length === 4 && process.argv[3]) await verifyChat(process.argv[3]);
    else throw Error('Usage');
  } catch {
    console.error('No verified inventory. Run bun bin/worker-skill-budget.mjs --latest-orca in the original project after a fresh single-turn Mac chat, or use --orca-session /absolute/rollout.jsonl.');
    process.exitCode = 2;
  }
} else if (import.meta.main) {
  try {
    const reference = render(['--enable', 'compress_skill_paths', '-c', 'skills.max_context_tokens=10000']);
    const active = render([]);
    const reduced = render(['-c', 'skills.max_context_tokens=2500']);
    const control = render(['--disable', 'compress_skill_paths', '-c', 'skills.max_context_tokens=2500']);
    const same = x => isDeepStrictEqual(reference.entries, x.entries);
    const result = { visible: active.entries.length, bytes: active.bytes,
      activeMatchesReference: same(active), reducedMatchesReference: same(reduced),
      controlVisible: control.entries.length, controlMatchesReference: same(control) };
    console.log(JSON.stringify(result));
    if (!same(active) || !same(reduced)) process.exitCode = 1;
  } catch {
    console.error('Skill budget check unavailable. Verify Codex version, subscription launcher and listing format.');
    process.exitCode = 2;
  }
}
