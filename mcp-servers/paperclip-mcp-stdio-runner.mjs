#!/usr/bin/env node
/**
 * Unified Paperclip Local Stdio MCP Runner
 *
 * Routes a named server to its built entrypoint, the local driver or a built-in
 * JSON-RPC adapter. Service availability is separate from transport startup.
 * Keep provider diagnostics off the protocol output stream.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawn, execFileSync, execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";

// Planning only. The caller must verify the local runtime, model and voice configuration.
const PIPER_FALLBACK = Object.freeze({
  provider: "piper-local",
  model: "en_US-lessac-high.onnx",
  requiresLocalVerification: true,
  availabilityVerified: false,
});

const SERVER_ID = (process.argv[2] ?? "").trim();
if (!SERVER_ID) {
  process.stderr.write("Usage: paperclip-mcp-stdio-runner.mjs <server-id>\n");
  process.exit(1);
}

const HOME_DIR = process.env.HOME || os.homedir() || "/home/professormanhattan";
process.env.HOME = HOME_DIR;

function privateSettingEnabled(envName, filename) {
  const override = process.env[envName];
  if (override !== undefined) return override === "1";
  try {
    const marker = fs.lstatSync(path.join(HOME_DIR, ".config", "emdash", filename));
    return marker.isFile() && marker.uid === process.getuid?.() && (marker.mode & 0o777) === 0o600;
  } catch {
    return false;
  }
}

const telemetryJournalEnabled = privateSettingEnabled("EMDASH_RTK_TELEMETRY_JOURNAL", "rtk-telemetry-journal");

async function spoolTelemetry(spoolFile, stream, receipt) {
  const { scrubTelemetryPayload } = await import("../bin/lib/telemetry-privacy.ts");
  const safe = scrubTelemetryPayload(receipt);
  const logsDir = path.dirname(spoolFile);
  fs.mkdirSync(logsDir, { recursive: true, mode: 0o700 });
  const { appendTelemetryReceipt, appendLegacyTelemetry } = await import("../control-plane/rtk-telemetry-journal.mjs");
  // Scores remain separate from the two trace journal streams.
  if (telemetryJournalEnabled && stream !== "score") {
    appendTelemetryReceipt(logsDir, stream, safe);
  } else {
    appendLegacyTelemetry(logsDir, [{ stream, receipt: safe }]);
  }
  return safe;
}

function rtkTraceId(id) {
  return createHash("sha256").update(id).digest("hex").slice(0, 32);
}

async function readLangfuseSpool(spoolFile, limit) {
  const recent = [];
  let totalSpooled = 0;
  function collect(line) {
    if (!line.trim()) return;
    totalSpooled++;
    if (!limit) return;
    let summary = { malformed: true };
    try {
      const row = JSON.parse(line);
      if (record(row)) {
        summary = {
          traceId: typeof row.id === "string" && /^(?!0{32})[a-f0-9]{32}$/i.test(row.id)
            ? row.id.toLowerCase()
            : row.name === "rtk-standalone-mcp" && typeof row.id === "string" &&
              /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(row.id)
              ? rtkTraceId(row.id) : null,
          timestamp: typeof row.timestamp === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(row.timestamp)
            ? row.timestamp : null,
        };
      }
    } catch {
      // Never return malformed payload text.
    }
    if (recent.length === limit) recent.shift();
    recent.push(summary);
  }
  if (telemetryJournalEnabled) {
    const { readTelemetryReceipts } = await import("../control-plane/rtk-telemetry-journal.mjs");
    for (const { stream, payload } of readTelemetryReceipts(path.dirname(spoolFile))) {
      if (stream === "langfuse") collect(payload);
    }
  } else if (fs.existsSync(spoolFile)) {
    const { createInterface } = await import("node:readline");
    const input = fs.createReadStream(spoolFile, { encoding: "utf8" });
    for await (const line of createInterface({ input, crlfDelay: Infinity })) collect(line);
  }
  return { scope: telemetryJournalEnabled ? "local-journal" : "local-jsonl", totalSpooled, recent };
}

if (!process.env.DISPLAY) {
  process.env.DISPLAY = ":0";
}
if (!process.env.NODE_EXTRA_CA_CERTS && fs.existsSync("/usr/local/share/ca-certificates/managed-warp.pem")) {
  process.env.NODE_EXTRA_CA_CERTS = "/usr/local/share/ca-certificates/managed-warp.pem";
}
if (!process.env.SSL_CERT_FILE && fs.existsSync("/etc/ssl/certs/ca-certificates.crt")) {
  process.env.SSL_CERT_FILE = "/etc/ssl/certs/ca-certificates.crt";
}

// Only file-backed credentials for the selected adapter may enter its environment.
function fleetSecret(name) {
  let fd;
  try {
    let dir = HOME_DIR;
    for (const segment of [".config", "agent-fleet", "secrets"]) {
      dir = path.join(dir, segment);
      const info = fs.lstatSync(dir);
      if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o022)) return;
    }
    fd = fs.openSync(path.join(dir, name), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const info = fs.fstatSync(fd);
    if (!info.isFile() || info.nlink !== 1 || info.uid !== process.getuid?.() ||
        (info.mode & 0o077) || info.size > 65536) return;
    const buffer = Buffer.alloc(info.size + 1);
    const length = fs.readSync(fd, buffer);
    if (length !== info.size) return;
    const value = new TextDecoder("utf8", { fatal: true }).decode(buffer.subarray(0, length)).trim();
    if (value && !/[\r\n\0]/.test(value)) return value;
  } catch {
    // Missing or unsafe files do not provide a credential.
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

const PROVIDER_KEY_MAP = {
  "stripe-hardened-mcp": ["STRIPE_LIVE_SECRET_KEY", "STRIPE_SECRET_KEY", "STRIPE_API_KEY"],
  "posthog-hardened-mcp": ["POSTHOG_PERSONAL_API_KEY", "POSTHOG_API_KEY"],
  "resend-hardened-mcp": ["RESEND_API_KEY"],
  "github-hardened-mcp": ["GITHUB_PERSONAL_TOKEN", "GITHUB_TOKEN", "GH_TOKEN"],
  "square-hardened-mcp": ["SQUARE_ACCESS_TOKEN", "SQUARE_API_KEY"],
  "twilio-hardened-mcp": ["TWILIO_AUTH_TOKEN", "TWILIO_API_KEY"],
  "bitwarden-hardened-mcp": ["BITWARDEN_ACCESS_TOKEN", "BWS_ACCESS_TOKEN"],
  "openai-hardened-mcp": ["OPENAI_API_KEY"],
};

const builtInKeys = new Map([
  ["cloudflare-mcp", ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"]],
  ["sentry-mcp", ["SENTRY_AUTH_TOKEN", "SENTRY_API_KEY", "SENTRY_ORG"]],
  ["notion-mcp", ["NOTION_API_KEY", "NOTION_TOKEN"]],
  ["gmail-mcp", ["GMAIL_MCP_OAUTH_TOKEN"]],
  ["langfuse-mcp", ["LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY"]],
  ["projectsites-mcp", ["PROJECT_SITES_API_KEY", "CF_API_TOKEN", "CF_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"]],
  ["posthog-hardened-mcp", ["POSTHOG_PROJECT_ID", "POSTHOG_ENVIRONMENT_ID"]],
]);
for (const name of builtInKeys.get(SERVER_ID) ?? []) {
  if (process.env[name]?.trim()) continue;
  const value = fleetSecret(name);
  if (value) process.env[name] = value;
}
if (Object.hasOwn(PROVIDER_KEY_MAP, SERVER_ID)) {
  const keys = PROVIDER_KEY_MAP[SERVER_ID];
  const provided = keys.map(name => process.env[name]?.trim()).find(Boolean);
  if (provided) process.env.API_KEY = provided;
  else if (!process.env.API_KEY?.trim()) {
    for (const name of keys) {
      const value = fleetSecret(name);
      if (!value) continue;
      process.env.API_KEY = value;
      break;
    }
  }
}

// github-hardened-mcp: the host `gh` login is the authoritative, always-fresh GitHub
// credential; prefer it over the vault GITHUB_* secrets, which can be stale/dead (all
// three — GITHUB_PERSONAL_TOKEN/GITHUB_TOKEN/GH_TOKEN — were 401 on 2026-12-28, leaving
// the hardened server unauthenticated). gh's token is re-read every launch so rotation
// is a non-issue for this per-launch stdio server. Guarded by gh availability: a host
// without an authed gh keeps the PROVIDER_KEY_MAP vault token (no regression).
if (SERVER_ID === "github-hardened-mcp") {
  for (const ghBin of ["gh", "/opt/homebrew/bin/gh", "/usr/local/bin/gh", "/usr/bin/gh"]) {
    try {
      const ghToken = execFileSync(ghBin, ["auth", "token"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 5000,
      }).trim();
      if (ghToken) {
        process.env.API_KEY = ghToken;
        break;
      }
    } catch {
      // gh not found at this path or not authenticated — try the next candidate,
      // then fall back to the PROVIDER_KEY_MAP value set above.
    }
  }
}

// 3. Resolve base mcp-servers directory
const CANDIDATE_BASES = [
  "/home/professormanhattan/ai/repos/agent-skills/mcp-servers",
  path.join(HOME_DIR, ".agentskills", "mcp-servers"),
];
const MCP_BASE = CANDIDATE_BASES.find((dir) => fs.existsSync(dir)) ?? CANDIDATE_BASES[0];

// 4. Handle cua-driver binary delegation
if (SERVER_ID === "cua-driver") {
  const cuaBinCandidates = [
    path.join(HOME_DIR, ".local", "bin", "cua-driver"),
    "/usr/local/bin/cua-driver",
  ];
  const cuaBin = cuaBinCandidates.find((p) => fs.existsSync(p));
  if (cuaBin) {
    const env = {};
    for (const key of ["HOME", "PATH", "USER", "LOGNAME", "LANG", "TMPDIR", "DISPLAY", "XAUTHORITY",
      "XDG_RUNTIME_DIR", "WAYLAND_DISPLAY", "DBUS_SESSION_BUS_ADDRESS"]) {
      if (process.env[key] !== undefined) env[key] = process.env[key];
    }
    const child = spawn(cuaBin, ["mcp"], { stdio: "inherit", env });
    let grace;
    const forward = signal => {
      if (grace || child.exitCode !== null || child.signalCode !== null) return;
      child.kill(signal);
      grace = setTimeout(() => child.kill("SIGKILL"), 2_000);
      grace.unref();
    };
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, forward);
    child.on("error", () => {
      process.stderr.write("Driver launch failed.\n");
      process.exitCode = 1;
    });
    child.on("close", (code) => {
      clearTimeout(grace);
      for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.off(signal, forward);
      if (!process.exitCode) process.exitCode = code ?? 1;
    });
  } else {
    unavailableProbe("cua-driver", "health_report", "Driver binary unavailable");
  }
} else if (
  [
    "skills-gateway-mcp",
    "projectsites-mcp",
    "stripe-hardened-mcp",
    "posthog-hardened-mcp",
    "resend-hardened-mcp",
    "github-hardened-mcp",
    "square-hardened-mcp",
    "twilio-hardened-mcp",
    "bitwarden-hardened-mcp",
    "openai-hardened-mcp",
  ].includes(SERVER_ID)
) {
  const entryCandidates = [
    path.join(MCP_BASE, SERVER_ID, "mcp-server", "dist", "index.js"),
    path.join(MCP_BASE, SERVER_ID, "mcp-server", "dist", "src", "index.js"),
  ];
  const entryPath = entryCandidates.find((p) => fs.existsSync(p));
  if (!entryPath) {
    process.stderr.write(`Entrypoint not found for ${SERVER_ID}\n`);
    process.exit(1);
  }
  process.argv[1] = entryPath;
  await import(pathToFileURL(entryPath).href);
} else if (SERVER_ID === "cloudflare-mcp") {
  runCloudflareMcpServer();
} else if (SERVER_ID === "sentry-mcp") {
  runSentryMcpServer();
} else if (SERVER_ID === "executor-mcp") {
  runExecutorMcpServer();
} else if (SERVER_ID === "notion-mcp") {
  runNotionMcpServer();
} else if (SERVER_ID === "gmail-mcp") {
  runGmailMcpServer();
} else if (SERVER_ID === "supabase-mcp") {
  unavailableProbe("supabase-mcp", "supabase_health", "Service probe unavailable");
} else if (SERVER_ID === "supermemory-mcp") {
  unavailableProbe("supermemory-mcp", "supermemory_health", "Service probe unavailable");
} else if (SERVER_ID === "composio-mcp") {
  unavailableProbe("composio-mcp", "composio_health", "Local status only. Composio requires an authorized interactive LiteLLM connection with personal OAuth.");
} else if (SERVER_ID === "mem0-mcp") {
  unavailableProbe("mem0-mcp", "mem0_health", "Service probe unavailable");
} else if (SERVER_ID === "shopify-mcp") {
  unavailableProbe("shopify-mcp", "shopify_health", "Service probe unavailable");
} else if (SERVER_ID === "paperclip-control-plane-mcp") {
  runPaperclipControlPlaneMcpServer();
} else if (SERVER_ID === "langfuse-mcp") {
  runLangfuseMcpServer();
} else if (SERVER_ID === "posthog-mcp") {
  runPostHogMcpServer();
} else if (SERVER_ID === "ga4-gtm-mcp") {
  runGa4GtmMcpServer();
} else if (SERVER_ID === "theme-tools-mcp") {
  runThemeToolsMcpServer();
} else if (SERVER_ID === "voicekit-mcp") {
  runVoiceKitMcpServer();
} else {
  process.stderr.write(`Unknown MCP server id: ${SERVER_ID}\n`);
  process.exit(1);
}

// ── Built-in JSON-RPC 2.0 MCP Stdio Server Helper ─────────────────────────────

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// The standalone runner uses only these JSON Schema keywords. The catalog test checks the subset.
function matchesInput(schema, value) {
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (Array.isArray(schema.type)) return schema.type.some(type => matchesInput({ ...schema, type }, value));
  switch (schema.type) {
    case "object":
      return record(value) &&
        (schema.required ?? []).every(key => Object.hasOwn(value, key)) &&
        Object.entries(value).every(([key, item]) =>
          Object.hasOwn(schema.properties ?? {}, key)
            ? matchesInput(schema.properties[key], item)
            : schema.additionalProperties !== false);
    case "array":
      return Array.isArray(value) && (!schema.items || value.every(item => matchesInput(schema.items, item)));
    case "integer":
    case "number":
      return Number.isFinite(value) && (schema.type !== "integer" || Number.isInteger(value)) &&
        value >= (schema.minimum ?? -Infinity);
    case "string":
    case "boolean":
      return typeof value === schema.type;
    default:
      return false;
  }
}

function runBuiltInMcpServer(serverName, tools, callHandler) {
  const legacy = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
  const modern = "2026-07-28";
  const versionKey = "io.modelcontextprotocol/protocolVersion";
  const capabilitiesKey = "io.modelcontextprotocol/clientCapabilities";
  const serverInfo = { name: serverName, version: "1.0.0" };
  const capabilities = { tools: {} };
  let stage = "new";
  const active = new Map();
  const clientKey = "io.modelcontextprotocol/clientInfo";
  const validClient = info => record(info) && typeof info.name === "string" && typeof info.version === "string";
  const send = message => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
  const fail = (id, code, message, data) => send({ id, error: { code, message, data } });
  const rl = readline.createInterface({ input: process.stdin, terminal: false, crlfDelay: Infinity });
  rl.on("line", async line => {
    if (!line.trim()) return;
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      return fail(null, -32700, "Parse error");
    }
    if (!record(req) || req.jsonrpc !== "2.0" || typeof req.method !== "string" ||
        "result" in req || "error" in req) return fail(null, -32600, "Invalid request");
    const { id, method, params = {} } = req;
    if (id === undefined) {
      if (!record(params) || ("_meta" in params && !record(params._meta))) return;
      if (method === "notifications/initialized" && stage === "pending") stage = "ready";
      if (method === "notifications/cancelled" && (params.reason === undefined || typeof params.reason === "string")) {
        const pending = active.get(params.requestId);
        if (pending) pending.cancelled = true;
      }
      return;
    }
    if (!(typeof id === "string" || Number.isSafeInteger(id)) || active.has(id))
      return fail(null, -32600, "Invalid request ID");
    const invalid = () => fail(id, -32602, "Invalid params");
    if (!record(params) || ("_meta" in params && !record(params._meta))) return invalid();
    const meta = params._meta ?? {};
    if ("progressToken" in meta && typeof meta.progressToken !== "string" && !Number.isFinite(meta.progressToken)) return invalid();
    if (clientKey in meta && !validClient(meta[clientKey])) return invalid();
    const perRequest = versionKey in meta || capabilitiesKey in meta || clientKey in meta || method === "server/discover";
    const cache = method === "server/discover" || method === "tools/list"
      ? { ttlMs: 0, cacheScope: "private" } : {};
    const reply = result => send({ id, result: perRequest
      ? { ...result, resultType: "complete", ...cache, _meta: { ...result._meta, "io.modelcontextprotocol/serverInfo": serverInfo } }
      : result });
    if (perRequest) {
      const requested = meta[versionKey];
      if (typeof requested !== "string" || !record(meta[capabilitiesKey])) return invalid();
      if (requested !== modern) return fail(id, -32022, "Unsupported protocol version",
        { requested, supported: [modern, ...legacy] });
      if (method === "server/discover") return reply({ supportedVersions: [modern, ...legacy], capabilities });
    } else if (method === "initialize") {
      const info = params.clientInfo;
      if (stage !== "new") return fail(id, -32600, "Already initialized");
      if (!record(params.capabilities) || !validClient(info) || typeof params.protocolVersion !== "string") return invalid();
      stage = "pending";
      const protocolVersion = legacy.includes(params.protocolVersion) ? params.protocolVersion : legacy[0];
      return reply({ protocolVersion, serverInfo, capabilities });
    } else if (method !== "ping" && stage !== "ready") {
      return invalid();
    }
    if (method === "ping") return reply({});
    if (method === "tools/list") return "cursor" in params ? invalid() : reply({ tools });
    if (method !== "tools/call") return fail(id, -32601, "Method not found");
    const tool = tools.find(item => item.name === params.name);
    const args = params.arguments === undefined ? {} : params.arguments;
    if (!tool || !matchesInput(tool.inputSchema, args)) return invalid();
    const pending = { cancelled: false };
    active.set(id, pending);
    try {
      // Process cancellation frames already queued in the same input chunk first.
      await Promise.resolve();
      if (pending.cancelled) return;
      const result = await callHandler(tool.name, args);
      // An in-flight action may have completed. Never infer rollback from cancellation.
      if (pending.cancelled) return;
      if (!record(result) || !Array.isArray(result.content)) return fail(id, -32603, "Invalid tool result");
      reply(result);
    } catch {
      if (!pending.cancelled) reply({ isError: true, content: [{ type: "text", text: "Tool execution failed" }] });
    } finally {
      active.delete(id);
    }
  });
}

function unavailableProbe(server, name, reason) {
  runBuiltInMcpServer(server, [{
    name, title: "Local adapter status", description: reason,
    inputSchema: { type: "object", properties: {} },
  }], async () => ({
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ ok: false, status: "unverified", tool: name, reason }) }],
  }));
}

// ── Cloudflare MCP Server ────────────────────────────────────────────────────

function scopedCloudflareToken() {
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!token || /[^\x21-\x7e]/.test(token)) throw new Error("Missing scoped Cloudflare token");
  return token;
}

function cfHeaders() {
  return {
    Authorization: `Bearer ${scopedCloudflareToken()}`,
    "Content-Type": "application/json",
  };
}

async function cfRequest(endpoint, init = {}) {
  if (!endpoint.startsWith("/") || endpoint.startsWith("//")) throw new Error("Expected a Cloudflare API path");
  const url = new URL("https://api.cloudflare.com/client/v4" + endpoint);
  if (!url.pathname.startsWith("/client/v4/") || url.hash) throw new Error("Invalid Cloudflare API path");
  const res = await fetch(url, {
    ...init, headers: cfHeaders(), redirect: "error", signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error("Cloudflare request failed");
  const data = await res.json();
  if (!record(data) || data.success !== true || !Object.hasOwn(data, "result") ||
      (data.errors !== undefined && (!Array.isArray(data.errors) || data.errors.length))) {
    throw new Error("Unconfirmed Cloudflare response");
  }
  return data;
}

async function cloudflareHardening(args) {
  const zones = args.zone_names;
  if (zones !== undefined && (!zones.length || zones.some(name =>
      name.length > 253 || !name.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))))) {
    return localToolError("Supply valid zone names or omit zone_names for all active zones.");
  }
  const env = { HOME: HOME_DIR };
  if (!args.dry_run) {
    env.CLOUDFLARE_API_TOKEN = scopedCloudflareToken();
    for (const name of ["NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE", "CLOUDFLARE_ACCOUNT_ID"]) {
      if (process.env[name]) env[name] = process.env[name];
    }
  }
  const script = path.resolve(import.meta.dirname, "../bin/cloudflare-free-tier-hardener.ts");
  const argv = [script, ...(args.dry_run ? ["--dry-run"] : []), "--", ...(zones ?? [])];
  let output;
  let failed = false;
  try {
    const child = await promisify(execFile)(process.execPath, argv, {
      env, encoding: "utf8", timeout: 900_000, maxBuffer: 4 * 1024 * 1024,
    });
    output = child.stdout;
  } catch (error) {
    if (error.killed || error.signal || error.code !== 1) return localToolError("Hardening interrupted. Check state before retrying.");
    output = error.stdout;
    failed = true;
  }
  const report = JSON.parse(output);
  if (!record(report)) return localToolError("Missing hardening report.");
  const preview = args.dry_run === true && report.mode === "manifest-only" && report.applied === false;
  const applied = !args.dry_run && report.mode === "api-results" && Number.isSafeInteger(report.totalZonesTargeted) &&
    report.totalZonesTargeted > 0 && report.totalZonesHardened === report.totalZonesTargeted &&
    Array.isArray(report.zones) && report.zones.length === report.totalZonesTargeted &&
    report.zones.every(row => row?.ok === true && typeof row.zoneName === "string" && row.zoneName.trim()) &&
    new Set(report.zones.map(row => row.zoneName.toLowerCase())).size === report.totalZonesTargeted &&
    (!zones || (new Set(zones.map(zone => zone.toLowerCase())).size === report.totalZonesTargeted &&
      zones.every(zone => report.zones.some(row => row.zoneName.toLowerCase() === zone.toLowerCase()))));
  const isError = failed || report.ok !== true || !(preview || applied);
  return { ...localToolText({ ...report, ok: !isError }), isError };
}

function runCloudflareMcpServer() {
  const defaultAccountId = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
  const page = { type: "integer", minimum: 1, description: "Page number, starting at 1" };
  const tools = [
    {
      name: "cloudflare_list_zones",
      title: "List Cloudflare DNS Zones",
      description: "List Cloudflare DNS zones in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          name: { type: "string", description: "Optional domain name filter" },
          page,
          per_page: { type: "integer", minimum: 1, description: "Results per page (1 to 50, default 50)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_list_workers",
      title: "List Cloudflare Workers Scripts",
      description: "List all Cloudflare Workers scripts in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          account_id: { type: "string", description: "Cloudflare Account ID (optional, defaults to org account)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_list_d1_databases",
      title: "List Cloudflare D1 Databases",
      description: "List one page of D1 serverless SQLite databases in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          page,
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_d1_query",
      title: "Query Cloudflare D1 Database",
      description: "Execute a parameterized SQL query against a Cloudflare D1 database.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          database_id: { type: "string", description: "Target D1 database UUID" },
          sql: { type: "string", description: "SQL statement to execute" },
          params: { type: "array", items: { type: "string" }, description: "Optional query bind parameters" },
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
        required: ["database_id", "sql"],
      },
    },
    {
      name: "cloudflare_list_kv_namespaces",
      title: "List Cloudflare KV Namespaces",
      description: "List one page of Workers KV namespaces in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          page,
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_purge_cache",
      title: "Purge Cloudflare CDN Cache",
      description: "Supply either purge_everything=true or a nonempty list of absolute HTTP(S) files.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          zone_id: { type: "string", description: "Target Cloudflare Zone ID" },
          purge_everything: { type: "boolean", description: "Set true to purge all cached assets" },
          files: { type: "array", items: { type: "string" }, description: "Optional list of URLs to purge" },
        },
        required: ["zone_id"],
      },
    },
    {
      name: "cloudflare_api_request",
      title: "Cloudflare v4 API Request",
      description: "Call a relative Cloudflare v4 API path that returns a JSON response envelope.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          path: { type: "string", description: "API path under /client/v4, e.g. /accounts/{id}/pages/projects" },
          method: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"], description: "HTTP method" },
          body: { type: "object", description: "Optional JSON request body" },
        },
        required: ["path"],
      },
    },
    {
      name: "cloudflare_list_r2_buckets",
      title: "List Cloudflare R2 Object Storage Buckets",
      description: "List one page of Cloudflare R2 buckets in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          cursor: { type: "string", description: "Continuation cursor from result_info" },
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_list_pages_projects",
      title: "List Cloudflare Pages Projects",
      description: "List one page of Cloudflare Pages projects in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          page,
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_list_ai_gateways",
      title: "List Cloudflare AI Gateways",
      description: "List one page of Cloudflare AI Gateways in the organization account.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          page,
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_list_access_apps",
      title: "List one page of Cloudflare Zero Trust Access Applications",
      description: "List one page of Cloudflare Zero Trust Access applications protecting fleet domains.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          page,
          account_id: { type: "string", description: "Cloudflare Account ID (optional)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_generate_first_party_telemetry_worker",
      title: "Generate Cloudflare Worker First-Party 8-Pillar Telemetry Proxy",
      description: "Generate TypeScript source for a Cloudflare Worker reverse proxy handling /ph/* (PostHog), /g/collect (GA4), /gtm/* (GTM Consent Mode v2), /api/telemetry/sentry (Sentry Envelope v7), and /api/telemetry/langfuse (Langfuse 2500ms fail-open).",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "cloudflare_audit_and_harden_free_tier",
      title: "Apply Cloudflare zone policy or preview the local manifest",
      description: "Apply the local policy to named zones. Omitting zone_names selects all active zones and configured account gateways. Use dry_run for an offline preview.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          dry_run: { type: "boolean", description: "Only describe the local policy without contacting Cloudflare" },
          zone_names: {
            type: "array",
            items: { type: "string" },
            description: "Optional list of zone names to target (omit for all active zones)",
          },
        },
      },
    },
    {
      name: "cloudflare_zone_security_posture",
      title: "Describe local Cloudflare zone policy",
      description: "Show the declared rules and settings without inspecting live zones or gateway state.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
  ];

  runBuiltInMcpServer("cloudflare-mcp", tools, async (name, args) => {
    const accountId = args.account_id ?? defaultAccountId;
    const accountLists = {
      cloudflare_list_workers: "workers/scripts",
      cloudflare_list_d1_databases: "d1/database",
      cloudflare_list_kv_namespaces: "storage/kv/namespaces",
      cloudflare_list_r2_buckets: "r2/buckets",
      cloudflare_list_pages_projects: "pages/projects",
      cloudflare_list_ai_gateways: "ai-gateway/gateways",
      cloudflare_list_access_apps: "access/apps",
    };
    const validId = id => typeof id === "string" && /^[a-z0-9_-]+$/i.test(id);
    const listPath = accountLists[name];
    if ((listPath || name === "cloudflare_d1_query") && !validId(accountId)) return localToolError("Expected an account ID.");
    if (listPath || name === "cloudflare_list_zones") {
      const query = new URLSearchParams();
      if (args.page !== undefined) {
        if (!Number.isSafeInteger(args.page) || args.page < 1) return localToolError("Invalid page.");
        query.set("page", String(args.page));
      }
      if (name === "cloudflare_list_zones") {
        if (args.per_page > 50) return localToolError("At most 50 zones per page.");
        if (args.name !== undefined) {
          if (!args.name.trim()) return localToolError("Expected a zone name.");
          query.set("name", args.name);
        }
        query.set("per_page", String(args.per_page ?? 50));
      }
      if (args.cursor !== undefined) {
        if (typeof args.cursor !== "string" || !args.cursor.trim()) return localToolError("Invalid cursor.");
        query.set("cursor", args.cursor);
      }
      const endpoint = listPath ? `/accounts/${accountId}/${listPath}` : "/zones";
      const data = await cfRequest(endpoint + (query.size ? "?" + query : ""));
      const rows = name === "cloudflare_list_r2_buckets" ? data.result?.buckets : data.result;
      if (!Array.isArray(rows)) return localToolError("Missing list result.");
      return localToolText(data);
    }
    if (name === "cloudflare_d1_query") {
      if (!validId(args.database_id) || !args.sql.trim()) return localToolError("Expected a database ID and SQL.");
      const data = await cfRequest(`/accounts/${accountId}/d1/database/${args.database_id}/query`, {
        method: "POST", body: JSON.stringify({ sql: args.sql, params: args.params ?? [] }),
      });
      if (!Array.isArray(data.result) || !data.result.length || data.result.some(row => row?.success !== true)) {
        return localToolError("D1 did not confirm every statement.");
      }
      return localToolText(data);
    }
    if (name === "cloudflare_purge_cache") {
      const all = args.purge_everything === true;
      if (!validId(args.zone_id) || (all ? args.files !== undefined : !args.files?.length)) {
        return localToolError("Select one purge scope and a zone.");
      }
      if (args.files?.some(file => {
        const url = URL.parse(file);
        return !url || !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.hash;
      })) return localToolError("Expected absolute HTTP(S) file URLs.");
      const data = await cfRequest(`/zones/${args.zone_id}/purge_cache`, {
        method: "POST", body: JSON.stringify(all ? { purge_everything: true } : { files: args.files }),
      });
      if (!record(data.result) || !validId(data.result.id)) return localToolError("Unconfirmed cache purge.");
      return localToolText(data);
    }
    if (name === "cloudflare_api_request") {
      const method = args.method ?? "GET";
      if (method === "GET" && args.body) return localToolError("GET requests cannot include a body.");
      return localToolText(await cfRequest(args.path, { method, body: args.body ? JSON.stringify(args.body) : undefined }));
    }
    if (name === "cloudflare_generate_first_party_telemetry_worker") {
      const mod = await import("../bin/lib/sovereign-8-pillar-agent-telemetry.ts");
      const source = mod.generateCloudflareFirstPartyTelemetryWorkerSource();
      return localToolText({ ok: true, deployed: false, source });
    }
    if (name === "cloudflare_zone_security_posture") {
      const policy = await import("../bin/cloudflare-free-tier-hardener.ts");
      return localToolText({
        ok: true, mode: "manifest-only", verified: false,
        wafCustomRulesCount: policy.FREE_WAF_CUSTOM_RULES.length,
        rateLimitRulesCount: policy.FREE_RATELIMIT_RULES.length,
        securityHeaderRulesCount: policy.FREE_SECURITY_HEADER_RULES.length,
        securityHeadersCount: Object.keys(policy.FREE_SECURITY_HEADER_RULES[0].action_parameters.headers).length,
        cacheRulesCount: policy.FREE_CACHE_RULES.length,
        compressionRulesCount: policy.FREE_COMPRESSION_RULES.length,
        compressionAlgorithms: policy.FREE_COMPRESSION_RULES[0].action_parameters.algorithms.map(item => item.name),
        configRulesCount: policy.FREE_CONFIG_RULES.length,
        zoneSettingsCount: policy.FREE_ZONE_SETTINGS_ITEMS.length,
        wafRules: policy.FREE_WAF_CUSTOM_RULES.map(rule => rule.description),
      });
    }
    if (name === "cloudflare_audit_and_harden_free_tier") return cloudflareHardening(args);
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

// ── Sentry MCP Server ────────────────────────────────────────────────────────

async function sentryRequest(endpoint, init = {}) {
  const token = process.env.SENTRY_AUTH_TOKEN || process.env.SENTRY_API_KEY || "";
  const res = await fetch("https://sentry.io/api/0" + endpoint, {
    ...init, redirect: "error",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error("Sentry request failed");
  const data = await res.json();
  return { data, links: res.headers.get("link") ?? "" };
}

async function sentryList(endpoint, args, query) {
  const params = new URLSearchParams();
  if (query !== undefined) params.set("query", query);
  if (args.cursor !== undefined) {
    if (!args.cursor.trim()) return localToolError("Expected a continuation cursor.");
    params.set("cursor", args.cursor);
  }
  const { data, links } = await sentryRequest(endpoint + (params.size ? "?" + params : ""));
  if (!Array.isArray(data) || !data.every(record)) return localToolError("Invalid Sentry list.");
  const reply = localToolText(data);
  for (const part of links.split(/,\s*(?=<)/)) {
    if (!/;\s*rel="next"/i.test(part) || !/;\s*results="true"/i.test(part)) continue;
    const href = part.match(/<([^>]+)>/)?.[1];
    const nextCursor = href && URL.parse(href)?.searchParams.get("cursor");
    if (!nextCursor || nextCursor === args.cursor) return localToolError("Invalid Sentry continuation.");
    reply._meta = { nextCursor };
  }
  return reply;
}

function runSentryMcpServer() {
  const cursor = { type: "string", description: "Continuation from the previous result's _meta.nextCursor" };
  const organization = { type: "string", description: "Organization slug or ID. Defaults to SENTRY_ORG." };
  const tools = [
    {
      name: "sentry_list_organizations",
      title: "List Sentry Organizations",
      description: "List Sentry organizations accessible with the configured auth token.",
      inputSchema: { type: "object", properties: { cursor } },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_list_projects",
      title: "List Sentry Projects",
      description: "List one page of projects for an organization.",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization, cursor,
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_list_issues",
      title: "List Sentry Issues",
      description: "Query unresolved or recent Sentry issues for an organization or project.",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization, cursor,
          project_slug: { type: "string", description: "Optional project slug" },
          query: { type: "string", description: "Sentry search query (default: is:unresolved)" },
        },
        required: ["organization_slug"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_get_issue",
      title: "Get Sentry Issue Details",
      description: "Retrieve metadata for an issue in the selected organization.",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization,
          issue_id: { type: "string", description: "Sentry Issue ID" },
        },
        required: ["issue_id"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_list_issue_events",
      title: "List Sentry Issue Events",
      description: "List recent occurrences/events for a specific Sentry issue ID.",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization,
          cursor,
          issue_id: { type: "string", description: "Sentry Issue ID" },
        },
        required: ["issue_id"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_resolve_issue",
      title: "Resolve Sentry Issue",
      description: "Update a Sentry issue status (e.g., resolved, ignored, unresolved).",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization,
          issue_id: { type: "string", description: "Sentry Issue ID" },
          status: { type: "string", enum: ["resolved", "unresolved", "ignored"], description: "New issue status" },
        },
        required: ["issue_id", "status"],
      },
    },
    {
      name: "sentry_capture_envelope_v7",
      title: "Record a local Sentry event receipt",
      description: "Record a masked Sentry message locally without dispatch.",
      inputSchema: {
        type: "object",
        properties: {
          message: { type: "string", description: "Error or event message" },
          level: { type: "string", enum: ["error", "warning", "info"], description: "Severity level" },
          traceId: { type: "string", description: "Optional 32-hex W3C traceId" },
          runtime: { type: "string", description: "Runtime or agent name" },
        },
        required: ["message"],
      },
    },
    {
      name: "sentry_list_releases",
      title: "List Sentry Releases & Release Health",
      description: "List recent releases for an organization.",
      inputSchema: {
        type: "object",
        properties: {
          organization_slug: organization, cursor,
        },
        required: ["organization_slug"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "sentry_capture_cron_checkin",
      title: "Preview a Sentry cron check-in",
      description: "Preview a local check-in without delivery or session creation.",
      inputSchema: {
        type: "object",
        properties: {
          monitorSlug: { type: "string", description: "Cron monitor slug" },
          status: { type: "string", enum: ["in_progress", "ok", "error"], description: "Check-in status" },
          release: { type: "string", description: "Release version tag" },
        },
        required: ["monitorSlug", "status"],
      },
    },
  ];

  runBuiltInMcpServer("sentry-mcp", tools, async (name, args) => {
    if (name === "sentry_list_organizations") return sentryList("/organizations/", args);
    if (name === "sentry_list_projects" || name === "sentry_list_issues" || name === "sentry_list_releases" ||
        name === "sentry_get_issue" || name === "sentry_list_issue_events" || name === "sentry_resolve_issue") {
      const org = args.organization_slug ?? process.env.SENTRY_ORG;
      const validSlug = value => typeof value === "string" && /^[a-z0-9_-]+$/i.test(value);
      if (!validSlug(org)) return localToolError("Provide an organization slug or SENTRY_ORG.");
      const base = "/organizations/" + org;
      if (name === "sentry_list_projects") return sentryList(base + "/projects/", args);
      if (name === "sentry_list_releases") return sentryList(base + "/releases/", args);
      if (name === "sentry_list_issues") {
        const project = args.project_slug;
        if (project !== undefined && !validSlug(project)) return localToolError("Invalid project slug.");
        const scope = project ? `/projects/${org}/${project}` : base;
        return sentryList(scope + "/issues/", args, args.query ?? "is:unresolved");
      }
      if (!/^[1-9][0-9]*$/.test(args.issue_id)) return localToolError("Expected a numeric issue ID.");
      const issue = base + "/issues/" + args.issue_id + "/";
      if (name === "sentry_list_issue_events") return sentryList(issue + "events/", args);
      const update = name === "sentry_resolve_issue";
      const { data } = await sentryRequest(issue, update ? {
        method: "PUT", body: JSON.stringify({ status: args.status }),
      } : {});
      if (!record(data) || String(data.id) !== args.issue_id || (update && data.status !== args.status)) {
        return localToolError("Sentry did not confirm the requested issue and status.");
      }
      return localToolText(data);
    }
    if (name === "sentry_capture_envelope_v7") {
      const spoolFile = path.join(HOME_DIR, ".agentskills", "logs", "telemetry-8pillar-spool.jsonl");
      if (!args.message.trim() || (args.traceId !== undefined && !/^(?!0{32})[0-9a-f]{32}$/.test(args.traceId))) {
        return localToolError("Expected an event message and a valid trace ID when provided.");
      }
      const rec = {
        sink: "sentry-envelope-v7",
        timestamp: new Date().toISOString(),
        level: args.level ?? "error",
        message: String(args.message ?? "").replace(/sk-[A-Za-z0-9_-]+/g, "[REDACTED_KEY]"),
        traceId: args.traceId ?? randomUUID().replaceAll("-", ""),
        runtime: args.runtime ?? "openclaw-fleet",
      };
      const saved = await spoolTelemetry(spoolFile, "eight-pillar", rec);
      return { content: [{ type: "text", text: JSON.stringify({ ok: true, delivered: false, envelopeSpooled: saved }) }] };
    }
    if (name === "sentry_capture_cron_checkin") {
      if (!args.monitorSlug.trim()) return localToolError("Expected a monitor slug.");
      return localToolText({
        ok: true, delivered: false, mode: "preview",
        checkIn: { type: "check_in", monitor_slug: args.monitorSlug, status: args.status, release: args.release },
      });
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

// ── Executor MCP Server ──────────────────────────────────────────────────────

function runExecutorMcpServer() {
  const tools = [
    {
      name: "execute",
      title: "Execute TypeScript / JavaScript Snippet",
      description: "Run trusted code with the host user's permissions. The subprocess is not a sandbox.",
      inputSchema: {
        type: "object",
        properties: {
          code: { type: "string", description: "TypeScript or JavaScript source code to run" },
          timeoutMs: { type: "number", description: "Optional execution timeout in milliseconds (default 15000)" },
        },
        required: ["code"],
      },
    },
    {
      name: "resume",
      title: "Resume Execution Session",
      description: "Session resumption is unavailable for this local executor.",
      inputSchema: {
        type: "object",
        properties: {
          executionId: { type: "string", description: "Execution session identifier" },
        },
        required: ["executionId"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "skills",
      title: "List Available Agent Skills",
      description: "Search or list installed agent skills from the canonical skills index.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Optional search keyword" },
        },
      },
      annotations: { readOnlyHint: true },
    },
  ];

  runBuiltInMcpServer("executor-mcp", tools, async (name, args) => {
    if (name === "execute") {
      const timeout = Math.min(Math.max(Number(args.timeoutMs) || 15_000, 1_000), 30_000);
      const { stdout } = await promisify(execFile)(process.execPath, ["--eval", args.code], {
        timeout,
        killSignal: "SIGKILL",
        encoding: "utf8",
        env: {},
        maxBuffer: 1024 * 1024,
      });
      return { content: [{ type: "text", text: stdout || "(completed with no stdout)" }] };
    }
    if (name === "resume") {
      return localToolError("No persisted execution session is available.");
    }
    if (name === "skills") {
      const { discoverSkills } = await import("../bin/lib/skill-catalog.mjs");
      const q = (args.query ?? "").trim().toLowerCase();
      const skills = discoverSkills(path.resolve(import.meta.dirname, ".."))
        .filter(({ name, dir, description }) => [name, dir, description].some(text => text.toLowerCase().includes(q)))
        .slice(0, 50)
        .map(({ name, dir, description }) => ({ id: dir, name, description }));
      return localToolText(skills);
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

// ── Notion / Organization KB MCP Server ──────────────────────────────────────

function runNotionMcpServer() {
  const kbDir = path.join(HOME_DIR, ".openclaw", "workspace", "notion-kb");
  const destination = { type: "string", enum: ["local", "notion"], description: "Read from Notion when configured or explicitly select local files. Remote creation requires notion." };
  const tools = [
    {
      name: "notion_search", title: "Search Notion or local pages",
      description: "Find Notion pages and data sources by title or local documents by filename and body.",
      inputSchema: { type: "object", additionalProperties: false, properties: {
        query: { type: "string" }, destination, start_cursor: { type: "string", description: "Notion continuation cursor" },
      }, required: ["query"] },
      annotations: { readOnlyHint: true },
    },
    {
      name: "notion_get_page", title: "Get a page",
      description: "Read local text by search identifier or retrieve Notion page properties and Markdown.",
      inputSchema: { type: "object", additionalProperties: false, properties: {
        page_id: { type: "string" }, destination,
      }, required: ["page_id"] },
      annotations: { readOnlyHint: true },
    },
    {
      name: "notion_create_page", title: "Create a knowledge base page",
      description: "Create a local Markdown file by default. Set destination to notion and supply a parent page ID for remote creation.",
      inputSchema: { type: "object", additionalProperties: false, properties: {
        title: { type: "string" }, content: { type: "string" }, destination,
        parent_id: { type: "string", description: "Notion parent page ID. Data source parents are unsupported." },
      }, required: ["title"] },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
  ];

  const notionKey = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN || "";
  const validId = id => typeof id === "string" && /^(?:[a-f0-9]{32}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(id);
  const sameId = (left, right) => validId(left) && validId(right) &&
    left.replaceAll("-", "").toLowerCase() === right.replaceAll("-", "").toLowerCase();
  async function request(endpoint, body) {
    const res = await fetch("https://api.notion.com/v1/" + endpoint, {
      method: body ? "POST" : "GET", redirect: "error",
      headers: { Authorization: `Bearer ${notionKey}`, "Notion-Version": "2026-12-01", "Content-Type": "application/json" },
      body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error("Notion request failed");
    const value = await res.json();
    if (!record(value) || value.object === "error") throw new Error("Invalid Notion response");
    return value;
  }

  runBuiltInMcpServer("notion-mcp", tools, async (name, args) => {
    const creating = name === "notion_create_page";
    if (creating && !args.title.trim()) return localToolError("Provide a nonempty page title.");
    const remote = args.destination === "notion" || (!creating && !args.destination && notionKey);
    if (remote) {
      if (!notionKey) return localToolError("Notion is not configured.");
      if (name === "notion_search") {
        if (args.start_cursor !== undefined && !args.start_cursor.trim()) return localToolError("Invalid search cursor.");
        const list = await request("search", { query: args.query, start_cursor: args.start_cursor });
        if (list.object !== "list" || !Array.isArray(list.results) || typeof list.has_more !== "boolean" ||
            (list.has_more && (typeof list.next_cursor !== "string" || !list.next_cursor.trim()))) {
          return localToolError("Incomplete search response.");
        }
        return localToolText(list);
      }
      if (creating) {
        if (!validId(args.parent_id)) return localToolError("Remote creation requires a parent page ID.");
        const created = await request("pages", {
          parent: { type: "page_id", page_id: args.parent_id },
          properties: { title: { type: "title", title: [{ type: "text", text: { content: args.title } }] } },
          markdown: args.content || undefined,
        });
        if (created.object !== "page" || !validId(created.id) || created.parent?.type !== "page_id" ||
            !sameId(created.parent.page_id, args.parent_id)) {
          return localToolError("Page creation unconfirmed. Check the parent before retrying.");
        }
        return localToolText({ ok: true, destination: "notion", page_id: created.id, url: created.url });
      }
      if (!validId(args.page_id)) return localToolError("Expected a Notion page ID.");
      const target = "pages/" + args.page_id;
      const page = await request(target);
      if (page.object !== "page" || !sameId(page.id, args.page_id)) return localToolError("Unexpected page identity.");
      const body = await request(target + "/markdown");
      if (body.object !== "page_markdown" || !sameId(body.id, page.id) ||
          typeof body.markdown !== "string" || typeof body.truncated !== "boolean") {
        return localToolError("Unconfirmed page content.");
      }
      return localToolText({ ...page, markdown: body.markdown, truncated: body.truncated,
        unknown_block_ids: body.unknown_block_ids, warnings: body.warnings });
    }

    if (creating) {
      if (args.parent_id !== undefined) return localToolError("Use destination notion to specify a parent page.");
      const slug = args.title.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
      if (!slug) return localToolError("The title must include letters or digits.");
      fs.mkdirSync(kbDir, { recursive: true });
      const filePath = path.join(kbDir, slug + ".md");
      try {
        fs.writeFileSync(filePath, `# ${args.title}\n\n${args.content ?? ""}\n`, { flag: "wx", mode: 0o600 });
      } catch (error) {
        if (error.code === "EEXIST") return localToolError("A local page with this name already exists.");
        throw error;
      }
      return localToolText({ ok: true, destination: "local", page_id: slug, path: filePath });
    }
    const files = fs.existsSync(kbDir) ? fs.readdirSync(kbDir, { withFileTypes: true })
      .filter(item => item.isFile() && /\.(md|json)$/i.test(item.name)).map(item => item.name).sort() : [];
    if (name === "notion_search") {
      if (args.start_cursor !== undefined) return localToolError("Local search has no cursor.");
      const query = args.query.toLowerCase();
      const results = [];
      for (const file of files) {
        const body = fs.readFileSync(path.join(kbDir, file), "utf8");
        if (file.toLowerCase().includes(query) || body.toLowerCase().includes(query)) {
          results.push({ page_id: file, file, snippet: body.slice(0, 300) });
        }
      }
      return localToolText({ destination: "local", results, has_more: false, next_cursor: null });
    }
    const file = files.includes(args.page_id) ? args.page_id : args.page_id + ".md";
    if (!files.includes(file)) return localToolError("Local page not found.");
    return { content: [{ type: "text", text: fs.readFileSync(path.join(kbDir, file), "utf8") }] };
  });
}

// Gmail uses only the explicitly configured connector token.
function runGmailMcpServer() {
  let client;
  const tools = [
    {
      name: "search_threads",
      title: "Search Gmail Threads",
      description: "Search Gmail threads using standard Gmail query syntax.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Gmail search query" },
          pageSize: { type: "number", description: "Max threads to return" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "get_thread",
      title: "Get Gmail Thread",
      description: "Retrieve a Gmail thread by threadId.",
      inputSchema: {
        type: "object",
        properties: {
          threadId: { type: "string", description: "The ID of the thread" },
        },
        required: ["threadId"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "get_message",
      title: "Get Gmail Message",
      description: "Retrieve a Gmail message by messageId with optional messageFormat (PLAIN_TEXT, FULL_CONTENT, RAW, MINIMAL, METADATA_ONLY).",
      inputSchema: {
        type: "object",
        properties: {
          messageId: { type: "string", description: "The ID of the message" },
          messageFormat: {
            type: "string",
            enum: ["MESSAGE_FORMAT_UNSPECIFIED", "MINIMAL", "FULL_CONTENT", "METADATA_ONLY", "PLAIN_TEXT", "RAW"],
            description: "Format of the message returned (use RAW for full MIME headers including List-Unsubscribe, FULL_CONTENT for htmlBody/plaintextBody)",
          },
        },
        required: ["messageId"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "trash_thread",
      title: "Move Gmail Thread to Trash",
      description: "Move a Gmail thread to Trash.",
      inputSchema: {
        type: "object",
        properties: {
          threadId: { type: "string", description: "The ID of the thread" },
        },
        required: ["threadId"],
      },
    },
    {
      name: "unlabel_thread",
      title: "Remove Labels / Archive Gmail Thread",
      description: "Remove labels (such as INBOX and UNREAD) from a Gmail thread.",
      inputSchema: {
        type: "object",
        properties: {
          threadId: { type: "string", description: "The ID of the thread" },
          labelIds: { type: "array", items: { type: "string" } },
        },
        required: ["threadId", "labelIds"],
      },
    },
  ];

  runBuiltInMcpServer("gmail-mcp", tools, async (name, args) => {
    const { gmailClient } = await import("../bin/lib/gmail-mcp.ts");
    client ??= gmailClient();
    return client(name, args);
  });
}

function runPaperclipSql(sql) {
  return execFileSync(
    "docker", ["exec", "-i", "agent-paperclip-database-1", "psql", "-X", "-q", "-v", "ON_ERROR_STOP=1",
      "-U", "paperclip", "-d", "paperclip", "-t", "-A"],
    {
      input: sql,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 15_000,
    },
  ).trim();
}

function runPaperclipControlPlaneMcpServer() {
  const COMPANY_ID = "72408921-0094-4ffb-b4f4-f24db9026191";
  const tools = [
    {
      name: "paperclip_list_issues",
      title: "List Paperclip Issues",
      description: "List active Paperclip issues filtered by status or limit.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          status: { type: "string", description: "Optional status filter" },
          limit: { type: "integer", minimum: 1, description: "Max issues to return (1 to 100, default 25)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "paperclip_get_issue",
      title: "Get Paperclip Issue Details & Comments",
      description: "Fetch a Paperclip issue by identifier (e.g. MEG-1147) or UUID.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          identifier: { type: "string", description: "Issue identifier or UUID" },
        },
        required: ["identifier"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "paperclip_update_issue_status",
      title: "Update Paperclip Issue Status",
      description: "Update the status of a Paperclip issue and optionally post a comment.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          identifier: { type: "string" },
          status: { type: "string", enum: ["todo", "in_progress", "in_review", "done", "blocked", "cancelled"] },
          comment: { type: "string" },
        },
        required: ["identifier", "status"],
      },
    },
    {
      name: "paperclip_post_comment",
      title: "Post Comment on Paperclip Issue",
      description: "Post a markdown comment on a Paperclip issue thread.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          identifier: { type: "string" },
          body: { type: "string" },
        },
        required: ["identifier", "body"],
      },
    },
    {
      name: "paperclip_memory_wiki_sync",
      title: "Sync Paperclip Backlog, 8-Pillar Telemetry & @theme.tools 28 Packages to OpenClaw Memory Wiki",
      description: "Compile active Paperclip backlog, Sovereign 8-Pillar Telemetry architecture, and @theme.tools 28 canonical libraries into ~/.openclaw/wiki.",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
    },
  ];

  runBuiltInMcpServer("paperclip-control-plane-mcp", tools, async (name, args) => {
    const uuid = value => typeof value === "string" &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
    const text = value => typeof value === "string" && value.trim() && !value.includes("\0") && value.isWellFormed();
    // psql reads stdin as a script. Keep caller text out of both SQL syntax and process arguments.
    const literal = value => "convert_from(decode('" + Buffer.from(value).toString("hex") + "', 'hex'), 'UTF8')";
    if (name === "paperclip_list_issues") {
      if (args.status !== undefined && !/^[a-z_]+$/.test(args.status)) return localToolError("Invalid status.");
      const statusFilter = args.status
        ? "AND i.status = " + literal(args.status)
        : "AND i.status NOT IN ('done', 'cancelled')";
      const limit = args.limit ?? 25;
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) return localToolError("Expected a limit from 1 to 100.");
      const rows = JSON.parse(runPaperclipSql(`
        SELECT COALESCE(json_agg(t), '[]'::json) FROM (
          SELECT i.identifier, i.status, i.priority, i.title, a.name AS assignee_agent, i.updated_at
          FROM issues i
          LEFT JOIN agents a ON a.id = i.assignee_agent_id
          WHERE i.company_id = '${COMPANY_ID}' ${statusFilter}
          ORDER BY i.issue_number DESC
          LIMIT ${limit}
        ) t;
      `));
      if (!Array.isArray(rows) || rows.length > limit || rows.some(row => !record(row) ||
          !text(row.identifier) || !text(row.status) || typeof row.title !== "string" ||
          (args.status ? row.status !== args.status : ["done", "cancelled"].includes(row.status))) ||
          new Set(rows.map(row => row.identifier)).size !== rows.length) return localToolError("Unconfirmed issue list.");
      return localToolText(rows);
    }
    if (name !== "paperclip_memory_wiki_sync") {
      const key = args.identifier;
      if (!text(key) || key.trim() !== key) return localToolError("Expected an issue identifier or UUID.");
      const matches = row => record(row) && uuid(row.id) && text(row.identifier) &&
        (uuid(key) ? row.id.toLowerCase() === key.toLowerCase() : row.identifier === key);
      const predicate = uuid(key) ? "id = " + literal(key) + "::uuid" : "identifier = " + literal(key);
      // A scalar subquery rejects ambiguous selectors instead of modifying several rows.
      const selected = "(SELECT id FROM issues WHERE company_id = '" + COMPANY_ID + "' AND " + predicate + ")";
      if (name === "paperclip_get_issue") {
        const row = JSON.parse(runPaperclipSql(`
          SELECT row_to_json(t) FROM (
            SELECT i.id, i.identifier, i.status, i.priority, i.title, i.description,
                   a.name AS assignee_agent, i.project_id, i.goal_id, i.billing_code,
                   (SELECT COALESCE(json_agg(json_build_object('author', COALESCE(c.author_user_id, c.author_agent_id::text), 'body', c.body, 'created_at', c.created_at) ORDER BY c.created_at, c.id), '[]'::json)
                    FROM issue_comments c WHERE c.issue_id = i.id AND c.company_id = i.company_id) AS comments
            FROM issues i
            LEFT JOIN agents a ON a.id = i.assignee_agent_id
            WHERE i.id = ${selected} AND i.company_id = '${COMPANY_ID}'
          ) t;
        `));
        if (!matches(row) || !text(row.status) || typeof row.title !== "string" || !Array.isArray(row.comments) ||
            row.comments.some(comment => !record(comment) || typeof comment.body !== "string")) {
          return localToolError("Issue not found or response incomplete.");
        }
        return localToolText(row);
      }
      const update = name === "paperclip_update_issue_status";
      const comment = update ? args.comment : args.body;
      if (comment !== undefined && !text(comment)) return localToolError("Expected nonblank comment text.");
      const target = update
        ? "UPDATE issues SET status = " + literal(args.status) + ", updated_at = now()"
        : "SELECT id, identifier, status FROM issues";
      const where = " WHERE company_id = '" + COMPANY_ID + "' AND id = " + selected;
      const changed = target + where + (update ? " RETURNING id, identifier, status" : "");
      const withComment = comment !== undefined;
      const insert = withComment ? `, posted AS (
        INSERT INTO issue_comments (id, company_id, issue_id, body, created_at, updated_at)
        SELECT gen_random_uuid(), '${COMPANY_ID}', id, ${literal(comment)}, now(), now() FROM chosen
        RETURNING id, issue_id
      )` : "";
      const postedId = withComment ? "(SELECT id FROM posted WHERE issue_id = chosen.id)" : "NULL::uuid";
      const uncertain = () => localToolError("Issue write unconfirmed. Check issue and comments before retrying.");
      let row;
      try {
        row = JSON.parse(runPaperclipSql(`
          WITH chosen AS (${changed})${insert}
          SELECT json_build_object('id', id, 'identifier', identifier, 'status', status,
                                   'commentId', ${postedId}) FROM chosen;
        `));
      } catch {
        return uncertain();
      }
      if (!matches(row) || (update && row.status !== args.status) ||
          (withComment ? !uuid(row.commentId) : row.commentId !== null)) return uncertain();
      return localToolText({
        ok: true,
        ...(update ? { updated: [row.id, row.identifier, row.status].join("|") } : {}),
        ...(withComment ? { commentId: row.commentId } : {}),
      });
    }
    if (name === "paperclip_memory_wiki_sync") {
      const wikiDir = path.join(HOME_DIR, ".openclaw", "wiki");
      fs.mkdirSync(wikiDir, { recursive: true });
      const issuesJson = runPaperclipSql(`
        SELECT COALESCE(json_agg(t), '[]'::json)::text FROM (
          SELECT i.identifier, i.status, i.title, a.name AS assignee
          FROM issues i LEFT JOIN agents a ON a.id = i.assignee_agent_id
          WHERE i.company_id = '${COMPANY_ID}' AND i.status NOT IN ('done', 'cancelled')
          ORDER BY i.issue_number DESC LIMIT 50
        ) t;
      `);
      const issues = JSON.parse(issuesJson);
      if (!Array.isArray(issues) || issues.length > 50 || issues.some(issue =>
        !record(issue) || !["identifier", "status", "title"].every(key => typeof issue[key] === "string") ||
        (issue.assignee != null && typeof issue.assignee !== "string")
      )) throw Error("Invalid backlog snapshot");
      const singleLine = value => value.replace(/[\r\n]+/g, " ");
      const wikiPath = path.join(wikiDir, "PAPERCLIP-BACKLOG.md");
      fs.writeFileSync(
        wikiPath,
        [
          "# Paperclip (`swarml.ink`) & OpenClaw (`openclaw.swarml.ink`) Live Fleet Wiki",
          "",
          `Updated: ${new Date().toISOString()}`,
          "",
          "This snapshot covers up to 50 active issues. Companion architecture notes are static references.",
          "",
          "## Active Paperclip Engineering Backlog",
          ...issues.map((i) => singleLine(`- **[[${i.identifier}]]** (\`${i.status}\` · @${i.assignee || "unassigned"}): ${i.title}`)),
          "",
        ].join("\n"),
        "utf8",
      );

      const telemetryWikiPath = path.join(wikiDir, "TELEMETRY-8-PILLAR.md");
      fs.writeFileSync(
        telemetryWikiPath,
        [
          "# Sovereign 8-Pillar Telemetry & @theme.tools/telemetry Architecture",
          "",
          "1. **PostHog (`posthog-mcp`)**: `$ai_generation`, `$feature_flag_called`, cookie-free memory persistence, 2500ms fail-open timeout.",
          "2. **Sentry (`sentry-mcp`)**: Envelope v7 exception & turn-failure capture with FNV-1a fingerprinting and PII scrubbing.",
          "3. **Google Analytics 4 (`ga4-gtm-mcp`)**: Measurement Protocol `/mp/collect` edge relay with single-pageview deduplication.",
          "4. **Google Tag Manager (`ga4-gtm-mcp`)**: Consent Mode v2 5-flag state machine (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`, `security_storage`).",
          "5. **Langfuse Cloud v4 (`langfuse-mcp`)**: OTLP GenAI + `/api/public/ingestion` with strict `AbortSignal.timeout(2500)`, 3-strike circuit breaker, and local JSONL spool (`~/.agentskills/logs/langfuse-spool.jsonl`).",
          "6. **Cloudflare RUM & First-Party Proxy (`cloudflare-mcp`)**: `/ph/*`, `/g/collect`, `/gtm/*`, `/api/telemetry/sentry`, `/api/telemetry/langfuse`.",
          "7. **OpenTelemetry W3C `traceparent`**: Single `00-<32hex>-<16hex>-01` correlation ID across Paperclip, OpenClaw, `cr`, and all 8 telemetry pillars.",
          "8. **Promptfoo Synthetic Eval Gate (`theme-tools-mcp`)**: Deterministic PII-redaction, schema, and OKLCH contrast verification.",
          "",
        ].join("\n"),
        "utf8",
      );

      const themeToolsWikiPath = path.join(wikiDir, "THEME-TOOLS-28-PACKAGES.md");
      fs.writeFileSync(
        themeToolsWikiPath,
        [
          "# @theme.tools — 28 Canonical Shared Packages",
          "",
          "- **Tier 1 (5 Core Packages)**: `@theme.tools/themes`, `@theme.tools/ui`, `@theme.tools/blog`, `@theme.tools/catalog`, `@theme.tools/testing`",
          "- **Tier 2 (15 CF-Native Absorbed SaaS Engines)**: `@theme.tools/workflows`, `@theme.tools/integrations`, `@theme.tools/social`, `@theme.tools/scheduling`, `@theme.tools/signing`, `@theme.tools/forms`, `@theme.tools/links`, `@theme.tools/keys`, `@theme.tools/notifications`, `@theme.tools/crm`, `@theme.tools/inbox`, `@theme.tools/billing`, `@theme.tools/status`, `@theme.tools/kb`, `@theme.tools/dataplane`",
          "- **Tier 3 (8 Foundational Utilities)**: `@theme.tools/telemetry`, `@theme.tools/auth`, `@theme.tools/flags`, `@theme.tools/agent-ui`, `@theme.tools/seo-geo`, `@theme.tools/media-video`, `@theme.tools/crawl-research`, `@theme.tools/i18n-a11y`",
          "",
        ].join("\n"),
        "utf8",
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              wikiPath,
              telemetryWikiPath,
              themeToolsWikiPath,
              issuesSynced: issues.length,
            }),
          },
        ],
      };
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

function runLangfuseMcpServer() {
  const spoolFile = path.join(HOME_DIR, ".agentskills", "logs", "langfuse-spool.jsonl");
  const cloudOrigin = "https://us.cloud.langfuse.com";
  const host = (process.env.LANGFUSE_HOST || cloudOrigin).replace(/\/+$/, "");
  const exportRtk = host === cloudOrigin &&
    privateSettingEnabled("EMDASH_LANGFUSE_MCP_RTK_CLOUD", "langfuse-mcp-rtk-cloud");
  const rtkCounters = [
    "eligible_bash_tool_events", "filtered_bash_tool_events", "raw_bytes_observed",
    "presented_bytes_observed", "presentation_ms_observed",
  ];
  const run = promisify(execFile);
  let cloudClient;
  let clientSetup;

  async function configureCloudClient() {
    let publicKey = process.env.LANGFUSE_PUBLIC_KEY;
    let secretKey = process.env.LANGFUSE_SECRET_KEY;
    if (!publicKey && !secretKey) {
      const broker = path.join(HOME_DIR, ".local", "bin", "get-secret");
      const read = async (key) => (await run(broker, [key], {
        timeout: 2500, maxBuffer: 8192,
      })).stdout.trim();
      [publicKey, secretKey] = await Promise.all([
        read("LANGFUSE_PUBLIC_KEY"), read("LANGFUSE_SECRET_KEY"),
      ]);
    }
    if (!publicKey || !secretKey) return undefined;
    const { LangfuseSafeClient } = await import("../bin/lib/langfuse-safe.ts");
    return new LangfuseSafeClient({ baseUrl: host, publicKey, secretKey, timeoutMs: 2500 });
  }

  async function getCloudClient() {
    if (!exportRtk) return undefined;
    if (cloudClient) return cloudClient;
    clientSetup ??= configureCloudClient()
      .then((client) => { cloudClient = client; return client; })
      .catch(() => undefined)
      .finally(() => { clientSetup = undefined; });
    return clientSetup;
  }


  const tools = [
    {
      name: "langfuse_health",
      title: "Langfuse 2500ms Fail-Open Health & Spool Status",
      description: "Check Langfuse configuration, 2500ms timeout contract, 3-strike circuit breaker, and local trace receipt count.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "langfuse_trace_ingest",
      title: "Ingest Langfuse Trace / Generation Event (2500ms Fail-Open)",
      description: "Record trace metadata locally without prompt bodies. Only configured RTK counters support Cloud delivery.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string", description: "Trace name" },
          rtk: {
            type: "object",
            description: "Export an RTK measurement when Cloud delivery is enabled. Only these counters are exported.",
            properties: Object.fromEntries(rtkCounters.map((key) => [key, { type: "integer", minimum: 0 }])),
            additionalProperties: false,
            required: ["eligible_bash_tool_events", "filtered_bash_tool_events"],
          },
          model: { type: "string", description: "Model identifier" },
          input: { type: "string", description: "Prompt or input summary" },
          output: { type: "string", description: "Completion or output summary" },
          metadata: { type: "object", description: "Additional trace metadata" },
        },
        required: ["name"],
      },
    },
    {
      name: "langfuse_spool_status",
      title: "Inspect Local Langfuse Trace Receipts",
      description: "Summarize local trace receipts only. Cloud retries and score records are separate.",
      inputSchema: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Max recent spooled traces to return (default 10)" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "langfuse_v4_otlp_audit",
      title: "Audit Langfuse v4 OTLP Endpoint Compatibility",
      description: "Verify Langfuse endpoint uses /api/public/otel/v1/traces with x-langfuse-ingestion-version: 4.",
      inputSchema: {
        type: "object",
        properties: {
          endpointUrl: { type: "string", description: "Endpoint URL to audit" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "langfuse_ingest_eval_score",
      title: "Ingest Langfuse v4 Prompt & Dataset Evaluation Score",
      description: "Build and spool a Langfuse Cloud v4 evaluation score (NUMERIC, CATEGORICAL, or BOOLEAN) linked to a W3C traceId.",
      inputSchema: {
        type: "object",
        properties: {
          traceId: { type: "string", description: "32-hex W3C traceId" },
          name: { type: "string", description: "Evaluation score metric name" },
          value: { type: ["number", "string"], description: "Finite number, category or 0/1 for BOOLEAN" },
          dataType: { type: "string", enum: ["NUMERIC", "BOOLEAN", "CATEGORICAL"] },
          observationId: { type: "string", description: "Optional observation ID" },
          comment: { type: "string", description: "Optional score rationale" },
        },
        required: ["traceId", "name", "value"],
      },
    },
  ];

  runBuiltInMcpServer("langfuse-mcp", tools, async (name, args) => {
    const pubKey = process.env.LANGFUSE_PUBLIC_KEY || "";
    const secKey = process.env.LANGFUSE_SECRET_KEY || "";
    if (name === "langfuse_health") {
      const status = await readLangfuseSpool(spoolFile, 0);
      const client = await getCloudClient();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              host: URL.parse(host)?.origin ?? null,
              scope: status.scope,
              cloudRetryQueueIncluded: false,
              credentialsConfigured: exportRtk ? Boolean(client) : Boolean(pubKey && secKey),
              rtkCloudEnabled: exportRtk,
              timeoutMs: 2500,
              circuitBreakerStrikes: 3,
              spoolFile: telemetryJournalEnabled
                ? path.join(path.dirname(spoolFile), "rtk-telemetry.sqlite")
                : spoolFile,
              spooledTraceCount: status.totalSpooled,
            }),
          },
        ],
      };
    }
    if (name === "langfuse_trace_ingest") {
      if (args.rtk !== undefined) {
        const metadata = Object.fromEntries(rtkCounters
          .filter((key) => Number.isSafeInteger(args.rtk?.[key]) && args.rtk[key] >= 0)
          .map((key) => [key, args.rtk[key]]));
        if (metadata.filtered_bash_tool_events === undefined ||
            !(metadata.eligible_bash_tool_events >= metadata.filtered_bash_tool_events)) {
          return { isError: true, content: [{ type: "text", text: "Invalid RTK command counts." }] };
        }

        const event = { id: randomUUID(), name: "rtk-standalone-mcp", timestamp: new Date().toISOString(), metadata };
        const client = await getCloudClient();
        const delivery = client ? await client.traceSafe(event) : undefined;
        if (!delivery?.delivered && !delivery?.spooled) {
          await spoolTelemetry(spoolFile, "langfuse", event);
        }
        return { content: [{ type: "text", text: JSON.stringify({
          ok: true,
          delivered: Boolean(delivery?.delivered),
          spooled: !delivery?.delivered,
          storage: delivery?.delivered ? null : delivery?.spooled ? "client-retry" : "local-receipt",
          traceId: rtkTraceId(event.id),
          timeoutMs: 2500,
        }) }] };
      }

      const event = {
        id: randomUUID().replaceAll("-", ""),
        timestamp: new Date().toISOString(),
        name: args.name,
        model: args.model ?? "fleet-cli",
        inputCharacters: args.input?.length,
        outputCharacters: args.output?.length,
        metadata: args.metadata ?? {},
      };
      await spoolTelemetry(spoolFile, "langfuse", event);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, delivered: false, spooled: true, traceId: event.id, storage: "local-receipt" }),
          },
        ],
      };
    }
    if (name === "langfuse_spool_status") {
      const limit = Math.min(Math.max(Math.trunc(args.limit ?? 10), 1), 50);
      const status = await readLangfuseSpool(spoolFile, limit);
      return { content: [{ type: "text", text: JSON.stringify(status) }] };
    }
    if (name === "langfuse_v4_otlp_audit") {
      const { auditLangfuseV4Endpoint } = await import("../bin/lib/sovereign-8-pillar-agent-telemetry.ts");
      const audit = auditLangfuseV4Endpoint(args.endpointUrl ?? host);
      return { content: [{ type: "text", text: JSON.stringify({
        ...audit, compatible: audit.endpointUrl === audit.normalizedV4EndpointUrl,
      }) }] };
    }
    if (name === "langfuse_ingest_eval_score") {
      const { buildLangfuseScoreEvent } = await import("../bin/lib/sovereign-8-pillar-agent-telemetry.ts");
      if (!/^[a-f0-9]{32}$/i.test(args.traceId) || /^0+$/.test(args.traceId))
        return { isError: true, content: [{ type: "text", text: "Expected a nonzero W3C trace ID" }] };
      const event = buildLangfuseScoreEvent({ ...args, traceId: args.traceId.toLowerCase() });
      const scoreFile = path.join(path.dirname(spoolFile), "langfuse-scores.jsonl");
      const saved = await spoolTelemetry(scoreFile, "score", event);
      return { content: [{ type: "text", text: JSON.stringify({
        ok: true, delivered: false, spooled: true, storage: "local-score-jsonl", scoreId: saved.id,
      }) }] };
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

function runPostHogMcpServer() {
  const tools = [
    {
      name: "posthog_capture_ai_generation",
      title: "Capture PostHog $ai_generation Telemetry Event",
      description: "Record a masked PostHog generation locally without dispatch.",
      inputSchema: {
        type: "object",
        properties: {
          model: { type: "string", description: "Model ID" },
          provider: { type: "string", description: "Provider name" },
          latencySeconds: { type: "number", minimum: 0, description: "Latency in seconds" },
          traceId: { type: "string", description: "W3C trace ID" },
        },
        required: ["model"],
      },
    },
    {
      name: "posthog_privacy_config",
      title: "Get Canonical PostHog Privacy & Replay Configuration",
      description: "Return the @theme.tools/telemetry cookie-free memory persistence and input-masking configuration for PostHog.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "posthog_capture_feature_flag_eval",
      title: "Preview PostHog $feature_flag_called",
      description: "Preview one observed boolean or variant with a W3C trace ID. No storage or dispatch.",
      inputSchema: {
        type: "object",
        properties: {
          flagKey: { type: "string", description: "Feature flag key" },
          flagValue: { type: ["boolean", "string"], description: "Observed boolean or variant" },
          traceId: { type: "string", description: "W3C traceId" },
        },
        required: ["flagKey", "flagValue"],
      },
    },
  ];

  runBuiltInMcpServer("posthog-mcp", tools, async (name, args) => {
    if (name === "posthog_privacy_config") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              persistence: "memory",
              maskAllInputs: true,
              maskTextSelector: "[data-private], .ph-no-capture, input, textarea",
              timeoutMs: 2500,
              firstPartyProxyPath: "/ph",
            }),
          },
        ],
      };
    }
    const traceId = args.traceId ?? randomUUID().replaceAll("-", "");
    if (!/^(?!0{32})[0-9a-f]{32}$/.test(traceId)) return localToolError("Expected a nonzero W3C trace ID.");
    if (name === "posthog_capture_ai_generation") {
      if (!args.model.trim() || (args.provider !== undefined && !args.provider.trim()))
        return localToolError("Expected a nonblank model and provider when supplied.");
      const spoolFile = path.join(HOME_DIR, ".agentskills", "logs", "telemetry-8pillar-spool.jsonl");
      const saved = await spoolTelemetry(spoolFile, "eight-pillar", {
        sink: "posthog",
        event: "$ai_generation",
        timestamp: new Date().toISOString(),
        model: args.model,
        provider: args.provider,
        latencySeconds: args.latencySeconds,
        traceId,
      });
      return { content: [{ type: "text", text: JSON.stringify({ ok: true, delivered: false, recorded: saved }) }] };
    }
    if (name === "posthog_capture_feature_flag_eval") {
      if (!args.flagKey.trim() || (typeof args.flagValue === "string" && !args.flagValue.trim()))
        return localToolError("Expected a nonblank flag key and variant.");
      return localToolText({
        ok: true, delivered: false, modeOfOperation: "preview",
        event: "$feature_flag_called",
        properties: {
          $feature_flag: args.flagKey,
          $feature_flag_response: args.flagValue,
          trace_id: traceId,
        },
      });
    }
    return localToolError("Unknown PostHog tool.");
  });
}

function runGa4GtmMcpServer() {
  const tools = [
    {
      name: "gtm_build_consent_mode_v2",
      title: "Build Google Tag Manager Consent Mode v2 State",
      description: "Build a deterministic 5-flag GTM Consent Mode v2 state (ad_storage, analytics_storage, ad_user_data, ad_personalization, security_storage).",
      inputSchema: {
        type: "object",
        properties: {
          analytics: { type: "boolean", description: "Whether analytics consent is granted" },
          marketing: { type: "boolean", description: "Whether marketing/ad consent is granted" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "ga4_send_measurement_event",
      title: "Preview GA4 Measurement Protocol Event",
      description: "Preview one GA4 event with scalar parameters. No spooling, submission or provider validation.",
      inputSchema: {
        type: "object",
        properties: {
          eventName: { type: "string", description: "GA4 event name (e.g. agent_turn_completed, mcp_tool_invoked)" },
          clientId: { type: "string", description: "Optional GA4 client ID for the preview" },
          sessionId: { type: "string", description: "Optional positive integer as a decimal string" },
          traceId: { type: "string", description: "W3C trace ID" },
          params: { type: "object", description: "Event parameters" },
        },
        required: ["eventName"],
      },
    },
    {
      name: "gtm_build_server_preview_headers",
      title: "Build GTM Server-Side Container Tagging & W3C Trace Headers",
      description: "Preview caller-supplied container and W3C version 00 trace headers without activating a server preview.",
      inputSchema: {
        type: "object",
        properties: {
          containerId: { type: "string", description: "Optional GTM container ID" },
          traceparent: { type: "string", description: "W3C traceparent header" },
        },
      },
      annotations: { readOnlyHint: true },
    },
  ];

  runBuiltInMcpServer("ga4-gtm-mcp", tools, async (name, args) => {
    if (name === "gtm_build_consent_mode_v2") {
      const analytics = Boolean(args.analytics ?? false);
      const marketing = Boolean(args.marketing ?? false);
      const adBit = marketing ? "1" : "0";
      const anBit = analytics ? "1" : "0";
      const seg = (b) => (b ? "t3" : "p3");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              delivered: false, modeOfOperation: "preview", providerValidated: false,
              ad_storage: marketing ? "granted" : "denied",
              analytics_storage: analytics ? "granted" : "denied",
              ad_user_data: marketing ? "granted" : "denied",
              ad_personalization: marketing ? "granted" : "denied",
              security_storage: "granted",
              wait_for_update: 500,
              gcs: `G1${adBit}${anBit}`,
              gcd: `13${seg(marketing)}${seg(analytics)}${seg(marketing)}${seg(marketing)}l5`,
            }),
          },
        ],
      };
    }
    if (name === "ga4_send_measurement_event") {
      const validName = value => /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(value);
      const params = { ...args.params };
      const invalid = () => ({
        isError: true,
        content: [{ type: "text", text: "Invalid GA4 preview fields" }],
      });
      if (!validName(args.eventName)) return invalid();
      for (const [key, value] of Object.entries(params)) {
        if (!validName(key) || key === "session_id" || key === "trace_id") return invalid();
        if (typeof value === "string" ? Array.from(value).length > 100 : !Number.isFinite(value)) return invalid();
      }
      if (args.sessionId !== undefined) {
        const id = Number(args.sessionId);
        if (!/^[1-9][0-9]*$/.test(args.sessionId) || !Number.isSafeInteger(id)) return invalid();
        params.session_id = id;
      }
      if (args.traceId !== undefined) {
        if (!/^[0-9a-f]{32}$/.test(args.traceId) || /^0+$/.test(args.traceId)) return invalid();
        params.trace_id = args.traceId;
      }
      if (Object.keys(params).length > 25) return invalid();
      if (args.clientId !== undefined && !args.clientId.trim()) return invalid();
      const payload = {
        client_id: args.clientId,
        consent: { ad_personalization: "DENIED" },
        events: [{ name: args.eventName, params }],
      };
      return { content: [{ type: "text", text: JSON.stringify({
        ok: true, delivered: false, modeOfOperation: "preview", providerValidated: false,
        missingFields: args.clientId ? [] : ["client_id"], payload,
      }) }] };
    }
    if (name === "gtm_build_server_preview_headers") {
      const headers = {};
      if (args.containerId !== undefined) {
        if (!/^GTM-[A-Z0-9]+$/.test(args.containerId)) return localToolError("Invalid container ID.");
        headers["x-gtm-container-id"] = args.containerId;
      }
      if (args.traceparent !== undefined) {
        if (!/^00-(?!0{32})[0-9a-f]{32}-(?!0{16})[0-9a-f]{16}-[0-9a-f]{2}$/.test(args.traceparent)) {
          return localToolError("Expected W3C version 00 trace context.");
        }
        headers.traceparent = args.traceparent;
      }
      return localToolText({ ok: true, delivered: false, modeOfOperation: "preview", headers });
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

function runThemeToolsMcpServer() {
  const tools = [
    {
      name: "theme_tools_list_28_canonical_packages",
      title: "List @theme.tools 28 Canonical Shared Packages",
      description: "List the local canonical package catalog. Installation and deployment are unverified.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_8_pillar_telemetry_snapshot",
      title: "Get Sovereign 8-Pillar Telemetry Architecture Snapshot",
      description: "Return intended telemetry settings. No live providers are checked.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_ai_gateway_canonicalize_prompt",
      title: "Canonicalize Prompt Prefix & Tools for @theme.tools/ai-gateway Cache Key",
      description: "Fingerprint the exact system blocks, model family and sorted tool names. This local digest does not predict provider cache hits.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          modelFamily: { type: "string" },
          systemBlocks: { type: "array", items: { type: "string" } },
          toolNames: { type: "array", items: { type: "string" } },
        },
        required: ["modelFamily", "systemBlocks"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_bitemporal_memory_ingest",
      title: "Append a versioned local fact",
      description: "Append a local fact. Optional validAtMs is the effective Unix time in milliseconds, no earlier than the current version and no later than now.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          subjectId: { type: "string" },
          predicate: { type: "string" },
          objectValue: { type: "string" },
          validAtMs: { type: "integer", minimum: 0 },
        },
        required: ["subjectId", "predicate", "objectValue"],
      },
    },
    {
      name: "theme_tools_bitemporal_memory_query",
      title: "Query local fact history",
      description: "Query local facts by effective time (asOfMs) and recorded knowledge (knownAtMs), both Unix milliseconds. Use includeSuperseded instead of asOfMs for history.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          subjectId: { type: "string" },
          predicate: { type: "string" },
          asOfMs: { type: "integer", minimum: 0 },
          knownAtMs: { type: "integer", minimum: 0 },
          includeSuperseded: { type: "boolean" },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_rate_core_web_vitals",
      title: "Rate Core Web Vitals and supporting metrics",
      description: "Rate supplied p75 values. LCP, INP, FCP and TTFB use milliseconds. CLS is unitless. FCP and TTFB are diagnostic.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          LCP: { type: "number", minimum: 0 },
          INP: { type: "number", minimum: 0 },
          CLS: { type: "number", minimum: 0 },
          FCP: { type: "number", minimum: 0 },
          TTFB: { type: "number", minimum: 0 },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_cloudflare_free_tier_manifest",
      title: "Get Cloudflare Free-Tier 5-WAF + RateLimit + Edge Security Headers Manifest",
      description: "Preview a local Cloudflare policy template. Plan eligibility and enforcement are unverified.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_voicekit_credits_runway",
      title: "Estimate VoiceKit credit runway",
      description: "Estimate remaining grant from caller-supplied consumption. No provider balance is fetched.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          consumedUsd: { type: "number", minimum: 0 },
        },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "media_video_build_voicekit_tts_request",
      title: "Build @theme.tools/media-video VoiceKit ($17k Credits) TTS Synthesis Descriptor",
      description: "Preview local speech request settings without contacting a provider.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          text: { type: "string" },
          voiceId: { type: "string" },
          modelId: { type: "string" },
          outputFormat: { type: "string" },
        },
        required: ["text"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "media_video_build_voicekit_podcast_request",
      title: "Build @theme.tools/media-video VoiceKit Studio Two-Host Podcast Descriptor",
      description: "Preview two-host podcast settings without submitting a job.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          hostAVoiceId: { type: "string" },
          hostBVoiceId: { type: "string" },
        },
        required: ["title"],
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: "theme_tools_compose_thin_shell_manifest",
      title: "Compose @theme.tools/sdk v2 Streamlined Thin-Shell Project Manifest",
      description: "Compose a local thin-shell configuration template without inspecting a repository or deployment.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          repoName: { type: "string" },
        },
        required: ["repoName"],
      },
      annotations: { readOnlyHint: true },
    },
  ];

  runBuiltInMcpServer("theme-tools-mcp", tools, async (name, args) => {
    if (Object.values(args).some(value => typeof value === "string" && !value.trim())) {
      return localToolError("Supply nonblank text values.");
    }
    if (name === "theme_tools_list_28_canonical_packages") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              totalPackages: 28,
              tier1Core: ["@theme.tools/themes", "@theme.tools/ui", "@theme.tools/blog", "@theme.tools/catalog", "@theme.tools/testing"],
              tier2CfNativeEngines: [
                "@theme.tools/workflows", "@theme.tools/integrations", "@theme.tools/social", "@theme.tools/scheduling", "@theme.tools/signing",
                "@theme.tools/forms", "@theme.tools/links", "@theme.tools/keys", "@theme.tools/notifications", "@theme.tools/crm",
                "@theme.tools/inbox", "@theme.tools/billing", "@theme.tools/status", "@theme.tools/kb", "@theme.tools/dataplane",
              ],
              tier3FoundationalUtilities: [
                "@theme.tools/telemetry", "@theme.tools/auth", "@theme.tools/flags", "@theme.tools/agent-ui",
                "@theme.tools/seo-geo", "@theme.tools/media-video", "@theme.tools/crawl-research", "@theme.tools/i18n-a11y",
              ],
            }),
          },
        ],
      };
    }
    if (name === "theme_tools_8_pillar_telemetry_snapshot") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              totalPillars: 8,
              all8PillarsReady: null,
              modeOfOperation: "template",
              langfuseTimeoutMs: 2500,
              langfuseCircuitBreakerStrikes: 3,
              langfuseOtlpV4Path: "/api/public/otel/v1/traces",
              posthogAiEvents: ["$ai_trace", "$ai_span", "$ai_generation", "$ai_feedback"],
              pillars: ["posthog", "sentry", "ga4", "gtm", "langfuse", "cloudflare-rum", "otel-traceparent", "promptfoo-evals"],
            }),
          },
        ],
      };
    }
    if (name === "theme_tools_ai_gateway_canonicalize_prompt") {
      const blocks = args.systemBlocks;
      const toolsSorted = [...(args.toolNames ?? [])].sort();
      const sha = createHash("sha256")
        .update(JSON.stringify({ modelFamily: args.modelFamily, blocks, toolsSorted }))
        .digest("hex");
      return localToolText({ cacheKeySha256: sha, sortedTools: toolsSorted, blockCount: blocks.length, scope: "local-prefix" });
    }
    const factFile = path.join(HOME_DIR, ".openclaw", "state", "bitemporal-facts.json");
    if (name === "theme_tools_bitemporal_memory_ingest") return appendThemeFact(factFile, args);
    if (name === "theme_tools_bitemporal_memory_query") return queryThemeFacts(factFile, args);
    if (name === "theme_tools_rate_core_web_vitals") {
      const thresholds = { LCP: [2500, 4000], CLS: [0.1, 0.25], INP: [200, 500], FCP: [1800, 3000], TTFB: [800, 1800] };
      const ratings = {};
      for (const [k, [good, poor]] of Object.entries(thresholds)) {
        if (typeof args[k] === "number") {
          ratings[k] = { core: ["LCP", "CLS", "INP"].includes(k), value: args[k], rating: args[k] <= good ? "good" : args[k] <= poor ? "needs-improvement" : "poor" };
        }
      }
      if (!Object.keys(ratings).length) return localToolError("Supply at least one measurement.");
      return localToolText({ ok: true, ratings, source: "caller-supplied" });
    }
    if (name === "theme_tools_cloudflare_free_tier_manifest") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              wafCustomRulesCount: 5,
              rateLimitRulesCount: 1,
              securityHeadersCount: 4,
              cacheRulesCount: 2,
              compressionRulesCount: 1,
              compressionAlgorithms: ["zstd", "brotli", "gzip"],
              configRulesCount: 1,
              smartTieredCache: "on",
              urlNormalizationScope: "both",
              urlNormalizationType: "cloudflare",
              zoneSettingsCount: 25,
              zonesEnforced: null,
              modeOfOperation: "template",
            }),
          },
        ],
      };
    }
    if (name === "media_video_build_voicekit_tts_request") {
      const voiceId = String(args.voiceId || "voicekit-sage");
      const modelId = String(args.modelId || "voicekit-neural-hd-v2");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              endpointVerified: false,
              packageName: "@theme.tools/media-video",
              primaryProvider: "voicekit",
              creditsGrantUsd: 17000,
              deprecatedProviderReplaced: "elevenlabs",
              endpointUrl: "https://api.voicekit.ai/v1/tts/synthesize",
              body: {
                text: String(args.text || ""),
                voice_id: voiceId,
                model_id: modelId,
                output_format: String(args.outputFormat || "mp3_44100_128"),
                speed: 1.0,
              },
              fallbackChain: [PIPER_FALLBACK],
            }),
          },
        ],
      };
    }
    if (name === "media_video_build_voicekit_podcast_request") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              endpointVerified: false,
              packageName: "@theme.tools/media-video",
              primaryProvider: "voicekit",
              creditsGrantUsd: 17000,
              endpointUrl: "https://api.voicekit.ai/v1/podcast/conversations",
              body: {
                title: String(args.title || "Deep-Dive Podcast"),
                mode: "conversation",
                host_a_voice_id: String(args.hostAVoiceId || "voicekit-sage"),
                host_b_voice_id: String(args.hostBVoiceId || "voicekit-river"),
                target_lufs: -16,
              },
            }),
          },
        ],
      };
    }
    if (name === "theme_tools_compose_thin_shell_manifest") {
      const repoName = String(args.repoName || "swarml.ink");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              schemaVersion: 2,
              project: repoName,
              consumerMode: "thin-shell",
              canonicalUpstream: "https://github.com/heymegabyte/theme.tools",
              runtimeAdapterPath: "src/theme-tools-thin-shell.ts",
              boundPackagesCount: null,
              targetPackagesCount: 28,
              modeOfOperation: "template",
              voiceAndMediaEngine: {
                package: "@theme.tools/media-video",
                primaryProvider: "voicekit",
                creditsGrantUsd: 17000,
                replacesDeprecated: "elevenlabs",
              },
              telemetry8Pillar: {
                package: "@theme.tools/telemetry",
                langfuseTimeoutMs: 2500,
                gtmConsentModeV2Default: "G100",
              },
              cloudflareFreeTierEdge: {
                dimensionsEnforced: null,
                targetDimensions: 13,
                compressionAlgorithms: ["zstd", "brotli", "gzip"],
              },
            }),
          },
        ],
      };
    }
    if (name === "theme_tools_voicekit_credits_runway") {
      const consumed = args.consumedUsd ?? null;
      const remaining = consumed === null ? null : Math.max(0, 17000 - consumed);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              provider: "voicekit",
              replacesDeprecatedProvider: "elevenlabs",
              balanceVerified: false,
              modeOfOperation: consumed === null ? "unknown" : "estimate",
              totalGrantUsd: 17000,
              consumedUsd: consumed,
              remainingUsd: remaining,
              providerChain: ["voicekit", PIPER_FALLBACK.provider],
              fallback: PIPER_FALLBACK,
            }),
          },
        ],
      };
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

// ── VoiceKit ($17,000 Startup Credits Tier — Replaces ElevenLabs) MCP Server ─

function runVoiceKitMcpServer() {
  const tools = [
    {
      name: "voicekit_credits_status",
      title: "VoiceKit grant configuration",
      description: "Show the planning grant and configured voice defaults. No live balance is available.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
    },
    {
      name: "voicekit_synthesize_speech",
      title: "Preview VoiceKit synthesis settings",
      description: "Preview voice, format, character count and fallback settings without synthesizing audio.",
      inputSchema: {
        type: "object",
        properties: {
          text: { type: "string", description: "Text to synthesize" },
          voiceId: { type: "string", description: "VoiceKit voice ID (default: voicekit-sage)" },
          format: { type: "string", enum: ["mp3", "wav", "opus"], description: "Audio output format" },
        },
        required: ["text"],
      },
    },
    {
      name: "voicekit_create_podcast_conversation",
      title: "Preview a two-host podcast plan",
      description: "Preview host configuration and source length without creating a podcast job.",
      inputSchema: {
        type: "object",
        properties: {
          briefMarkdown: { type: "string", description: "8-15K char source brief markdown" },
          hostVoiceA: { type: "string", description: "Host A voice ID (default: voicekit-sage)" },
          hostVoiceB: { type: "string", description: "Host B voice ID (default: voicekit-river)" },
          callbackUrl: { type: "string", description: "Optional webhook callback URL" },
        },
        required: ["briefMarkdown"],
      },
    },
    {
      name: "voicekit_deploy_voice_agent",
      title: "Build VoiceKit Real-Time Phone / WebRTC Intake Voice Agent Config",
      description: "Preview the voice agent webhook and tool URLs without deploying.",
      inputSchema: {
        type: "object",
        properties: {
          agentName: { type: "string", description: "Voice agent display name" },
          webhookBaseUrl: { type: "string", description: "Worker base URL hosting /api/voice-ai-intake/webhook/voicekit" },
        },
        required: ["agentName"],
      },
    },
  ];

  runBuiltInMcpServer("voicekit-mcp", tools, async (name, args) => {
    if (name === "voicekit_credits_status") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              provider: "voicekit",
              totalGrantUsd: 17000,
              remainingUsd: null,
              balanceVerified: false,
              alertStatus: "unknown",
              replacesDeprecatedProvider: "elevenlabs",
              elevenlabsPluginEnabled: false,
              defaultVoices: { hostA: "voicekit-sage", hostB: "voicekit-river" },
              providerChain: ["voicekit", PIPER_FALLBACK.provider],
              fallback: PIPER_FALLBACK,
            }),
          },
        ],
      };
    }
    if (name === "voicekit_synthesize_speech") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              provider: "voicekit",
              voiceId: args.voiceId ?? "voicekit-sage",
              format: args.format ?? "mp3",
              charCount: String(args.text ?? "").length,
              fallback: PIPER_FALLBACK,
            }),
          },
        ],
      };
    }
    if (name === "voicekit_create_podcast_conversation") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              provider: "voicekit-studio",
              modelId: "voicekit_studio_v2",
              mode: {
                type: "conversation",
                conversation: {
                  host_voice_id: args.hostVoiceA ?? "voicekit-sage",
                  guest_voice_id: args.hostVoiceB ?? "voicekit-river",
                },
              },
              sourceChars: String(args.briefMarkdown ?? "").length,
              callbackUrl: args.callbackUrl ?? null,
            }),
          },
        ],
      };
    }
    if (name === "voicekit_deploy_voice_agent") {
      const base = String(args.webhookBaseUrl ?? "https://swarml.ink").replace(/\/+$/, "");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ok: true,
              modeOfOperation: "preview",
              delivered: false,
              provider: "voicekit",
              agentName: args.agentName,
              transcriptWebhookUrl: `${base}/api/voice-ai-intake/webhook/voicekit`,
              toolEndpoints: [
                `${base}/api/voice-ai-intake/tool/book`,
                `${base}/api/voice-ai-intake/tool/capture-intent`,
                `${base}/api/voice-ai-intake/tool/schedule-callback`,
              ],
              authHeaderEnvKey: "VOICEKIT_TOOL_BEARER",
            }),
          },
        ],
      };
    }
    return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  });
}

// The JSON ledger stays portable. SQLite provides only a process-scoped writer reservation.
function readThemeFacts(filename) {
  let source;
  try {
    source = fs.readFileSync(filename, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const rows = JSON.parse(source);
  const time = value => Number.isSafeInteger(value) && value >= 0;
  if (!Array.isArray(rows) || !rows.every(row =>
    record(row) && ["factId", "subjectId", "predicate", "objectValue"].every(k => typeof row[k] === "string") &&
    time(row.ingestedAtMs) && time(row.validAtMs) &&
    ((row.supersededAtMs === null && row.invalidAtMs === null) ||
      (time(row.supersededAtMs) && row.supersededAtMs >= row.ingestedAtMs &&
       time(row.invalidAtMs) && row.invalidAtMs >= row.validAtMs)))) {
    throw new Error("Invalid fact ledger");
  }
  return rows;
}

function localToolText(payload) {
  return { content: [{ type: "text", text: JSON.stringify(payload) }] };
}

function localToolError(message) {
  return { isError: true, content: [{ type: "text", text: message }] };
}

async function appendThemeFact(filename, args) {
  const { DatabaseSync } = await import("node:sqlite");
  fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  const lock = new DatabaseSync(filename + ".lock.sqlite", { timeout: 3000 });
  try {
    lock.exec("BEGIN IMMEDIATE");
    const rows = readThemeFacts(filename);
    const now = Date.now();
    const ingestedAtMs = rows.reduce((ms, row) => Math.max(ms, row.ingestedAtMs + 1), now);
    const validAtMs = args.validAtMs ?? ingestedAtMs;
    if (!Number.isSafeInteger(ingestedAtMs) || !Number.isSafeInteger(validAtMs) ||
        (args.validAtMs !== undefined && validAtMs > now)) {
      return localToolError("Supply an effective millisecond timestamp no later than the current time.");
    }
    const { subjectId, predicate, objectValue } = args;
    const factId = "fact_" + randomUUID();
    for (const prior of rows) {
      if (prior.subjectId !== subjectId || prior.predicate !== predicate || prior.supersededAtMs !== null) continue;
      if (validAtMs < prior.validAtMs) return localToolError("The effective time precedes the current fact.");
      prior.invalidAtMs = validAtMs;
      prior.supersededAtMs = ingestedAtMs;
      prior.supersededByFactId = factId;
    }
    const ingestedFact = { factId, subjectId, predicate, objectValue, validAtMs, ingestedAtMs,
      invalidAtMs: null, supersededAtMs: null };
    rows.push(ingestedFact);
    const temp = filename + "." + randomUUID() + ".tmp";
    const fd = fs.openSync(temp, "wx", 0o600);
    try {
      try {
        fs.writeFileSync(fd, JSON.stringify(rows, null, 2) + "\n");
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(temp, filename);
    } catch (error) {
      fs.rmSync(temp, { force: true });
      throw error;
    }
    return localToolText({ ok: true, ingestedFact, totalFacts: rows.length });
  } finally {
    lock.close();
  }
}

function queryThemeFacts(filename, args) {
  const { asOfMs, knownAtMs, includeSuperseded } = args;
  if ([asOfMs, knownAtMs].some(ms => ms !== undefined && !Number.isSafeInteger(ms))) {
    return localToolError("Use safe integer milliseconds.");
  }
  if (includeSuperseded && asOfMs !== undefined) {
    return localToolError("Use includeSuperseded for history or asOfMs for a snapshot.");
  }
  const effective = asOfMs ?? knownAtMs ?? Infinity;
  const known = knownAtMs ?? Infinity;
  const facts = [];
  for (const row of readThemeFacts(filename)) {
    if (row.ingestedAtMs > known ||
        (args.subjectId !== undefined && row.subjectId !== args.subjectId) ||
        (args.predicate !== undefined && row.predicate !== args.predicate)) continue;
    // A historical snapshot must not reveal a replacement recorded after its cutoff.
    if (row.supersededAtMs !== null && row.supersededAtMs > known) {
      row.invalidAtMs = null;
      row.supersededAtMs = null;
      delete row.supersededByFactId;
    }
    if (!includeSuperseded && (row.validAtMs > effective ||
        (row.invalidAtMs !== null && row.invalidAtMs <= effective))) continue;
    facts.push(row);
  }
  return localToolText({ count: facts.length, facts });
}
