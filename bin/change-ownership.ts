#!/usr/bin/env node
// bin/change-ownership.ts — atomic one-owner-per-OpenSpec-change claim lock.
//
// Writers serialize in the same checkout via owner.json.lock. Publish a completed claim
// with a hard link that cannot overwrite an existing owner. Transfers rename a complete
// replacement while holding the same guard. Separate clones need a shared coordinator.
//
// Usage:
//   change-ownership claim    <id> --owner <instance> [--deps a,b] [--areas x,y] [--note "..."]
//   change-ownership release  <id> --owner <instance>
//   change-ownership transfer <id> --from <instance> --to <instance> [--note "..."]
//   change-ownership show     <id> [--json]
//   change-ownership list     [--json]
//   (global: --root <openspec-root>  default: cwd; must contain openspec/changes/)
//
// Exit codes: 0 ok · 1 invalid record · 2 usage · 3 refused (owner, terms or lock conflict) · 4 not-owner · 5 not-found
import { linkSync, readFileSync, writeFileSync, rmSync, readdirSync, lstatSync, mkdirSync, renameSync, rmdirSync } from "node:fs";
import { join } from "node:path";

interface Handoff {
  from: string;
  to: string;
  at: string;
  note?: string;
}
interface Owner {
  changeId: string;
  owner: string;
  state: "active";
  note?: string;
  dependencies: string[];
  allowedWriteAreas: string[];
  claimedAt: string;
  updatedAt: string;
  handoff: Handoff[];
}

function fail(code: number, msg: string): never {
  process.exitCode = code;
  throw new Error(msg);
}

function parseArgs(argv: readonly string[]): { positional: string[]; flags: Record<string, string> } {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (!["root", "owner", "from", "to", "deps", "areas", "note", "json"].includes(key) || Object.hasOwn(flags, key)) {
        fail(2, `unknown or duplicate flag: ${a}`);
      }
      const next = argv[i + 1];
      if (key === "json") {
        flags[key] = "true";
      } else {
        if (!next?.trim() || next.startsWith("--")) fail(2, `missing value for ${a}`);
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function changesDir(root: string): string {
  const dir = join(root, "openspec", "changes");
  if (!lstatSync(join(root, "openspec"), { throwIfNoEntry: false })?.isDirectory() ||
      !lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) fail(5, `no openspec/changes under root: ${root}`);
  return dir;
}
function changeDir(root: string, id: string): string {
  if (!id.trim() || [".", "..", "archive"].includes(id) || /[\\/]/.test(id)) fail(2, "expected an active change id");
  const dir = join(changesDir(root), id);
  if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) fail(5, `change not found: ${id}`);
  return dir;
}
function ownerPath(root: string, id: string): string {
  return join(changeDir(root, id), "owner.json");
}
function readOwner(path: string, id: string): Owner | null {
  try {
    if (!lstatSync(path).isFile()) throw new Error("expected a regular owner file");
    const record = JSON.parse(readFileSync(path, "utf8"));
    if (record?.changeId !== id || record.state !== "active" ||
        typeof record.owner !== "string" || !record.owner.trim() ||
        (record.handoff !== undefined && !Array.isArray(record.handoff))) {
      throw new Error("invalid ownership");
    }
    return { ...record, handoff: record.handoff ?? [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    fail(1, `corrupt owner.json: ${path}`);
  }
}
function list(v: string | undefined): string[] {
  return v ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

// An omitted option leaves the existing assignment untouched. Explicit names
// describe a set, so ordering and repetition do not change the assignment.
function matchesNames(value: string | undefined, stored: string[] | undefined): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(stored)) return false;
  const requested = new Set(list(value));
  return requested.size === new Set(stored).size && stored.every(name => requested.has(name));
}

function stageOwner(path: string, record: Owner): string {
  const temporary = join(path + ".lock", "next.json");
  writeFileSync(temporary, JSON.stringify(record, null, 2) + "\n", { flag: "wx" });
  return temporary;
}

function cmdClaim(root: string, id: string, flags: Record<string, string>): void {
  const owner = flags.owner;
  if (!owner || owner === "true") fail(2, "claim requires --owner <instance>");
  const path = ownerPath(root, id);
  function reportExisting(cur: Owner | null): void {
    if (cur?.owner !== owner) {
      fail(3, `refused — ${id} is owned by ${cur?.owner ?? "unknown"} (serialize: wait or transfer)`);
    }
    if (!matchesNames(flags.deps, cur.dependencies) || !matchesNames(flags.areas, cur.allowedWriteAreas) ||
        (flags.note !== undefined && flags.note !== cur.note)) {
      fail(3, "refused — requested terms differ from the existing claim");
    }
    process.stdout.write(`already owned by ${owner} (idempotent)\n`);
  }
  const existing = readOwner(path, id);
  if (existing) return reportExisting(existing);
  const now = new Date().toISOString();
  const record: Owner = {
    changeId: id,
    owner,
    state: "active",
    dependencies: list(flags.deps),
    allowedWriteAreas: list(flags.areas),
    claimedAt: now,
    updatedAt: now,
    handoff: [],
    ...(flags.note ? { note: flags.note } : {}),
  };
  const temporary = stageOwner(path, record);
  try {
    linkSync(temporary, path);
    process.stdout.write(`claimed ${id} by ${owner}\n`);
    return;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    return reportExisting(readOwner(path, id));
  }
}

function cmdRelease(root: string, id: string, flags: Record<string, string>): void {
  const owner = flags.owner;
  if (!owner || owner === "true") fail(2, "release requires --owner <instance>");
  const path = ownerPath(root, id);
  const cur = readOwner(path, id);
  if (!cur) fail(5, `not owned: ${id}`);
  if (cur.owner !== owner) fail(4, `not-owner — ${id} is owned by ${cur.owner}, not ${owner}`);
  rmSync(path);
  process.stdout.write(`released ${id}\n`);
  return;
}

function cmdTransfer(root: string, id: string, flags: Record<string, string>): void {
  const from = flags.from;
  const to = flags.to;
  if (!from || from === "true" || !to || to === "true") fail(2, "transfer requires --from <instance> --to <instance>");
  const path = ownerPath(root, id);
  const cur = readOwner(path, id);
  if (!cur) fail(5, `not owned: ${id}`);
  if (cur.owner !== from) fail(4, `not-owner — ${id} is owned by ${cur.owner}, not ${from}`);
  const now = new Date().toISOString();
  // End prior ownership and assign the replacement atomically within a single rewrite.
  const next: Owner = {
    ...cur,
    owner: to,
    state: "active",
    updatedAt: now,
    handoff: [...cur.handoff, { from, to, at: now, ...(flags.note ? { note: flags.note } : {}) }],
  };
  renameSync(stageOwner(path, next), path);
  process.stdout.write(`transferred ${id}: ${from} -> ${to}\n`);
  return;
}

function cmdShow(root: string, id: string, flags: Record<string, string>): void {
  const cur = readOwner(ownerPath(root, id), id);
  if (flags.json === "true") {
    process.stdout.write(JSON.stringify({ changeId: id, owned: !!cur, owner: cur }, null, 2) + "\n");
  } else {
    process.stdout.write(cur ? `${id}: owned by ${cur.owner} (${cur.state}, since ${cur.claimedAt})\n` : `${id}: unowned\n`);
  }
  return;
}

function cmdList(root: string, flags: Record<string, string>): void {
  const dir = changesDir(root);
  const owned: Owner[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "archive") continue;
    const id = entry.name;
    const p = join(dir, id, "owner.json");
    const o = readOwner(p, id);
    if (o) owned.push(o);
  }
  if (flags.json === "true") {
    process.stdout.write(JSON.stringify({ count: owned.length, owned }, null, 2) + "\n");
  } else if (owned.length === 0) {
    process.stdout.write("no owned changes\n");
  } else {
    for (const o of owned) process.stdout.write(`${o.changeId}\t${o.owner}\t${o.state}\n`);
  }
  return;
}

function mutate(path: string, operation: () => void): void {
  const lock = path + ".lock";
  const pause = new Int32Array(new SharedArrayBuffer(4));
  for (let attempt = 0; ; attempt++) {
    try {
      mkdirSync(lock);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (attempt >= 100) fail(3, `ownership is busy, inspect ${lock}`);
      Atomics.wait(pause, 0, 0, 10);
    }
  }
  try {
    operation();
  } finally {
    rmSync(join(lock, "next.json"), { force: true });
    rmdirSync(lock);
  }
}

function main(): void {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const root = flags.root ?? process.cwd();
  const [cmd, id] = positional;
  if (positional.length !== (cmd === "list" ? 1 : 2)) fail(2, "unexpected argument count");
  const options = new Map([
    ["claim", ["owner", "deps", "areas", "note"]],
    ["transfer", ["from", "to", "note"]],
    ["release", ["owner"]],
    ["list", ["json"]],
    ["show", ["json"]],
  ]);
  const allowed = options.get(cmd);
  for (const key of Object.keys(flags)) {
    if (allowed && key !== "root" && !allowed.includes(key)) fail(2, `unsupported option for ${cmd}: --${key}`);
  }
  if (cmd === "transfer" && flags.from && flags.from.trim() === flags.to?.trim()) {
    fail(2, "transfer requires a different owner");
  }
  switch (cmd) {
    case "claim": return mutate(ownerPath(root, id), () => cmdClaim(root, id, flags));
    case "release": return mutate(ownerPath(root, id), () => cmdRelease(root, id, flags));
    case "transfer": return mutate(ownerPath(root, id), () => cmdTransfer(root, id, flags));
    case "show": return cmdShow(root, id, flags);
    case "list": return cmdList(root, flags);
    default: fail(2, "usage: change-ownership <claim|release|transfer|show|list> [args] (see header)");
  }
}

try {
  main();
} catch (error) {
  process.exitCode ??= 1;
  process.stderr.write(`change-ownership: ${error instanceof Error ? error.message : String(error)}\n`);
}
