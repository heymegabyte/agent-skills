import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

function overlaps(left, right) {
  const within = (parent, child) => {
    const path = relative(parent, child);
    return !path || (path !== ".." && !path.startsWith(".." + sep));
  };
  return within(left, right) || within(right, left);
}

export function createGraphWorker({ bubblewrap, runtimeRoot, profileRoot, protectedRoots }) {
  return async ({ checkout, endpoint, prompt, runId, logDir, deadlineEpoch, signal, assertCurrent }) => {
    const [work, socket, runtime, profile, logParent, node, ...protectedPaths] = await Promise.all([
      checkout, endpoint, runtimeRoot, profileRoot, dirname(logDir), process.execPath, ...protectedRoots,
    ].map((path) => realpath(path)));
    if ([work, socket, runtime, profile, logParent].some((mount) =>
      protectedPaths.some((protectedPath) => overlaps(mount, protectedPath)))) {
      throw new Error("Worker mount overlaps protected gateway state");
    }
    const logs = join(logParent, runId);
    await mkdir(logs, { mode: 0o700 });
    const home = await mkdtemp(join(logs, "home-"));
    try {
      await cp(profile, home, { recursive: true, verbatimSymlinks: true });
      signal?.throwIfAborted();
      assertCurrent();
      const timeout = Math.floor(deadlineEpoch * 1000 - Date.now());
      if (timeout <= 0) throw new Error("Graph worker deadline expired before launch");
      const args = [
        "--unshare-all", "--die-with-parent", "--new-session", "--clearenv",
        "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
        "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
        "--dev", "/dev", "--proc", "/proc", "--tmpfs", "/tmp",
        "--ro-bind", node, node, "--ro-bind", runtime, runtime,
        "--ro-bind", socket, "/graph", "--bind", work, work,
        "--bind", logs, logs, "--chdir", work,
        "--setenv", "PATH", "/usr/bin:/bin",
        "--setenv", "HOME", home,
        "--setenv", "AI_RUN_ID", runId,
        "--setenv", "AI_RUN_WORKSPACE", work,
        "--setenv", "AI_RUN_LOG_DIR", logs,
        "--setenv", "AI_RUN_DEADLINE_EPOCH", String(deadlineEpoch),
        "--setenv", "EMDASH_CONTEXT_GRAPH_SOCKET", "/graph/graph.sock",
        node, join(runtime, "control-plane", "openclaw-fleet", "cli.mjs"), "--provider-model", "codex",
      ];
      return await new Promise((resolve, reject) => {
        const child = execFile(bubblewrap, args, { timeout, signal, maxBuffer: 1024 * 1024 }, (error, stdout) => {
          if (error) {
            if (Number.isInteger(error.code)) resolve({ exitCode: error.code });
            else reject(error);
            return;
          }
          try {
            const output = JSON.parse(stdout);
            resolve({ exitCode: 0, result: output.result });
          } catch {
            reject(new Error("Isolated worker returned invalid fleet output"));
          }
        });
        child.stdin.on("error", (error) => {
          if (error.code !== "EPIPE") reject(error);
        });
        child.stdin.end(prompt);
      });
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  };
}
