#!/usr/bin/env node
/**
 * req.mjs — Requirement Ledger CLI (the Knowledge + Requirement Graph foundation).
 *
 * Operates on a PER-PROJECT append-friendly JSONL ledger at
 * `.pcc/ledger/requirements.jsonl` in whatever project it's run against (created
 * on first `add`). The TOOL is generic + lives in agent-skills; the DATA is
 * per-project. JSONL, not SQLite — one record per line, read-all/mutate/rewrite
 * (the ledger is small) so it stays diff-friendly, append-friendly, zero-dep.
 *
 * Record schema (one JSON object per line):
 *   { id, title, description, priority(must|should|could|wont),
 *     status(open|in-progress|blocked|closed), acceptance[] (strings),
 *     tests[] (paths), routes[] (strings), golden_paths[] (ids),
 *     decisions[] (ids), evidence[] (strings),
 *     provenance{intent,source}, created, updated }
 *
 * IDs are stable + monotonic: R-001, R-002, … (never reused, even after close).
 *
 * The coverage graph (upgrade spec §64 seed): each requirement carries the
 * forward edges to the artifacts that satisfy it — `tests[]`, `golden_paths[]`,
 * `routes[]`, `decisions[]`. A Golden-Path Grower binds a path to a requirement
 * with `req update R-NNN --link-golden-path <id>`; a test binds with
 * `--link-test <path>`. `req coverage` walks those edges to find the holes.
 *
 * Usage:
 *   req add --title "…" --priority must [--description "…"] [--acceptance "…" …]
 *           [--source "…"] [--intent "…"]
 *   req list [--status …] [--priority …] [--json]
 *   req show R-NNN [--json]
 *   req update R-NNN [--status …] [--priority …] [--title …] [--description …]
 *                    [--link-test <path>] [--link-golden-path <id>]
 *                    [--link-route <str>] [--link-decision <id>]
 *                    [--add-acceptance "…"] [--add-evidence "…"]
 *   req close R-NNN [--force]
 *   req coverage [--json]
 *
 * Exit codes: 0 ok · 1 usage/not-found/refused · 2 coverage gate failed
 * (a `must` requirement lacks BOTH a test and a golden-path).
 *
 * Styled output degrades to plain text when stdout is not a TTY (CI/pipes).
 * No `gum` dependency — the repo's bin/*.mjs use plain console + emoji; mirror that.
 */
import {
  closeSync, constants, fchmodSync, fstatSync, fsyncSync, lstatSync, mkdirSync,
  openSync, readFileSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

// ── presentation (TTY-aware; plain fallback matches repo convention) ──
const TTY = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (TTY ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = (s) => c('1', s);
const dim = (s) => c('2', s);
const cyan = (s) => c('36', s);
const green = (s) => c('32', s);
const yellow = (s) => c('33', s);
const red = (s) => c('31', s);

const PRIORITIES = ['must', 'should', 'could', 'wont'];
const STATUSES = ['open', 'in-progress', 'blocked', 'closed'];

const PROJECT_META = join(process.cwd(), '.pcc');
const LEDGER_DIR = join(PROJECT_META, 'ledger');
const LEDGER_PATH = join(LEDGER_DIR, 'requirements.jsonl');

// ── ledger I/O (read-all / mutate / rewrite — JSONL is small) ──
const nonblank = (value) => typeof value === 'string' && value.trim().length > 0;
const edges = ['tests', 'golden_paths', 'acceptance', 'decisions', 'routes', 'evidence'];

function checkDirectories(create) {
  for (const directory of [PROJECT_META, LEDGER_DIR]) {
    if (create) {
      try {
        mkdirSync(directory);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    }
    const info = lstatSync(directory, { throwIfNoEntry: false });
    if (!info && !create) return false;
    if (!info?.isDirectory()) throw new Error(`expected a project directory at ${directory}`);
  }
  return true;
}

function readLedger() {
  if (!checkDirectories(false)) return [];
  const current = lstatSync(LEDGER_PATH, { throwIfNoEntry: false });
  if (!current) return [];
  if (!current.isFile()) throw new Error('ledger must be a regular file');
  const fd = openSync(LEDGER_PATH, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let raw;
  try {
    if (!fstatSync(fd).isFile()) throw new Error('ledger must be a regular file');
    raw = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(fd));
  } finally {
    closeSync(fd);
  }
  const out = [];
  const seen = new Set();
  for (const [index, line] of raw.split('\n').entries()) {
    if (!line.trim()) continue;
    const problem = (reason) => new Error(`corrupt ledger line ${index + 1}: ${reason}`);
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      throw problem('invalid JSON');
    }
    if (!nonblank(record?.id) || normalizeId(record.id) !== record.id) throw problem('invalid ID');
    if (seen.has(record.id)) throw problem('duplicate ID');
    seen.add(record.id);
    if (!nonblank(record.title) || !PRIORITIES.includes(record.priority) || !STATUSES.includes(record.status)) {
      throw problem('invalid title, priority or status');
    }
    for (const key of edges) {
      if (!Array.isArray(record[key]) || !record[key].every(nonblank)) throw problem(`invalid ${key}`);
    }
    out.push(record);
  }
  return out;
}

// The exclusive sibling doubles as the pending snapshot. Never remove another writer's lock.
function mutate(operation) {
  checkDirectories(true);
  const lock = LEDGER_PATH + '.lock';
  let fd;
  try {
    fd = openSync(lock, 'wx', 0o600);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`ledger locked at ${lock}. Check for an active writer before recovery.`);
    throw error;
  }
  let message;
  try {
    try {
      const current = lstatSync(LEDGER_PATH, { throwIfNoEntry: false });
      const records = readLedger();
      message = operation(records);
      writeFileSync(fd, records.map((record) => JSON.stringify(record)).join('\n') + '\n');
      if (current) fchmodSync(fd, current.mode & 0o777);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(lock, LEDGER_PATH);
  } catch (error) {
    unlinkSync(lock);
    throw error;
  }
  console.log(message);
}

function nextId(records) {
  let max = 0n;
  for (const r of records) {
    const id = BigInt(r.id.slice(2));
    if (id > max) max = id;
  }
  return `R-${String(max + 1n).padStart(3, '0')}`;
}

function normalizeId(raw) {
  if (!raw) return null;
  const s = String(raw).toUpperCase();
  const m = /^R-?(\d+)$/.exec(s);
  if (!m || BigInt(m[1]) === 0n) return null;
  return `R-${String(BigInt(m[1])).padStart(3, '0')}`;
}

function findById(records, id) {
  const norm = normalizeId(id);
  return records.find((r) => r.id === norm) || null;
}

// ── arg parsing (supports repeated flags → arrays) ──
const options = {
  add: ['title', 'description', 'priority', 'acceptance', 'source', 'intent'],
  list: ['status', 'priority', 'json'],
  show: ['json'],
  update: ['status', 'title', 'description', 'priority', 'link-test', 'link-route', 'link-decision',
    'link-golden-path', 'add-acceptance', 'add-evidence'],
  close: ['force'],
  coverage: ['json'],
};

function parseArgs(cmd, argv) {
  const flags = Object.create(null);
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const key = arg.slice(2);
    if (!Object.hasOwn(options, cmd) || !options[cmd].includes(key)) fail(`unknown option: ${arg}`);
    if (key === 'json' || key === 'force') {
      flags[key] = true;
      continue;
    }
    const value = argv[++i];
    if (value === undefined || value.startsWith('--') || (!nonblank(value) && key !== 'description')) {
      fail(`${arg} requires a value`);
    }
    if (key === 'acceptance' || key.startsWith('link-') || key.startsWith('add-')) {
      (flags[key] ??= []).push(value);
    } else {
      if (key in flags) fail(`duplicate option: ${arg}`);
      flags[key] = value;
    }
  }
  if (positional.length !== Number(['show', 'update', 'close'].includes(cmd))) fail('unexpected or missing argument');
  if (flags.status && !STATUSES.includes(flags.status)) fail(`--status must be one of: ${STATUSES.join(' | ')}`);
  if (flags.priority && !PRIORITIES.includes(flags.priority)) fail(`--priority must be one of: ${PRIORITIES.join(' | ')}`);
  return { flags, positional };
}

function asArray(v) {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function fail(msg) {
  throw new Error(msg);
}

function nowIso() {
  return new Date().toISOString();
}

// ── record factory (full schema, every field present) ──
function newRecord(id, { title, description, priority, acceptance, source, intent }) {
  const ts = nowIso();
  return {
    id,
    title,
    description: description || '',
    priority,
    status: 'open',
    acceptance: asArray(acceptance),
    tests: [],
    routes: [],
    golden_paths: [],
    decisions: [],
    evidence: [],
    provenance: { intent: intent || '', source: source || '' },
    created: ts,
    updated: ts,
  };
}

// ── coverage analysis (the §57 closure gate + §64 coverage-graph seed) ──
function analyzeCoverage(records) {
  const open = records.filter((r) => r.status !== 'closed');
  const noTest = open.filter((r) => (r.tests || []).length === 0);
  const noGolden = open.filter((r) => (r.golden_paths || []).length === 0);
  const noAcceptance = open.filter((r) => (r.acceptance || []).length === 0);
  const mustOpen = records.filter((r) => r.priority === 'must' && r.status === 'open');
  // the HARD gate: a `must` requirement with NO test AND NO golden-path is uncovered.
  const mustUncovered = records.filter(
    (r) =>
      r.priority === 'must' &&
      r.status !== 'closed' &&
      (r.tests || []).length === 0 &&
      (r.golden_paths || []).length === 0
  );
  return {
    total: records.length,
    open: open.length,
    closed: records.length - open.length,
    noTest,
    noGolden,
    noAcceptance,
    mustOpen,
    mustUncovered,
  };
}

// ── rendering ──
function statusColor(s) {
  if (s === 'closed') return green(s);
  if (s === 'blocked') return red(s);
  if (s === 'in-progress') return yellow(s);
  return dim(s);
}

function renderRow(r) {
  const idc = cyan(r.id.padEnd(6));
  const pri = r.priority.padEnd(6);
  const st = statusColor(r.status) + ' '.repeat(11 - r.status.length);
  const cov = `${(r.tests || []).length}t/${(r.golden_paths || []).length}g`;
  const characters = Array.from(r.title);
  const title = characters.length > 52 ? characters.slice(0, 51).join('') + '…' : r.title;
  return `  ${idc} ${pri} ${st} ${dim(cov.padEnd(8))} ${title}`;
}

// ── commands ──
function cmdAdd(records, flags) {
  if (!flags.title) fail('`add` requires --title "…"');
  const record = newRecord(nextId(records), { priority: 'should', ...flags });
  records.push(record);
  return `${green('✓')} added ${cyan(record.id)} ${bold(record.title)} ${dim(`[${record.priority}]`)}\n${dim(`  ledger: ${LEDGER_PATH}`)}`;
}

function cmdList(flags) {
  let records = readLedger();
  if (flags.status) records = records.filter((r) => r.status === flags.status);
  if (flags.priority) records = records.filter((r) => r.priority === flags.priority);
  if (flags.json) {
    console.log(JSON.stringify(records, null, 2));
    return;
  }
  if (!records.length) {
    console.log(dim('no requirements match.'));
    return;
  }
  console.log(bold(`  ${'ID'.padEnd(6)} ${'PRI'.padEnd(6)} ${'STATUS'.padEnd(11)} ${'COV'.padEnd(8)} TITLE`));
  for (const r of records) console.log(renderRow(r));
  console.log(dim(`\n  ${records.length} requirement(s).`));
}

function cmdShow(positional, flags) {
  const records = readLedger();
  const r = findById(records, positional[0]);
  if (!r) fail(`no such requirement: ${positional[0] || '(missing id)'}`);
  if (flags.json) {
    console.log(JSON.stringify(r, null, 2));
    return;
  }
  console.log(`${cyan(bold(r.id))}  ${bold(r.title)}`);
  console.log(`  priority : ${r.priority}`);
  console.log(`  status   : ${statusColor(r.status)}`);
  if (r.description) console.log(`  desc     : ${r.description}`);
  const list = (label, arr) =>
    console.log(`  ${label.padEnd(9)}: ${arr && arr.length ? arr.join(', ') : dim('(none)')}`);
  list('accept', r.acceptance);
  list('tests', r.tests);
  list('routes', r.routes);
  list('golden', r.golden_paths);
  list('decisions', r.decisions);
  list('evidence', r.evidence);
  console.log(
    `  provenance: intent=${r.provenance?.intent || dim('—')} source=${r.provenance?.source || dim('—')}`
  );
  console.log(dim(`  created ${r.created} · updated ${r.updated}`));
}

function cmdUpdate(records, positional, flags) {
  const r = findById(records, positional[0]);
  if (!r) fail(`no such requirement: ${positional[0] || '(missing id)'}`);
  const changes = [];

  if (flags.status) {
    r.status = flags.status;
    changes.push(`status=${flags.status}`);
  }
  if (flags.title) {
    r.title = String(flags.title);
    changes.push('title');
  }
  if (flags.description !== undefined) {
    r.description = String(flags.description);
    changes.push('description');
  }
  if (flags.priority) {
    r.priority = flags.priority;
    changes.push(`priority=${flags.priority}`);
  }

  // link edges (de-duplicated) — these are the §64 coverage-graph edges.
  const addEdge = (field, raw, label) => {
    for (const v of asArray(raw)) {
      if (!r[field].includes(v)) {
        r[field].push(v);
        changes.push(`${label}+${v}`);
      }
    }
  };
  addEdge('tests', flags['link-test'], 'test');
  addEdge('golden_paths', flags['link-golden-path'], 'golden');
  addEdge('routes', flags['link-route'], 'route');
  addEdge('decisions', flags['link-decision'], 'decision');
  addEdge('acceptance', flags['add-acceptance'], 'accept');
  addEdge('evidence', flags['add-evidence'], 'evidence');

  if (!changes.length) fail('nothing to update — pass --status / --link-test / --add-acceptance / etc.');

  if (flags.status === 'closed') checkClosure(r, false);
  r.updated = nowIso();
  return `${green('✓')} updated ${cyan(r.id)}: ${changes.join(', ')}`;
}

function checkClosure(r, force) {
  const hasAcceptance = (r.acceptance || []).length > 0;
  const hasCoverage = (r.tests || []).length > 0 || (r.golden_paths || []).length > 0;

  if (!force) {
    if (!hasAcceptance) {
      fail(
        `refusing to close ${r.id}: zero acceptance criteria.\n` +
          `  add one: req update ${r.id} --add-acceptance "…"  (or re-run close with --force)`
      );
    }
    if (!hasCoverage) {
      fail(
        `refusing to close ${r.id}: zero tests AND zero golden-paths (nothing proves it).\n` +
          `  bind proof: req update ${r.id} --link-test <path>  |  --link-golden-path <id>  (or --force)`
      );
    }
  }

  return hasAcceptance && hasCoverage;
}

function cmdClose(records, positional, flags) {
  const r = findById(records, positional[0]);
  if (!r) fail(`no such requirement: ${positional[0] || '(missing id)'}`);
  const force = flags.force === true;
  const proven = checkClosure(r, force);
  r.status = 'closed';
  r.updated = nowIso();
  const note = !proven ? dim(' (forced — unproven)') : '';
  return `${green('✓')} closed ${cyan(r.id)}${note}`;
}

function cmdCoverage(flags) {
  const records = readLedger();
  const a = analyzeCoverage(records);
  const gatePass = a.mustUncovered.length === 0;

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          total: a.total,
          open: a.open,
          closed: a.closed,
          counts: {
            no_test: a.noTest.length,
            no_golden_path: a.noGolden.length,
            no_acceptance: a.noAcceptance.length,
            must_open: a.mustOpen.length,
            must_uncovered: a.mustUncovered.length,
          },
          no_test: a.noTest.map((r) => r.id),
          no_golden_path: a.noGolden.map((r) => r.id),
          no_acceptance: a.noAcceptance.map((r) => r.id),
          must_open: a.mustOpen.map((r) => r.id),
          must_uncovered: a.mustUncovered.map((r) => r.id),
          gate: gatePass ? 'pass' : 'fail',
          exit: gatePass ? 0 : 2,
        },
        null,
        2
      )
    );
    process.exitCode = gatePass ? 0 : 2;
    return;
  }

  console.log(bold('Requirement coverage'));
  console.log(
    `  total ${a.total} · ${green(`${a.closed} closed`)} · ${a.open} open` +
      ` · ${a.mustOpen.length} must-open`
  );
  const section = (label, arr, colorFn) => {
    if (!arr.length) {
      console.log(`  ${green('✓')} ${label}: none`);
      return;
    }
    console.log(`  ${colorFn('•')} ${label} (${arr.length}): ${arr.map((r) => r.id).join(', ')}`);
  };
  section('no test', a.noTest, yellow);
  section('no golden-path', a.noGolden, yellow);
  section('no acceptance criteria', a.noAcceptance, yellow);
  section('must-priority still open', a.mustOpen, yellow);

  console.log('');
  if (gatePass) {
    console.log(`  ${green('✓ GATE PASS')} — every active \`must\` requirement has a test or a golden-path.`);
  } else {
    console.log(
      `  ${red('✗ GATE FAIL')} — ${a.mustUncovered.length} \`must\` requirement(s) with ` +
        `NO test AND NO golden-path: ${red(a.mustUncovered.map((r) => r.id).join(', '))}`
    );
    process.exitCode = 2;
  }
}

function usage() {
  console.log(`${bold('req')} — Requirement Ledger CLI  ${dim('(.pcc/ledger/requirements.jsonl)')}

${bold('Commands')}
  ${cyan('add')}       --title "…" [--priority must|should|could|wont] [--description "…"]
            [--acceptance "…" …] [--source "…"] [--intent "…"]
  ${cyan('list')}      [--status …] [--priority …] [--json]
  ${cyan('show')}      R-NNN [--json]
  ${cyan('update')}    R-NNN [--status …] [--priority …] [--title …] [--description …]
            [--link-test <path>] [--link-golden-path <id>] [--link-route <str>]
            [--link-decision <id>] [--add-acceptance "…"] [--add-evidence "…"]
  ${cyan('close')}     R-NNN [--force]   ${dim('(requires acceptance and either test or golden path)')}
  ${cyan('coverage')}  [--json]          ${dim('(exit 2 if an active must lacks both test and golden path)')}

Ledger lives per-project at ${dim('.pcc/ledger/requirements.jsonl')} (created on first add).`);
}

// ── dispatch ──
function main() {
  const [, , name, ...rest] = process.argv;
  const cmd = name === 'ls' ? 'list' : name === 'cov' ? 'coverage' : name;
  try {
    const { flags, positional } = parseArgs(cmd, rest);
    switch (cmd) {
      case 'add':
        return mutate((records) => cmdAdd(records, flags));
      case 'list':
        return cmdList(flags);
      case 'show':
        return cmdShow(positional, flags);
      case 'update':
        return mutate((records) => cmdUpdate(records, positional, flags));
      case 'close':
        return mutate((records) => cmdClose(records, positional, flags));
      case 'coverage':
        return cmdCoverage(flags);
      case 'help':
      case '--help':
      case '-h':
      case undefined:
        return usage();
      default:
        fail(`unknown command: ${cmd}\n  run \`req help\` for usage.`);
    }
  } catch (e) {
    console.error(`${red('✗')} ${e.message}`);
    process.exitCode = 1;
  }
}

main();
