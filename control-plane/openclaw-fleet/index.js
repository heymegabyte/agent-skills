import { lstatSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { createGraphHarness } from "./graph-harness.mjs";
import { createGraphWorker } from "./graph-worker.mjs";
import { fileURLToPath } from "node:url";

function registerGraphHarness(api, configPath) {
  if (!isAbsolute(configPath)) throw new Error("Graph harness configuration path must be absolute");
  const info = lstatSync(configPath);
  if (!info.isFile() || info.uid !== process.getuid()
    || (info.mode & 0o077) !== 0 || info.size > 16384) {
    throw new Error("Graph harness requires a private host configuration file");
  }
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  const paths = ["admissionRoot", "stateRoot", "socketRoot", "logRoot", "graphBinary",
    "profileRoot", "providerSocket", "bubblewrap", "runtimeRoot"];
  if (!config || !paths.every((name) => typeof config[name] === "string" && isAbsolute(config[name]))
    || (config.subscriptionAuthFile !== undefined
      && (typeof config.subscriptionAuthFile !== "string" || !isAbsolute(config.subscriptionAuthFile)))
    || !Array.isArray(config.protectedRoots) || !config.protectedRoots.length
    || !config.protectedRoots.every((path) => typeof path === "string" && isAbsolute(path))) {
    throw new Error("Invalid graph harness paths");
  }
  const { runtimeRoot, model = "codex", liteLlmCredentialFile, subscriptionAuthFile } = config;
  if (!["codex", "opencode-deepseek"].includes(model)
    || (model === "opencode-deepseek" && (typeof liteLlmCredentialFile !== "string"
      || !isAbsolute(liteLlmCredentialFile) || subscriptionAuthFile !== undefined))
    || (model === "codex" && liteLlmCredentialFile !== undefined)) {
    throw new Error("Invalid graph harness model or credential source");
  }
  api.registerAgentHarness(createGraphHarness({
    admission: {
      admissionRoot: config.admissionRoot, stateRoot: config.stateRoot, socketRoot: config.socketRoot,
      graphBinary: config.graphBinary, validator: join(runtimeRoot, "bin", "context-graph-query.ts"),
    },
    logRoot: config.logRoot, model,
    launch: createGraphWorker({
      bubblewrap: config.bubblewrap, runtimeRoot, profileRoot: config.profileRoot,
      providerSocket: config.providerSocket, subscriptionAuthFile, liteLlmCredentialFile, model,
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
