#!/usr/bin/env node
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { resolve, join } from "node:path";
import { BlockList, isIP } from "node:net";
import { getNodeValue, parseTree, visit } from "jsonc-parser";
import { parse as parseToml } from "smol-toml";

const home = homedir();
const config = process.env.XDG_CONFIG_HOME || join(home, ".config");
const paths = new Set([
  ...[".mcp.json", ".github/mcp.json", ".vscode/mcp.json", ".gemini/settings.json",
    "opencode.json", "opencode.jsonc"].map(file => resolve(file)),
  join(home, ".claude.json"),
  join(home, ".claude/settings.json"),
  join(home, ".gemini/settings.json"),
  join(config, "opencode/opencode.json"),
  join(config, "opencode/opencode.jsonc"),
  join(home, ".copilot/mcp-config.json"),
  join(process.env.CODEX_HOME || join(home, ".codex"), "config.toml"),
]);

const table = value => !!value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);
function requireValid(condition) {
  if (!condition) throw new Error("Invalid inventory");
}

function readConfig(path) {
  const limit = 2 * 1024 * 1024;
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    requireValid(stat.isFile() && stat.size <= limit);
    const bytes = Buffer.alloc(stat.size + 1);
    let used = 0;
    while (used < bytes.length) {
      const count = readSync(fd, bytes, used, bytes.length - used);
      if (!count) break;
      used += count;
    }
    requireValid(used === stat.size);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used));
  } finally {
    closeSync(fd);
  }
}

function decode(path) {
  const raw = readConfig(path);
  if (path.endsWith(".toml")) return parseToml(raw);
  const stack = [];
  visit(raw, {
    onObjectBegin() { stack.push(new Set()); },
    onObjectEnd() { stack.pop(); },
    onObjectProperty(key) {
      requireValid(!stack.at(-1).has(key));
      stack.at(-1).add(key);
    },
    onError() { requireValid(false); },
  }, { allowTrailingComma: true });
  const errors = [];
  const tree = parseTree(raw, errors, { allowTrailingComma: true });
  requireValid(tree && !errors.length);
  return getNodeValue(tree);
}

const loopback = new BlockList();
loopback.addSubnet("127.0.0.0", 8);
loopback.addAddress("::1", "ipv6");
const nonblank = value => typeof value === "string" && !!value.trim();
const reasons = {
  "direct-cloudflare-api": "Keep direct to avoid nested Code Mode.",
  "local-only": "Loopback requires deliberate re-hosting.",
  "stdio-local": "Local command transport.",
  "portal-candidate": "Check reachability, access and upstream Code Mode before routing.",
  inspect: "Review transport, activation and reachability manually.",
};

function classify(cfg) {
  if (!table(cfg) || cfg.disabled === true || cfg.enabled === false) return "inspect";
  const keys = ["url", "httpUrl", "serverUrl", "server_url", "endpoint"].filter(key => Object.hasOwn(cfg, key));
  if (Object.hasOwn(cfg, "command")) {
    const valid = nonblank(cfg.command) || (Array.isArray(cfg.command) && nonblank(cfg.command[0]) &&
      cfg.command.every(arg => typeof arg === "string"));
    return valid && !keys.length && [undefined, "local", "stdio"].includes(cfg.type) ? "stdio-local" : "inspect";
  }
  if (keys.length !== 1 || ![undefined, "http", "sse", "remote", "streamable-http"].includes(cfg.type)) return "inspect";
  const raw = cfg[keys[0]];
  if (!nonblank(raw) || !/^https?:\/\/[^/\s]/i.test(raw) || /[\s\\{}]/.test(raw) || !URL.canParse(raw)) return "inspect";
  const url = new URL(raw);
  if (url.username || url.password) return "inspect";
  const host = url.hostname.replace(/\.$/, "").replace(/^\[|\]$/g, "");
  const ip = isIP(host);
  if (host === "localhost" || host.endsWith(".localhost") ||
      (ip && loopback.check(host, ip === 6 ? "ipv6" : "ipv4"))) return "local-only";
  if (host === "mcp.cloudflare.com") {
    return url.protocol === "https:" && !url.port && /^\/mcp\/?$/.test(url.pathname) ? "direct-cloudflare-api" : "inspect";
  }
  if (ip || !host.includes(".") || /\.(local|internal|lan|home|invalid|test|onion|home\.arpa)$/.test(host) ||
      host.split(".").some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return "inspect";
  return "portal-candidate";
}

function inventory(source) {
  const root = decode(source);
  requireValid(table(root));
  const scopes = [root];
  if (source === join(home, ".claude.json") && Object.hasOwn(root, "projects")) {
    requireValid(table(root.projects));
    scopes.push(...Object.values(root.projects));
  }
  const rows = [];
  for (const scope of scopes) {
    requireValid(table(scope));
    const keys = source.endsWith(".toml") ? ["mcp_servers"] :
      /opencode\.jsonc?$/.test(source) ? ["mcp"] : ["servers", "mcpServers"];
    for (const key of keys) {
      if (!Object.hasOwn(scope, key)) continue;
      requireValid(table(scope[key]));
      for (const [name, cfg] of Object.entries(scope[key])) {
        const disposition = classify(cfg);
        rows.push({ source, name, disposition, reason: reasons[disposition] });
      }
    }
  }
  return rows;
}

const scanned = [], errors = [], servers = [];
const seen = new Set();
for (const source of paths) {
  try {
    const stat = lstatSync(source, { throwIfNoEntry: false });
    if (!stat) continue;
    requireValid(stat.isFile());
    const identity = realpathSync(source);
    if (seen.has(identity)) continue;
    seen.add(identity);
    for (const row of inventory(source)) servers.push(row);
  } catch {
    errors.push({ source, reason: "Unreadable, linked, oversized or invalid configuration." });
  }
  scanned.push(source);
}
if (errors.length) process.exitCode = 1;
const count = kind => servers.filter(row => row.disposition === kind).length;
console.log(JSON.stringify({
  generatedAt: new Date().toISOString(), scanned, errors,
  summary: {
    total: servers.length,
    portalCandidates: count("portal-candidate"),
    directCloudflareApi: count("direct-cloudflare-api"),
    localOnly: count("local-only") + count("stdio-local"),
    inspect: count("inspect"),
  },
  servers,
}, null, 2));
