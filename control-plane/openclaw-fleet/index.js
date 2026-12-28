import fs, { constants } from "node:fs";
import { isAbsolute, join } from "node:path";
import { createGraphHarness } from "./graph-harness.mjs";
import { createGraphWorker } from "./graph-worker.mjs";
import { fileURLToPath } from "node:url";

function absolutePath(value) {
  return typeof value === "string" && isAbsolute(value) && !value.includes("\0")
    && !value.split("/").some(part => part === "." || part === "..");
}

function readPrivateConfig(path) {
  const limit = 16384;
  if (!absolutePath(path)) throw new Error("Invalid graph configuration path");
  const fd = fs.openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK | constants.O_NOCTTY);
  try {
    const info = fs.fstatSync(fd);
    if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o077) !== 0
      || info.size === 0 || info.size > limit) {
      throw new Error("Graph harness requires a private host configuration file");
    }
    const bytes = Buffer.alloc(limit + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const count = fs.readSync(fd, bytes, offset, bytes.length - offset, null);
      if (!count) break;
      offset += count;
    }
    if (offset !== info.size) throw new Error("Graph harness configuration size changed");
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset)));
  } finally {
    fs.closeSync(fd);
  }
}

function registerGraphHarness(api, configPath) {
  const config = readPrivateConfig(configPath);
  const paths = ["admissionRoot", "stateRoot", "socketRoot", "logRoot", "graphBinary",
    "profileRoot", "providerSocket", "bubblewrap", "runtimeRoot"];
  const credentials = ["subscriptionAuthFile", "liteLlmCredentialFile", "deepSeekCredentialFile"];
  if (!config || !paths.every(name => absolutePath(config[name]))
    || !credentials.every(name => config[name] === undefined || absolutePath(config[name]))
    || !Array.isArray(config.protectedRoots) || !config.protectedRoots.length
    || !config.protectedRoots.every(absolutePath)) {
    throw new Error("Invalid graph harness paths");
  }
  const { runtimeRoot, model = "codex", liteLlmCredentialFile, deepSeekCredentialFile, subscriptionAuthFile } = config;
  api.registerAgentHarness(createGraphHarness({
    admission: {
      admissionRoot: config.admissionRoot, stateRoot: config.stateRoot, socketRoot: config.socketRoot,
      graphBinary: config.graphBinary, validator: join(runtimeRoot, "bin", "context-graph-query.ts"),
    },
    logRoot: config.logRoot, model,
    launch: createGraphWorker({
      bubblewrap: config.bubblewrap, runtimeRoot, profileRoot: config.profileRoot,
      providerSocket: config.providerSocket, subscriptionAuthFile, liteLlmCredentialFile, deepSeekCredentialFile, model,
      protectedRoots: [config.admissionRoot, config.stateRoot, ...config.protectedRoots],
    }),
  }));
}

export default {
  id: "fleet-cli",
  name: "Megabyte Fleet CLI",
  register(api) {
    api.registerCliBackend({
      id: "fleet-cli",
      ownsNativeCompaction: true,
      config: {
        command: process.execPath || "node",
        args: [fileURLToPath(new URL("./cli.mjs", import.meta.url))],
        input: "stdin",
        output: "json",
        modelArg: "--provider-model",
        sessionMode: "none",
        sessionIdFields: ["session_id", "thread_id", "sessionId"],
        systemPromptFileArg: "--system-prompt-file",
        systemPromptWhen: "always",
        systemPromptMode: "append",
        serialize: false,
        clearEnv: [
          "ANTHROPIC_API_KEY",
          "ANTHROPIC_AUTH_TOKEN",
          "OPENAI_API_KEY",
          "OPENAI_BASE_URL",
          "ANTHROPIC_BASE_URL",
          "CLAUDE_CODE_OAUTH_TOKEN",
        ],
      },
    });
    const configPath = process.env.EMDASH_GRAPH_HARNESS_CONFIG;
    if (configPath) {
      try {
        registerGraphHarness(api, configPath);
      } catch {
        api.logger?.error?.("Fleet graph harness configuration rejected");
      }
    }
  },
};
