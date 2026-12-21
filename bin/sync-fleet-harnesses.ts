#!/usr/bin/env -S node --experimental-strip-types
/**
 * Cross-Fleet Harness, Doctrine, SSH Mesh & Workstation Doctor Synchronizer (`sync-fleet-harnesses.ts`).
 *
 * Synchronizes `~/.config/agent-fleet/machine.json`, global doctrine files
 * (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`), `cua-driver` MCP configuration across
 * all 5 agent harnesses (`claude`, `codex`, `opencode`, `gemini`, `antigravity`),
 * LAN SSH mesh (`~/.ssh/authorized_keys` & `~/.ssh/config`), Cloudflare Zero Trust CA,
 * and `~/.local/bin/workstation-doctor` across `macOS`, `zen`, `omen`, `legion`, and `ubuntu`.
 */

import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

interface MachineDescriptor {
  readonly machineId: string;
  readonly profile: string;
  readonly skillsRepository: string;
  readonly preferredSetupAgent: string;
  readonly sshHostname: string;
  readonly sshAlias: string;
  readonly paperclipUrl: string;
  readonly machineRepository?: string;
  readonly machineCheckout?: string;
  readonly remoteAccess?: string;
  readonly warpState?: string;
}

interface FleetHostTarget {
  readonly key: string;
  readonly sshTarget: string | null;
  readonly user: string;
  readonly lanIp: string;
  readonly machine: MachineDescriptor;
}

interface RemoteConvergencePayload {
  readonly machine: MachineDescriptor;
  readonly ghToken: string;
  readonly publicKeys: readonly string[];
  readonly cloudflareCertPem: string;
  readonly cloudflareCaScriptBase64: string;
}

const HOME = homedir();

export interface SourceSelection {
  readonly sourceRoot: string;
  readonly expectedRevision: string;
  readonly installedLink: string;
}

export interface SourceSelectionReceipt extends SourceSelection {
  readonly status: "verified";
  readonly actualRevision: string;
  readonly remoteMainRevision: string;
  readonly dirty: false;
  readonly installedLinkState: "absent" | "selected-source";
}

export class FleetSourceError extends Error {
  readonly classification: string;

  constructor(classification: string, message: string) {
    super(message);
    this.name = "FleetSourceError";
    this.classification = classification;
  }
}

// A caller running inside a Git hook can export a different checkout and index.
// Keep process-wide configuration while clearing repository-local selectors.
function localGitEnvironment(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_REPLACE_OBJECTS: "1" };
  for (const key of [
    "GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_PREFIX", "GIT_IMPLICIT_WORK_TREE",
    "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_GRAFT_FILE", "GIT_SHALLOW_FILE",
    "GIT_REPLACE_REF_BASE", "GIT_CONFIG", "GIT_CONFIG_PARAMETERS", "GIT_CONFIG_COUNT",
  ]) delete env[key];
  return env;
}

function git(sourceRoot: string, args: readonly string[]): string {
  const result = spawnSync("git", ["-C", sourceRoot, ...args], {
    encoding: "utf8", env: localGitEnvironment(), timeout: 30_000,
  });
  if (result.error || result.status !== 0) {
    throw new FleetSourceError("invalid-source-root", `selected source failed Git ${args[0]}`);
  }
  // Remove only Git's record terminator. Whitespace may belong to a checkout path.
  return result.stdout.replace(/\n$/, "");
}

function resolvedSource(path: string, classification: string): string {
  try {
    return realpathSync(path);
  } catch {
    throw new FleetSourceError(classification, `cannot resolve ${path}`);
  }
}

export function verifyFleetSource(selection: SourceSelection): SourceSelectionReceipt {
  const sourceRoot = resolvedSource(selection.sourceRoot, "invalid-source-root");
  if (!/^[0-9a-f]{40}$/.test(selection.expectedRevision)) {
    throw new FleetSourceError("invalid-expected-revision", "--expected-revision must be a full 40-character Git SHA");
  }
  const top = git(sourceRoot, ["rev-parse", "--show-toplevel"]);
  if (resolvedSource(top, "invalid-source-root") !== sourceRoot) {
    throw new FleetSourceError("invalid-source-root", "--source-root must select the worktree root");
  }
  const actualRevision = git(sourceRoot, ["rev-parse", "--verify", "HEAD^{commit}"]);
  if (actualRevision !== selection.expectedRevision) {
    throw new FleetSourceError("source-revision-mismatch", `selected source is ${actualRevision}, expected ${selection.expectedRevision}`);
  }
  const dirty = git(sourceRoot, ["status", "--porcelain=v1", "--untracked-files=normal", "--ignore-submodules=none"]);
  if (dirty) {
    throw new FleetSourceError("dirty-selected-source", `selected source has ${dirty.split(/\r?\n/).length} dirty path(s)`);
  }
  const remoteMainRevision = git(sourceRoot, ["show-ref", "--verify", "--hash", "refs/remotes/origin/main"]);
  if (remoteMainRevision !== actualRevision) {
    throw new FleetSourceError("divergent-selected-source", `selected source ${actualRevision} differs from origin/main ${remoteMainRevision}`);
  }
  let installedLinkState: SourceSelectionReceipt["installedLinkState"] = "absent";
  const installed = lstatSync(selection.installedLink, { throwIfNoEntry: false });
  if (installed) {
    if (!installed.isSymbolicLink()) {
      throw new FleetSourceError("ambiguous-installed-source", `${selection.installedLink} exists but is not a symbolic link`);
    }
    const installedSource = resolvedSource(selection.installedLink, "ambiguous-installed-source");
    if (installedSource !== sourceRoot) {
      throw new FleetSourceError("ambiguous-installed-source", `${selection.installedLink} resolves to ${installedSource}, not selected source ${sourceRoot}`);
    }
    installedLinkState = "selected-source";
  }
  return {
    sourceRoot,
    expectedRevision: selection.expectedRevision,
    installedLink: selection.installedLink,
    status: "verified",
    actualRevision,
    remoteMainRevision,
    dirty: false,
    installedLinkState,
  };
}

function parseSourceSelection(args: readonly string[]) {
  const values = new Map<string, string>();
  const targetKeys = new Set<string>();
  let checkSource = false;
  let checkDestinations = false;
  let stageOnly = false;
  let json = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--check-source") checkSource = true;
    else if (arg === "--check-destinations") checkDestinations = true;
    else if (arg === "--stage-only") stageOnly = true;
    else if (arg === "--json") json = true;
    else if (arg === "--target") {
      const key = args[++index];
      if (!FLEET_TARGETS.some((target) => target.key === key)) {
        throw new FleetSourceError("invalid-target", "select an exact configured fleet host or local");
      }
      targetKeys.add(key);
    }
    else if (["--source-root", "--expected-revision", "--installed-link", "--switch-to", "--previous-revision", "--rollback-slot"].includes(arg)) {
      if (values.has(arg)) throw new FleetSourceError("invalid-arguments", `${arg} may be supplied only once`);
      const value = args[++index];
      if (!value || value.startsWith("--")) throw new FleetSourceError("invalid-arguments", `${arg} requires a value`);
      values.set(arg, value);
    } else throw new FleetSourceError("invalid-arguments", `unknown argument: ${arg}`);
  }
  const sourceRoot = values.get("--source-root");
  const expectedRevision = values.get("--expected-revision");
  if (!sourceRoot || !expectedRevision) {
    throw new FleetSourceError("explicit-source-required", "--source-root and --expected-revision are required");
  }
  const switchTo = values.get("--switch-to");
  const previousRevision = values.get("--previous-revision");
  const rollbackSlot = values.get("--rollback-slot");
  if (switchTo || previousRevision || rollbackSlot) {
    const sha = /^[a-f0-9]{40}$/;
    if (!switchTo || !previousRevision || !sha.test(switchTo) || !sha.test(previousRevision)
        || switchTo === previousRevision || (rollbackSlot && !/^switch-[a-zA-Z0-9_]{8}$/.test(rollbackSlot))) {
      throw new FleetSourceError("invalid-switch", "supply distinct full --switch-to and --previous-revision values and a valid optional --rollback-slot");
    }
  }
  if (Number(checkSource) + Number(checkDestinations) + Number(stageOnly) + Number(Boolean(switchTo)) > 1) {
    throw new FleetSourceError("invalid-arguments", "select one verification mode");
  }
  if (checkSource && targetKeys.size > 0) {
    throw new FleetSourceError("invalid-arguments", "--target does not apply to --check-source");
  }
  const targets = FLEET_TARGETS.filter(({ key }) => targetKeys.size === 0 || targetKeys.has(key));
  if (switchTo && (targetKeys.size !== 1 || targets[0].sshTarget === null)) {
    throw new FleetSourceError("invalid-target", "--switch-to requires exactly one explicit remote target");
  }
  if (stageOnly && (targetKeys.size === 0 || targets.some(({ sshTarget }) => sshTarget === null))) {
    throw new FleetSourceError("invalid-target", "--stage-only requires explicit remote targets");
  }
  if (checkDestinations && targets.every(({ sshTarget }) => sshTarget === null)) {
    throw new FleetSourceError("invalid-target", "--check-destinations requires a remote host");
  }
  return {
    targets,
    selection: {
      sourceRoot: resolve(sourceRoot),
      expectedRevision,
      installedLink: resolve(values.get("--installed-link") ?? join(HOME, ".agentskills")),
    },
    checkSource,
    checkDestinations,
    stageOnly,
    checkoutSwitch: switchTo && previousRevision ? { switchTo, previousRevision, rollbackSlot } : undefined,
    json,
  };
}

const FLEET_TARGETS: readonly FleetHostTarget[] = [
  {
    key: "local",
    sshTarget: null,
    user: "Apple",
    lanIp: "10.0.0.138",
    machine: {
      machineId: "macos-owner-primary",
      profile: "/Users/Apple/ai/repos/agent-skills/machines/macos-owner-primary.md",
      skillsRepository: "heymegabyte/agent-skills",
      preferredSetupAgent: "agy",
      sshHostname: "macbook-pro.megabyte.space",
      sshAlias: "macbook-pro.megabyte.space",
      paperclipUrl: "https://swarml.ink",
    },
  },
  {
    key: "zen.megabyte.space",
    sshTarget: "zen.megabyte.space",
    user: "ubuntu",
    lanIp: "10.0.0.162",
    machine: {
      machineId: "zen-linux-workstation",
      profile: "/home/ubuntu/ai/repos/agent-skills/machines/zen-linux-workstation.md",
      skillsRepository: "heymegabyte/agent-skills",
      preferredSetupAgent: "codex",
      machineRepository: "heymegabyte/zen.megabyte.space",
      machineCheckout: "/home/ubuntu/ai/repos/zen.megabyte.space",
      remoteAccess: "Owner-only Cloudflare Access tunnel + KasmVNC loopback :20 (127.0.0.1:6901/5920)",
      sshHostname: "zen.megabyte.space",
      sshAlias: "zen.megabyte.space",
      paperclipUrl: "https://swarml.ink",
    },
  },
  {
    key: "omen.megabyte.space",
    sshTarget: "omen.megabyte.space",
    user: "ubuntu",
    lanIp: "10.0.0.161",
    machine: {
      machineId: "omen-linux-workstation",
      profile: "/home/ubuntu/ai/repos/agent-skills/machines/omen-linux-workstation.md",
      skillsRepository: "heymegabyte/agent-skills",
      preferredSetupAgent: "codex",
      machineRepository: "heymegabyte/omen.megabyte.space",
      machineCheckout: "/home/ubuntu/ai/repos/omen.megabyte.space",
      remoteAccess: "Owner-only Cloudflare Access tunnel + KasmVNC loopback :20 (127.0.0.1:6901/5920)",
      sshHostname: "omen.megabyte.space",
      sshAlias: "omen.megabyte.space",
      paperclipUrl: "https://swarml.ink",
    },
  },
  {
    key: "legion.megabyte.space",
    sshTarget: "legion.megabyte.space",
    user: "ubuntu",
    lanIp: "10.0.0.143",
    machine: {
      machineId: "legion-linux-workstation",
      profile: "/home/ubuntu/ai/repos/agent-skills/machines/legion-linux-workstation.md",
      skillsRepository: "heymegabyte/agent-skills",
      preferredSetupAgent: "codex",
      machineRepository: "heymegabyte/legion.megabyte.space",
      machineCheckout: "/home/ubuntu/ai/repos/legion.megabyte.space",
      remoteAccess: "Owner-only Cloudflare Access tunnel + KasmVNC loopback :20 (127.0.0.1:8444/5920)",
      sshHostname: "legion.megabyte.space",
      sshAlias: "legion.megabyte.space",
      paperclipUrl: "https://swarml.ink",
    },
  },
  {
    key: "ubuntu.megabyte.space",
    sshTarget: "ubuntu.megabyte.space",
    user: "professormanhattan",
    lanIp: "10.0.0.156",
    machine: {
      machineId: "ubuntu-proxmox-primary",
      profile: "/home/professormanhattan/ai/repos/agent-skills/machines/ubuntu-proxmox-primary.md",
      skillsRepository: "heymegabyte/agent-skills",
      preferredSetupAgent: "codex",
      machineRepository: "ProfessorManhattan/ubuntu.megabyte.space",
      machineCheckout: "/home/professormanhattan/ai/repos/ubuntu.megabyte.space",
      remoteAccess: "Owner-only Cloudflare Access SSH; owner Mac WARP /32 SSH route; desktop VNC private",
      sshHostname: "ubuntu.megabyte.space",
      sshAlias: "ubuntu.megabyte.space",
      paperclipUrl: "https://swarml.ink",
      warpState: "/home/professormanhattan/.config/agent-fleet/warp.json",
    },
  },
];

function runSyncCommand(
  command: string,
  args: readonly string[],
  input?: string,
): { readonly status: number; readonly stdout: string; readonly stderr: string } {
  const res = spawnSync(command, args, {
    encoding: "utf8",
    input,
    timeout: 30_000,
    stdio: [input !== undefined ? "pipe" : "ignore", "pipe", "pipe"],
  });
  return {
    status: res.status ?? 1,
    stdout: typeof res.stdout === "string" ? res.stdout : "",
    stderr: typeof res.stderr === "string" ? res.stderr : "",
  };
}

function runAsyncCommand(
  command: string,
  args: readonly string[],
  input?: string,
): Promise<{ readonly status: number; readonly stdout: string; readonly stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      env: command === "git" ? localGitEnvironment() : process.env,
      stdio: [input !== undefined ? "pipe" : "ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    if (input !== undefined && child.stdin) {
      child.stdin.write(input);
      child.stdin.end();
    }
    child.on("close", (code) => {
      resolve({ status: code ?? 1, stdout, stderr });
    });
    child.on("error", (err) => {
      resolve({ status: 1, stdout, stderr: err.message });
    });
  });
}

// This is a read-only snapshot. It does not reserve the destination for a later transfer.
export const DESTINATION_CHECK = String.raw`
set -eu
export GIT_OPTIONAL_LOCKS=0
base="$HOME"
if [ "$#" -ge 2 ]; then base="$2"; fi
destination="$base/ai/repos/agent-skills"
installed="$base/.agentskills"
if [ ! -e "$destination" ] && [ ! -L "$destination" ] &&
   [ ! -e "$installed" ] && [ ! -L "$installed" ]; then
  printf '%s\n' absent
  exit
fi
if [ ! -d "$destination" ] || [ ! -L "$installed" ] ||
   [ "$(readlink "$installed")" != "$destination" ] || [ ! "$installed" -ef "$destination" ]; then
  printf '%s\n' ambiguous
  exit
fi
top=$(git -C "$destination" rev-parse --show-toplevel 2>/dev/null) || {
  printf '%s\n' ambiguous
  exit
}
if [ ! "$top" -ef "$destination" ]; then
  printf '%s\n' ambiguous
  exit
fi
revision=$(git -C "$destination" rev-parse --verify HEAD)
if [ -L "$destination" ]; then
  revisions="$base/ai/repos/.agent-skills-revisions"
  managed="$revisions/$revision"
  if [ -L "$revisions" ] || [ -L "$managed" ] ||
     [ "$(readlink "$destination")" != "$managed" ] || [ ! -d "$managed" ]; then
    printf '%s\n' ambiguous
    exit
  fi
fi
changes=$(git -C "$destination" status --porcelain=v1 --untracked-files=normal --ignored=matching --ignore-submodules=none)
if [ -n "$changes" ]; then
  printf '%s\n' local-work
  exit
fi
if [ "$revision" = "$1" ]; then
  printf '%s\n' clean-selected
else
  printf '%s\n' different-revision
fi
`;

export const FRESH_DESTINATION_STAGE = String.raw`
set -eu
base="$HOME"
if [ "$#" -ge 1 ]; then base="$1"; fi
repos="$base/ai/repos"
mkdir -p "$repos"
umask 077
stage=$(mktemp -d "$repos/.agent-skills-stage.XXXXXXXXXX")
basename "$stage"
`;

const VERIFY_STAGED_CHECKOUT = String.raw`
verify_checkout() {
  [ -d "$1" ] && [ ! -L "$1" ] || return 1
  [ -d "$1/.git" ] && [ ! -L "$1/.git" ] || return 1
  common=$(git -C "$1" rev-parse --git-common-dir) || return 1
  case "$common" in
    /*) ;;
    *) common="$1/$common" ;;
  esac
  [ "$common" -ef "$1/.git" ] || return 1
  # Moving a main checkout would strand registrations, including offline worktrees.
  registry="$1/.git/worktrees"
  if [ -e "$registry" ] || [ -L "$registry" ]; then
    [ -d "$registry" ] && [ ! -L "$registry" ] || return 1
    registration=$(find "$registry" -mindepth 1 -print -quit) || return 1
    [ -z "$registration" ] || return 1
  fi
  top=$(git -C "$1" rev-parse --show-toplevel) || return 1
  [ "$top" -ef "$1" ] || return 1
  revision=$(git -C "$1" rev-parse --verify HEAD) || return 1
  [ "$revision" = "$2" ] || return 1
  changes=$(git -C "$1" status --porcelain=v1 --untracked-files=normal --ignored=matching --ignore-submodules=none) || return 1
  [ -z "$changes" ]
}
`;

export const FRESH_DESTINATION_ACTIVATE = String.raw`
set -eu
export GIT_OPTIONAL_LOCKS=0
base="$HOME"
if [ "$#" -ge 3 ]; then base="$3"; fi
repos="$base/ai/repos"
stage_parent="$repos/$2"
stage="$stage_parent/checkout"
destination="$repos/agent-skills"
installed="$base/.agentskills"
${VERIFY_STAGED_CHECKOUT}
[[ "$2" =~ ^\.agent-skills-stage\.[a-zA-Z0-9]{10}$ ]]
[ ! -L "$stage_parent" ]
verify_checkout "$stage" "$1"
if [ -e "$installed" ] || [ -L "$installed" ]; then exit 1; fi
mv -T --no-clobber -- "$stage" "$destination"
[ ! -e "$stage" ]
ln -sT -- "$destination" "$installed"
rmdir -- "$stage_parent"
`;

async function checkFleetDestinations(revision: string, targets: readonly FleetHostTarget[]) {
  const states = new Set(["absent", "ambiguous", "local-work", "clean-selected", "different-revision"]);
  return Promise.all(targets.flatMap(({ key, sshTarget }) => sshTarget === null ? [] : [{ key, sshTarget }]).map(async (target) => {
    const result = await runAsyncCommand("ssh", [
      "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
      "-o", "ServerAliveInterval=5", "-o", "ServerAliveCountMax=2",
      target.sshTarget, `bash -s -- ${revision}`,
    ], DESTINATION_CHECK);
    const output = result.stdout.trim();
    const state = result.status === 0 && states.has(output) ? output : "unavailable";
    return { host: target.key, state };
  }));
}

export const RETAIN_FLEET_STAGE = String.raw`
set -eu
export GIT_OPTIONAL_LOCKS=0
base="$HOME"
if [ "$#" -ge 3 ]; then base="$3"; fi
repos="$base/ai/repos"
revisions="$repos/.agent-skills-revisions"
retained="$revisions/$1"
${VERIFY_STAGED_CHECKOUT}
if [ "$2" != check ]; then
  [[ "$2" =~ ^\.agent-skills-stage\.[a-zA-Z0-9]{10}$ ]]
fi
[ ! -L "$revisions" ]
if [ -e "$retained" ] || [ -L "$retained" ]; then
  verify_checkout "$retained" "$1"
  printf '%s\n' retained
  exit
fi
if [ "$2" = check ]; then
  printf '%s\n' absent
  exit
fi
stage_parent="$repos/$2"
[ ! -L "$stage_parent" ]
verify_checkout "$stage_parent/checkout" "$1"
umask 077
mkdir -p "$revisions"
mv -T --no-clobber -- "$stage_parent/checkout" "$retained"
[ ! -e "$stage_parent/checkout" ]
rmdir -- "$stage_parent"
printf '%s\n' retained
`;

async function transferFleetStage(host: string, source: SourceSelectionReceipt): Promise<string> {
  const revision = source.actualRevision;
  const staged = await runAsyncCommand("ssh", [host, "bash -s"], FRESH_DESTINATION_STAGE);
  const name = staged.stdout.trim();
  if (staged.status !== 0 || !/^\.agent-skills-stage\.[a-zA-Z0-9]{10}$/.test(name)) {
    throw new FleetSourceError("destination-stage-failed", `${host}: could not create a private staging directory`);
  }
  const exportRoot = mkdtempSync(join(tmpdir(), "fleet-sync-export-"));
  try {
    const checkout = join(exportRoot, "checkout");
    const cloned = await runAsyncCommand("git", [
      "clone", "--no-local", "--no-checkout", "--", source.sourceRoot, checkout,
    ]);
    if (cloned.status !== 0) {
      throw new FleetSourceError("destination-export-failed", `${host}: could not export the selected Git source`);
    }
    git(checkout, ["checkout", "--detach", revision]);
    git(checkout, ["remote", "set-url", "origin", git(source.sourceRoot, ["remote", "get-url", "origin"])]);
    const transferred = await runAsyncCommand("rsync", [
      "-az",
      `${checkout}/`,
      `${host}:~/ai/repos/${name}/checkout/`,
    ]);
    if (transferred.status !== 0) {
      throw new FleetSourceError("destination-transfer-failed", `${host}: transfer failed, retained stage ${name}`);
    }
  } finally {
    rmSync(exportRoot, { recursive: true });
  }
  return name;
}

async function retainFleetStage(host: string, source: SourceSelectionReceipt): Promise<void> {
  const revision = source.actualRevision;
  const inspect = await runAsyncCommand("ssh", [host, `bash -s -- ${revision} check`], RETAIN_FLEET_STAGE);
  if (inspect.status === 0 && inspect.stdout.trim() === "retained") return;
  if (inspect.status !== 0 || inspect.stdout.trim() !== "absent") {
    throw new FleetSourceError("destination-stage-check-failed", `${host}: existing staged revision could not be verified`);
  }
  const name = await transferFleetStage(host, source);
  const retained = await runAsyncCommand("ssh", [host, `bash -s -- ${revision} ${name}`], RETAIN_FLEET_STAGE);
  if (retained.status !== 0 || retained.stdout.trim() !== "retained") {
    throw new FleetSourceError("destination-stage-retention-failed", `${host}: could not retain revision, inspect stage ${name}`);
  }
}

const REMOTE_KEY_SCRIPT = `
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const cp = require("node:child_process");
const sshDir = path.join(os.homedir(), ".ssh");
fs.mkdirSync(sshDir, { recursive: true, mode: 0o700 });
fs.chmodSync(sshDir, 0o700);
const pub = path.join(sshDir, "id_ed25519.pub");
const priv = path.join(sshDir, "id_ed25519");
if (!fs.existsSync(pub)) {
  cp.execFileSync("ssh-keygen", ["-t", "ed25519", "-N", "", "-f", priv], { stdio: "ignore" });
}
process.stdout.write(fs.readFileSync(pub, "utf8").trim() + "\\n");
`;

export const GLOBAL_INSTRUCTION_SYNC = `
// B. Global doctrine files
const agDir = path.join(home, ".agentskills");
const doctrinePairs = [
  [".claude/CLAUDE.md", "CLAUDE.md"],
  [".codex/AGENTS.md", "AGENTS.md"],
  [".gemini/GEMINI.md", "GEMINI.md"],
  [".config/opencode/AGENTS.md", "AGENTS.md"],
];
for (const [destRel, srcName] of doctrinePairs) {
  const srcPath = path.join(agDir, srcName);
  const destPath = path.join(home, destRel);
  if (fs.existsSync(srcPath)) {
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, fs.readFileSync(srcPath, "utf8"));
  }
}

`;

const REMOTE_CONVERGE_SCRIPT = `
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const cp = require("node:child_process");

const rawInput = fs.readFileSync(0, "utf8");
const payload = JSON.parse(rawInput);
const home = os.homedir();

// A. ~/.config/agent-fleet/machine.json
const fleetDir = path.join(home, ".config", "agent-fleet");
fs.mkdirSync(fleetDir, { recursive: true, mode: 0o700 });
fs.writeFileSync(path.join(fleetDir, "machine.json"), JSON.stringify(payload.machine, null, 2) + "\\n");

${GLOBAL_INSTRUCTION_SYNC}
// C. cua-driver MCP across Claude, Codex, OpenCode, Gemini CLI, and Antigravity
const cuaBin = path.join(home, ".local", "bin", "cua-driver");
function upsertStdioMcpJson(relPath, keyName) {
  const filePath = path.join(home, relPath);
  let data = {};
  if (fs.existsSync(filePath)) {
    try { data = JSON.parse(fs.readFileSync(filePath, "utf8")); } catch { data = {}; }
  }
  if (!data[keyName] || typeof data[keyName] !== "object") data[keyName] = {};
  if (!data[keyName]["cua-driver"]) {
    data[keyName]["cua-driver"] = relPath === ".claude.json"
      ? { type: "stdio", command: cuaBin, args: ["mcp"], env: {} }
      : { command: cuaBin, args: ["mcp"] };
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\\n");
  }
}
upsertStdioMcpJson(".claude.json", "mcpServers");
upsertStdioMcpJson(".gemini/config/mcp_config.json", "mcpServers");
upsertStdioMcpJson(".gemini/antigravity/mcp_config.json", "mcpServers");
upsertStdioMcpJson(".gemini/settings.json", "mcpServers");

const codexToml = path.join(home, ".codex", "config.toml");
fs.mkdirSync(path.dirname(codexToml), { recursive: true });
const tomlTxt = fs.existsSync(codexToml) ? fs.readFileSync(codexToml, "utf8") : "";
if (!tomlTxt.includes("[mcp_servers.cua-driver]")) {
  const block = '\\n[mcp_servers.cua-driver]\\ncommand = "' + cuaBin + '"\\nargs = ["mcp"]\\nenabled = true\\n';
  fs.writeFileSync(codexToml, tomlTxt.trimEnd() + "\\n" + block);
}

const ocJsonc = path.join(home, ".config", "opencode", "opencode.jsonc");
if (fs.existsSync(ocJsonc)) {
  const rawTxt = fs.readFileSync(ocJsonc, "utf8");
  if (!rawTxt.includes('"cua-driver"')) {
    try {
      const stripped = rawTxt.split(/\\r?\\n/).filter((l) => !l.trim().startsWith("//")).join("\\n");
      const obj = JSON.parse(stripped);
      if (!obj.mcp || typeof obj.mcp !== "object") obj.mcp = {};
      obj.mcp["cua-driver"] = { type: "local", command: [cuaBin, "mcp"], enabled: true };
      fs.writeFileSync(ocJsonc, JSON.stringify(obj, null, 2) + "\\n");
    } catch {}
  }
}

// D. Git global identity
const curName = cp.spawnSync("git", ["config", "--global", "user.name"], { encoding: "utf8" }).stdout.trim();
const curEmail = cp.spawnSync("git", ["config", "--global", "user.email"], { encoding: "utf8" }).stdout.trim();
if (!curName) cp.spawnSync("git", ["config", "--global", "user.name", "Brian Zalewski"]);
if (!curEmail) cp.spawnSync("git", ["config", "--global", "user.email", "brian@megabyte.space"]);
cp.spawnSync("git", ["config", "--global", "init.defaultBranch", "main"]);

// E. GitHub CLI auth
const env = { ...process.env, PATH: path.join(home, ".local", "bin") + ":/opt/homebrew/bin:/usr/local/bin:" + (process.env.PATH || "") };
const ghStatus = cp.spawnSync("gh", ["auth", "status"], { env, encoding: "utf8" });
if (ghStatus.status !== 0 && payload.ghToken) {
  cp.spawnSync("gh", ["auth", "login", "--hostname", "github.com", "--git-protocol", "https", "--with-token"], {
    env,
    input: payload.ghToken + "\\n",
    encoding: "utf8",
  });
  cp.spawnSync("gh", ["auth", "setup-git"], { env, encoding: "utf8" });
}

// F. SSH Mesh (~/.ssh/authorized_keys + ~/.ssh/config)
const sshDir = path.join(home, ".ssh");
fs.mkdirSync(sshDir, { recursive: true, mode: 0o700 });
fs.chmodSync(sshDir, 0o700);
const akPath = path.join(sshDir, "authorized_keys");
const akLines = fs.existsSync(akPath) ? fs.readFileSync(akPath, "utf8").split(/\\r?\\n/).filter(Boolean) : [];
for (const pk of payload.publicKeys || []) {
  if (pk && !akLines.includes(pk)) akLines.push(pk);
}
fs.writeFileSync(akPath, akLines.join("\\n") + "\\n", { mode: 0o600 });
fs.chmodSync(akPath, 0o600);

const sshCfgPath = path.join(sshDir, "config");
const cfgTxt = fs.existsSync(sshCfgPath) ? fs.readFileSync(sshCfgPath, "utf8") : "";
const meshEntries = [
  ["zen.megabyte.space", "zen", "10.0.0.162", "ubuntu"],
  ["omen.megabyte.space", "omen", "10.0.0.161", "ubuntu"],
  ["legion.megabyte.space", "legion", "10.0.0.143", "ubuntu"],
  ["ubuntu.megabyte.space", "ubuntu", "10.0.0.156", "professormanhattan"],
  ["macbook-pro.megabyte.space", "macos", "10.0.0.138", "Apple"],
];
const addedBlocks = [];
for (const [fqdn, shortName, ip, usr] of meshEntries) {
  if (!cfgTxt.includes("Host " + fqdn)) {
    addedBlocks.push("Host " + fqdn + " " + shortName + "\\n  HostName " + ip + "\\n  User " + usr + "\\n  IdentityFile ~/.ssh/id_ed25519\\n  StrictHostKeyChecking accept-new\\n");
  }
}
if (addedBlocks.length > 0) {
  fs.writeFileSync(sshCfgPath, cfgTxt.trimEnd() + "\\n\\n# Fleet LAN SSH Mesh\\n" + addedBlocks.join("\\n") + "\\n", { mode: 0o600 });
  fs.chmodSync(sshCfgPath, 0o600);
}

// G. Cloudflare WARP Zero Trust CA
if (payload.cloudflareCertPem) {
  const caDir = path.join(home, ".config", "agent-fleet", "ca");
  fs.mkdirSync(caDir, { recursive: true });
  fs.writeFileSync(path.join(caDir, "cloudflare-warp-zt.pem"), payload.cloudflareCertPem + "\\n");
}
if (payload.cloudflareCaScriptBase64) {
  const scriptPath = path.join(home, ".local", "bin", "ensure-cloudflare-zt-ca.sh");
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.writeFileSync(scriptPath, Buffer.from(payload.cloudflareCaScriptBase64, "base64"), { mode: 0o755 });
  fs.chmodSync(scriptPath, 0o755);
  cp.spawnSync(scriptPath, [], { env, encoding: "utf8" });
}

process.stdout.write("Converged " + os.hostname() + "\\n");
`;

async function main(args: readonly string[] = process.argv.slice(2)): Promise<void> {
  const parsed = parseSourceSelection(args);
  const sourceReceipt = verifyFleetSource(parsed.selection);
  if (parsed.checkSource) {
    process.stdout.write(parsed.json ? `${JSON.stringify(sourceReceipt)}\n` : `source verified: ${sourceReceipt.actualRevision}\n`);
    return;
  }
  if (parsed.checkoutSwitch) {
    const { key, sshTarget } = parsed.targets[0];
    if (sshTarget === null) throw new FleetSourceError("invalid-target", "checkout switch requires a remote host");
    const { switchTo, previousRevision, rollbackSlot } = parsed.checkoutSwitch;
    const script = git(sourceReceipt.sourceRoot, ["show", `${sourceReceipt.actualRevision}:bin/fleet-checkout-switch.py`]);
    const argv = ["python3", "-", "--revision", switchTo, "--previous-revision", previousRevision];
    if (rollbackSlot) argv.push("--rollback-slot", rollbackSlot);
    const changed = await runAsyncCommand("ssh", [
      "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
      "-o", "ServerAliveInterval=5", "-o", "ServerAliveCountMax=2", sshTarget, argv.join(" "),
    ], `${script}\n`);
    if (changed.status !== 0) {
      throw new FleetSourceError("destination-switch-failed", `${key}: ${changed.stderr.trim() || "switch refused or unreachable"}`);
    }
    const receipt = { host: key, ...JSON.parse(changed.stdout) };
    process.stdout.write(parsed.json ? `${JSON.stringify(receipt)}\n` : `${key}: ${receipt.state} ${receipt.revision} (slot ${receipt.slot})\n`);
    return;
  }
  if (parsed.stageOnly) {
    for (const target of parsed.targets) {
      if (target.sshTarget === null) continue;
      await retainFleetStage(target.sshTarget, sourceReceipt);
      process.stdout.write(parsed.json
        ? `${JSON.stringify({ host: target.key, revision: sourceReceipt.actualRevision, state: "staged" })}\n`
        : `${target.key}: staged ${sourceReceipt.actualRevision} without activation\n`);
    }
    return;
  }
  const destinations = await checkFleetDestinations(sourceReceipt.actualRevision, parsed.targets);
  const blocked = destinations.filter(({ state }) => state !== "absent" && state !== "clean-selected");
  if (parsed.checkDestinations) {
    process.stdout.write(parsed.json
      ? `${JSON.stringify({ revision: sourceReceipt.actualRevision, destinations })}\n`
      : destinations.map(({ host, state }) => `${host}: ${state}\n`).join(""));
    if (blocked.length > 0) process.exitCode = 1;
    return;
  }
  if (blocked.length > 0) {
    throw new FleetSourceError("destination-review-required", blocked.map(({ host, state }) => `${host}: ${state}`).join(", "));
  }
  process.stdout.write(`Source verified: ${sourceReceipt.sourceRoot}@${sourceReceipt.actualRevision}\n`);
  const ghToken = runSyncCommand("gh", ["auth", "token"]).stdout.trim();
  const installDoctorRepo = join(HOME, "emdash", "repositories", "install.doctor");
  const cfCaScriptPath = join(installDoctorRepo, "home", "dot_local", "bin", "executable_ensure-cloudflare-zt-ca.sh");
  const cloudflareCaScriptBase64 = existsSync(cfCaScriptPath)
    ? readFileSync(cfCaScriptPath).toString("base64")
    : "";

  const cloudflareCertPem = runSyncCommand("ssh", [
    "ubuntu.megabyte.space",
    "cat /usr/local/share/ca-certificates/cloudflare-warp-zt.crt 2>/dev/null || cat /etc/ssl/certs/Cloudflare_CA.pem 2>/dev/null || true",
  ]).stdout.trim();

  const publicKeys: string[] = [];
  for (const target of parsed.targets) {
    const res =
      target.sshTarget === null
        ? runSyncCommand("node", ["-e", REMOTE_KEY_SCRIPT])
        : runSyncCommand("ssh", [
            target.sshTarget,
            `export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/share/mise/shims:$PATH"; node -e '${REMOTE_KEY_SCRIPT.replaceAll("'", "'\\''")}'`,
          ]);
    const key = res.stdout.trim();
    if (key) {
      publicKeys.push(key);
    }
  }
  process.stdout.write(`Collected ${publicKeys.length} SSH public keys across fleet\n`);

  await Promise.all(
    parsed.targets.map(async (target) => {
      if (target.sshTarget === null) {
        const localLink = join(HOME, "ai", "repos", "agent-skills");
        mkdirSync(dirname(localLink), { recursive: true });
        if (!existsSync(localLink)) {
          symlinkSync(sourceReceipt.sourceRoot, localLink);
        }
        process.stdout.write(`agentskills: local linked from ${sourceReceipt.actualRevision}\n`);
        return;
      }
      const revision = sourceReceipt.actualRevision;
      const host = target.sshTarget;
      const expected = destinations.find(({ host: key }) => key === target.key)?.state;
      const checked = await runAsyncCommand("ssh", [host, `bash -s -- ${revision}`], DESTINATION_CHECK);
      if (checked.status !== 0 || checked.stdout.trim() !== expected) {
        throw new FleetSourceError("destination-changed", `${target.key}: destination changed after preflight`);
      }
      if (expected === "clean-selected") {
        process.stdout.write(`agentskills: ${target.key} already at ${revision}\n`);
        return;
      }
      const name = await transferFleetStage(host, sourceReceipt);
      const activated = await runAsyncCommand("ssh", [host, `bash -s -- ${revision} ${name}`], FRESH_DESTINATION_ACTIVATE);
      if (activated.status !== 0) {
        throw new FleetSourceError("destination-activation-failed", `${target.key}: activation stopped, inspect stage ${name} and installed link`);
      }
      process.stdout.write(`agentskills: ${target.key} installed from ${revision}\n`);
    }),
  );

  const convergeResults = await Promise.all(
    parsed.targets.map(async (target) => {
      const payload: RemoteConvergencePayload = {
        machine: target.machine,
        ghToken,
        publicKeys,
        cloudflareCertPem,
        cloudflareCaScriptBase64,
      };
      const serialized = JSON.stringify(payload);
      const res =
        target.sshTarget === null
          ? await runAsyncCommand("node", ["-e", REMOTE_CONVERGE_SCRIPT], serialized)
          : await runAsyncCommand(
              "ssh",
              [
                target.sshTarget,
                `export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/share/mise/shims:$PATH"; node -e '${REMOTE_CONVERGE_SCRIPT.replaceAll("'", "'\\''")}'`,
              ],
              serialized,
            );
      return `${target.key}: ${res.stdout.trim() || res.stderr.trim()}`;
    }),
  );

  for (const line of convergeResults) {
    process.stdout.write(`${line}\n`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main().catch((error) => {
    const managed = error instanceof FleetSourceError
      ? error
      : new FleetSourceError("unexpected-error", error instanceof Error ? error.message : String(error));
    const json = process.argv.includes("--json");
    process.stderr.write(json
      ? `${JSON.stringify({ ok: false, classification: managed.classification, message: managed.message })}\n`
      : `${managed.classification}: ${managed.message}\n`);
    process.exitCode = 1;
  });
}
