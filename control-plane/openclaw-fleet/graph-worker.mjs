import { execFile, execFileSync } from "node:child_process";
import { constants } from "node:fs";
import { access, cp, lstat, mkdir, mkdtemp, open, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

function overlaps(left, right) {
  const within = (parent, child) => {
    const path = relative(parent, child);
    return !path || (path !== ".." && !path.startsWith(".." + sep));
  };
  return within(left, right) || within(right, left);
}

const commitBundle = `
  base=$1; bundle=$2; shift 2
  "$@" || exit "$?"
  git status --porcelain=v1 --untracked-files=normal > "\${bundle}.status" || exit "$?"
  if test -s "\${bundle}.status"; then
    echo "Isolated worker left uncommitted changes" >&2
    exit 1
  fi
  rm -- "\${bundle}.status"
  head=$(git rev-parse --verify HEAD) || exit "$?"
  if test "$head" != "$base"; then
    git merge-base --is-ancestor "$base" "$head" || exit "$?"
    git bundle create "$bundle" HEAD "^$base" || exit "$?"
  fi
`;

const providerRelay = `
  /usr/bin/socat TCP4-LISTEN:18443,bind=127.0.0.1,reuseaddr,fork UNIX-CONNECT:/provider-egress.sock &
  relay=$!
  trap 'kill "$relay" 2>/dev/null || true; wait "$relay" 2>/dev/null || true' EXIT
  sleep .2
  kill -0 "$relay" || exit 1
  "$@"
`;

async function readPrivateCredential(path) {
  const source = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK | constants.O_NOCTTY);
  try {
    const info = await source.stat();
    if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o077) !== 0
      || info.size === 0 || info.size > 65536) {
      throw new Error("Graph worker requires a private credential file");
    }
    const bytes = Buffer.alloc(info.size + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesRead } = await source.read(bytes, offset, bytes.length - offset, null);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset !== info.size) throw new Error("Graph worker credential size changed");
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset));
    } catch {
      throw new Error("Invalid graph worker credential encoding");
    }
  } finally {
    await source.close();
  }
}

async function executableRtk(home) {
  const path = join(home, ".local/bin/rtk");
  try {
    if (!(await lstat(path)).isFile()) return false;
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

const loadLiteLlmCredential = `
  FLEET_OPENCODE_DEEPSEEK_LITELLM_API_KEY=$(cat "$HOME/.fleet-litellm-key") || exit 1
  test -n "$FLEET_OPENCODE_DEEPSEEK_LITELLM_API_KEY" || exit 1
  rm -- "$HOME/.fleet-litellm-key" || exit 1
  export FLEET_OPENCODE_DEEPSEEK_LITELLM_API_KEY
  exec "$@"
`;

export function createGraphWorker({ bubblewrap, runtimeRoot, profileRoot, protectedRoots, providerSocket, subscriptionAuthFile,
  model = "codex", liteLlmCredentialFile, deepSeekCredentialFile }) {
  const strictOpenCode = model === "opencode-deepseek";
  const strictClaude = model === "claude-deepseek";
  if (!["codex", "opencode-deepseek", "claude-deepseek"].includes(model)
    || (strictOpenCode ? !liteLlmCredentialFile : liteLlmCredentialFile !== undefined)
    || (strictClaude ? !deepSeekCredentialFile : deepSeekCredentialFile !== undefined)
    || (model !== "codex" && (!providerSocket || subscriptionAuthFile !== undefined))) {
    throw new Error("Invalid graph worker model or credential source");
  }
  const credential = liteLlmCredentialFile ?? deepSeekCredentialFile ?? subscriptionAuthFile;
  return async ({ checkout, endpoint, prompt, runId, logDir, deadlineEpoch, signal, assertCurrent }) => {
    const [work, socket, runtime, profile, logParent, node, ...protectedPaths] = await Promise.all([
      checkout, endpoint, runtimeRoot, profileRoot, dirname(logDir), process.execPath, ...protectedRoots,
    ].map((path) => realpath(path)));
    const dotGit = await lstat(join(work, ".git")).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    let linkedGit;
    if (dotGit?.isFile()) {
      const git = (...args) => execFileSync("/usr/bin/git", ["-C", work, ...args], {
        encoding: "utf8", timeout: 5000, maxBuffer: 8192,
      }).trim();
      const [common, gitDir] = await Promise.all([
        realpath(git("rev-parse", "--path-format=absolute", "--git-common-dir")),
        realpath(git("rev-parse", "--absolute-git-dir")),
      ]);
      const entry = relative(join(common, "worktrees"), gitDir);
      if (!entry || entry === ".." || entry.startsWith(".." + sep) || entry.includes(sep)) {
        throw new Error("Unsupported linked Git metadata layout");
      }
      linkedGit = { common, base: git("rev-parse", "--verify", "HEAD") };
    }
    const relay = providerSocket === undefined ? undefined : await realpath(providerSocket);
    if (relay && !(await lstat(relay)).isSocket()) throw new Error("Provider relay must be a Unix socket");
    if (credential) protectedPaths.push(await realpath(dirname(credential)));
    const exposed = [work, socket, runtime, profile, logParent];
    if (relay) exposed.push(relay);
    if (linkedGit) exposed.push(linkedGit.common);
    if (exposed.some((mount) =>
      protectedPaths.some((protectedPath) => overlaps(mount, protectedPath)))) {
      throw new Error("Worker mount overlaps protected gateway state");
    }
    const logs = join(logParent, runId);
    await mkdir(logs, { mode: 0o700 });
    const home = await mkdtemp(join(logs, "home-"));
    try {
      await cp(profile, home, { recursive: true, verbatimSymlinks: true });
      if (subscriptionAuthFile) {
        const auth = await readPrivateCredential(subscriptionAuthFile);
        let mode;
        try {
          mode = JSON.parse(auth)?.auth_mode;
        } catch {
          throw new Error("Invalid Codex subscription credential format");
        }
        if (mode !== "chatgpt") throw new Error("Graph worker requires a ChatGPT subscription credential");
        const directory = join(home, ".codex");
        if (!(await lstat(directory)).isDirectory()) throw new Error("Invalid staged Codex profile directory");
        await writeFile(join(directory, "auth.json"), auth, { flag: "wx", mode: 0o600 });
      }
      const strictProfile = strictOpenCode ? {
        FLEET_OPENCODE_DEEPSEEK_EXECUTABLE: join(home, ".local/bin/opencode"),
        FLEET_OPENCODE_DEEPSEEK_CONFIG: join(home, ".config/opencode/opencode.jsonc"),
        EMDASH_CONTEXT_OPENCODE_PLUGIN: join(home, ".local/share/fleet-context/opencode/plugin.js"),
      } : strictClaude ? {
        CR_HOME: join(home, ".fleet-claw-router"),
        EMDASH_CLAUDE_CONTEXT_SERVER: join(home, ".local/share/fleet-context/claude/server.mjs"),
      } : {};
      if (strictOpenCode) {
        for (const [path, mode] of [
          [strictProfile.FLEET_OPENCODE_DEEPSEEK_EXECUTABLE, constants.X_OK],
          [join(home, ".local/bin/rtk"), constants.X_OK],
          [strictProfile.FLEET_OPENCODE_DEEPSEEK_CONFIG, constants.R_OK],
          [strictProfile.EMDASH_CONTEXT_OPENCODE_PLUGIN, constants.R_OK],
        ]) {
          if (!(await lstat(path)).isFile()) throw new Error("Invalid staged OpenCode profile file");
          await access(path, mode);
        }
        const key = (await readPrivateCredential(liteLlmCredentialFile)).trim();
        if (!key || /[\s\0]/.test(key)) throw new Error("Invalid scoped LiteLLM credential format");
        await writeFile(join(home, ".fleet-litellm-key"), key, { flag: "wx", mode: 0o600 });
      }
      if (strictClaude) {
        for (const file of ["cr", "claude", "rtk"]) {
          const path = join(home, ".local/bin", file);
          if (!(await lstat(path)).isFile()) throw new Error("Invalid staged Claude profile executable");
          await access(path, constants.X_OK);
        }
        if (!(await lstat(strictProfile.EMDASH_CLAUDE_CONTEXT_SERVER)).isFile()) {
          throw new Error("Invalid staged Claude Context Mode server");
        }
        const key = (await readPrivateCredential(deepSeekCredentialFile)).trim();
        if (!key || /[\s\0]/.test(key)) throw new Error("Invalid scoped DeepSeek credential format");
        await mkdir(strictProfile.CR_HOME, { mode: 0o700 });
        await mkdir(join(strictProfile.CR_HOME, "logs"), { mode: 0o700 });
        await writeFile(join(strictProfile.CR_HOME, "config.json"), JSON.stringify({
          accounts: [{ name: "deepseek", kind: "backend", provider: "claude", enabled: true, baseUrl: "https://api.deepseek.com/anthropic",
            model: "deepseek-chat", apiKey: key }],
        }), { flag: "wx", mode: 0o600 });
      }
      const launcher = [node, join(runtime, "control-plane", "openclaw-fleet", "cli.mjs"), "--provider-model", model];
      if (strictOpenCode) launcher.unshift("/bin/sh", "-c", loadLiteLlmCredential, "graph-opencode");
      const worker = linkedGit
        ? ["/bin/sh", "-c", commitBundle, "graph-worker", linkedGit.base, join(logs, "worker.bundle"), ...launcher]
        : launcher;
      const command = relay ? ["/bin/sh", "-c", providerRelay, "graph-provider", ...worker] : worker;
      const rtkEnabled = model !== "codex" || await executableRtk(home);
      signal?.throwIfAborted();
      assertCurrent();
      const timeout = Math.floor(deadlineEpoch * 1000 - Date.now());
      if (!Number.isFinite(deadlineEpoch) || timeout <= 0 || timeout > 2_147_483_647) {
        throw new Error("Graph worker deadline invalid or expired before launch");
      }
      const args = [
        "--unshare-all", "--die-with-parent", "--new-session", "--clearenv",
        "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
        "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
        "--dev", "/dev", "--proc", "/proc", "--tmpfs", "/tmp",
        "--ro-bind", node, node, "--ro-bind", runtime, runtime,
        "--ro-bind", socket, "/graph", "--bind", work, work,
        "--bind", logs, logs, "--chdir", work,
        "--setenv", "PATH", strictClaude ? join(home, ".local/bin") + ":/usr/bin:/bin" : "/usr/bin:/bin",
        "--setenv", "HOME", home,
        "--setenv", "AI_RUN_ID", runId,
        "--setenv", "AI_RUN_WORKSPACE", work,
        "--setenv", "AI_RUN_LOG_DIR", logs,
        "--setenv", "AI_RUN_DEADLINE_EPOCH", String(deadlineEpoch),
        "--setenv", "EMDASH_CONTEXT_GRAPH_SOCKET", "/graph/graph.sock",
        ...(rtkEnabled ? ["--setenv", "EMDASH_RTK_ENABLE", "1"] : []),
        ...Object.entries(strictProfile).flatMap(([key, value]) => ["--setenv", key, value]),
        ...(relay ? [
          "--ro-bind", relay, "/provider-egress.sock",
          "--ro-bind", "/etc/ssl/certs", "/etc/ssl/certs",
          "--setenv", "HTTPS_PROXY", "http://127.0.0.1:18443",
        ] : []),
        ...(linkedGit ? ["--overlay-src", linkedGit.common, "--tmp-overlay", linkedGit.common] : []),
        ...command,
      ];
      let closed;
      const outcome = new Promise((resolve, reject) => {
        const child = execFile(bubblewrap, args, { timeout, signal, maxBuffer: 1024 * 1024 }, (error, stdout) => {
          if (error) {
            if (Number.isInteger(error.code)) resolve({ exitCode: error.code });
            else reject(error);
            return;
          }
          try {
            const output = JSON.parse(stdout);
            if (typeof output?.result !== "string" || !output.result.trim()) {
              reject(new Error("Isolated worker returned invalid fleet output"));
              return;
            }
            resolve({ exitCode: 0, result: output.result });
          } catch {
            reject(new Error("Isolated worker returned invalid fleet output"));
          }
        });
        closed = new Promise((done) => child.once("close", done));
        child.stdin.on("error", (error) => {
          if (error.code !== "EPIPE") reject(error);
        });
        child.stdin.end(prompt);
      });
      return await outcome.finally(() => closed);
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  };
}
