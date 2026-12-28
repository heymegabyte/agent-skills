#!/usr/bin/env -S node --experimental-strip-types
/**
 * Apply the declared zone policy or print a local manifest with --dry-run.
 * Named runs never touch account gateways. Plan availability varies by zone.
 * Counts reflect API results only, without proving live edge behavior.
 */
import { parseArgs } from "node:util";
import { closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const home = homedir();

function readSecretFile(name: string): string {
  const supplied = process.env[name]?.trim();
  if (supplied) return supplied;
  let fd: number | undefined;
  try {
    let dir = home;
    for (const part of [".config", "agent-fleet", "secrets"]) {
      dir = join(dir, part);
      const info = lstatSync(dir);
      if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o022)) return "";
    }
    fd = openSync(join(dir, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const info = fstatSync(fd);
    if (!info.isFile() || info.nlink !== 1 || info.uid !== process.getuid?.() ||
        (info.mode & 0o077) || info.size > 65536) return "";
    const buffer = Buffer.alloc(info.size + 1);
    if (readSync(fd, buffer) !== info.size) return "";
    return new TextDecoder("utf8", { fatal: true }).decode(buffer.subarray(0, info.size)).trim();
  } catch {
    return "";
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

let cfApiToken = "";

function buildAuthHeaders(): Record<string, string> {
  if (!cfApiToken) throw new Error("Missing scoped Cloudflare token");
  return {
    Authorization: `Bearer ${cfApiToken}`,
    "Content-Type": "application/json",
  };
}

export const FREE_WAF_CUSTOM_RULES = [
  {
    action: "block",
    description: "[Free-WAF-1] Block Sensitive Dotfiles, VCS, Env & Backup Leaks",
    enabled: true,
    expression:
      '(http.request.uri.path contains "/.env" or http.request.uri.path contains "/.git/" or http.request.uri.path contains "/.aws/" or http.request.uri.path contains "/.ssh/" or http.request.uri.path contains "/wp-config.php" or http.request.uri.path contains "/phpinfo.php" or ends_with(http.request.uri.path, ".sql") or ends_with(http.request.uri.path, ".bak"))',
  },
  {
    action: "block",
    description: "[Free-WAF-2] Block CMS, PHP, CGI & Path Traversal Exploit Probes",
    enabled: true,
    expression:
      '(http.request.uri.path contains "/wp-admin" or http.request.uri.path contains "/wp-login.php" or http.request.uri.path contains "/xmlrpc.php" or http.request.uri.path contains "/vendor/phpunit" or http.request.uri.path contains "/cgi-bin/" or http.request.uri.path contains "../" or http.request.uri.path contains "/actuator/")',
  },
  {
    action: "block",
    description: "[Free-WAF-3] Block Known Vulnerability Scanner & Exploit User-Agents",
    enabled: true,
    expression:
      '(lower(http.user_agent) contains "sqlmap" or lower(http.user_agent) contains "nikto" or lower(http.user_agent) contains "nuclei" or lower(http.user_agent) contains "masscan" or lower(http.user_agent) contains "zgrab" or lower(http.user_agent) contains "acunetix" or lower(http.user_agent) contains "nessus" or lower(http.user_agent) contains "dirbuster" or lower(http.user_agent) contains "gobuster")',
  },
  {
    action: "block",
    description: "[Free-WAF-4] Enforce Standard HTTP Methods & Block TRACE/TRACK Abuse",
    enabled: true,
    expression: '(not http.request.method in {"GET" "HEAD" "POST" "PUT" "PATCH" "DELETE" "OPTIONS"})',
  },
  {
    action: "managed_challenge",
    description: "[Free-WAF-5] Managed Challenge on Empty-UA Automated Auth & Admin Probes",
    enabled: true,
    expression:
      '((starts_with(http.request.uri.path, "/admin") or starts_with(http.request.uri.path, "/api/auth/sign-in") or http.request.uri.path eq "/login") and http.user_agent eq "")',
  },
] as const;

export const FREE_RATELIMIT_RULES = [
  {
    action: "block",
    description: "[Free-RateLimit-1] Protect Auth & Login POST Endpoints Against Brute-Force Floods",
    enabled: true,
    expression:
      '((starts_with(http.request.uri.path, "/api/auth/") or http.request.uri.path eq "/login") and http.request.method eq "POST")',
    ratelimit: {
      characteristics: ["cf.colo.id", "ip.src"],
      period: 10,
      requests_per_period: 25,
      mitigation_timeout: 10,
    },
  },
] as const;

export const FREE_SECURITY_HEADER_RULES = [
  {
    action: "rewrite",
    description:
      "[Free-Headers-1] Enforce Edge Security Headers (nosniff, Referrer-Policy, Cross-Domain, Permissions-Policy)",
    enabled: true,
    expression: "true",
    action_parameters: {
      headers: {
        "X-Content-Type-Options": { operation: "set", value: "nosniff" },
        "Referrer-Policy": { operation: "set", value: "strict-origin-when-cross-origin" },
        "X-Permitted-Cross-Domain-Policies": { operation: "set", value: "none" },
        "Permissions-Policy": {
          operation: "set",
          value: "camera=(), microphone=(), geolocation=(), payment=()",
        },
      },
    },
  },
] as const;

export const FREE_CACHE_RULES = [
  {
    action: "set_cache_settings",
    description: "[Free-Cache-1] Bypass Edge Cache for Dynamic API, Auth, MCP, Webhook & Admin Routes",
    enabled: true,
    expression:
      '(http.request.uri.path eq "/api" or starts_with(http.request.uri.path, "/api/") or starts_with(http.request.uri.path, "/auth") or starts_with(http.request.uri.path, "/admin") or starts_with(http.request.uri.path, "/webhook") or starts_with(http.request.uri.path, "/mcp"))',
    action_parameters: {
      cache: false,
    },
  },
  {
    action: "set_cache_settings",
    description: "[Free-Cache-2] Respect Origin Cache Policy for Public Assets",
    enabled: true,
    // Extensions can occur on private routes. Only the origin knows which asset URLs are immutable.
    expression: 'starts_with(http.request.uri.path, "/assets/")',
    action_parameters: {
      cache: true,
      edge_ttl: { mode: "bypass_by_default" },
      browser_ttl: { mode: "respect_origin" },
    },
  },
] as const;

export const FREE_COMPRESSION_RULES = [
  {
    action: "compress_response",
    description: "[Free-Compress-1] Prefer Zstd, Brotli & Gzip Across All Compressible Web, API & WASM Responses",
    enabled: true,
    expression:
      'http.response.content_type.media_type in {"text/html" "text/css" "application/javascript" "text/javascript" "application/json" "application/problem+json" "image/svg+xml" "application/xml" "text/plain" "application/wasm"}',
    action_parameters: {
      algorithms: [{ name: "zstd" }, { name: "brotli" }, { name: "gzip" }],
    },
  },
] as const;

export const FREE_CONFIG_RULES = [
  {
    action: "set_config",
    description: "[Free-Config-1] Disable Email Obfuscation on API, Auth, MCP & Webhook JSON Endpoints",
    enabled: true,
    expression:
      '(starts_with(http.request.uri.path, "/api/") or starts_with(http.request.uri.path, "/webhook") or starts_with(http.request.uri.path, "/mcp"))',
    action_parameters: {
      email_obfuscation: false,
    },
  },
] as const;

export const MEGABYTE_SPACE_ROWY_FIREBASE_CONFIG_RULE = {
  action: "set_config",
  description: "[Free-Config-2] Firebase Hosting Origin SSL Compatibility for rowy.megabyte.space",
  enabled: true,
  expression: '(http.host eq "rowy.megabyte.space")',
  action_parameters: {
    ssl: "full",
  },
} as const;

export interface CloudflareConfigRule {
  readonly action: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly expression: string;
  readonly action_parameters: Record<string, unknown>;
}

export function buildZoneConfigRules(
  zoneName: string,
  existingRules: ReadonlyArray<Record<string, unknown>> = [],
): CloudflareConfigRule[] {
  const rules: CloudflareConfigRule[] = [...FREE_CONFIG_RULES];
  const seenExpressions = new Set<string>(rules.map((r) => r.expression));

  if (zoneName === "megabyte.space") {
    rules.push(MEGABYTE_SPACE_ROWY_FIREBASE_CONFIG_RULE);
    seenExpressions.add(MEGABYTE_SPACE_ROWY_FIREBASE_CONFIG_RULE.expression);
  }

  for (const existing of existingRules) {
    const actionParams = (existing.action_parameters ?? {}) as Record<string, unknown>;
    const expression = typeof existing.expression === "string" ? existing.expression : "";
    const description =
      typeof existing.description === "string"
        ? existing.description
        : "[Free-Config-Custom] Host-Specific Origin SSL Override";
    if (
      existing.action === "set_config" &&
      actionParams.ssl === "full" &&
      expression.length > 0 &&
      !seenExpressions.has(expression)
    ) {
      rules.push({
        action: "set_config",
        description,
        enabled: existing.enabled !== false,
        expression,
        action_parameters: actionParams,
      });
      seenExpressions.add(expression);
    }
  }

  return rules;
}

export const FREE_ZONE_SETTINGS_ITEMS = [
  { id: "0rtt", value: "on" },
  { id: "always_online", value: "on" },
  { id: "always_use_https", value: "on" },
  { id: "automatic_https_rewrites", value: "on" },
  { id: "brotli", value: "on" },
  { id: "browser_check", value: "on" },
  { id: "early_hints", value: "on" },
  { id: "ech", value: "on" },
  { id: "email_obfuscation", value: "on" },
  { id: "hotlink_protection", value: "on" },
  { id: "http3", value: "on" },
  { id: "ip_geolocation", value: "on" },
  { id: "ipv6", value: "on" },
  { id: "min_tls_version", value: "1.2" },
  { id: "opportunistic_encryption", value: "on" },
  { id: "opportunistic_onion", value: "on" },
  { id: "pq_keyex", value: "on" },
  { id: "privacy_pass", value: "on" },
  { id: "pseudo_ipv4", value: "add_header" },
  { id: "replace_insecure_js", value: "on" },
  { id: "security_header", value: { strict_transport_security: { enabled: true, max_age: 31536000, include_subdomains: true, preload: true, nosniff: true } } },
  { id: "security_level", value: "medium" },
  { id: "tls_1_3", value: "zrt" },
  { id: "websockets", value: "on" },
] as const;

interface ApiObject { [key: string]: unknown }
interface Resource extends ApiObject { id: string }
function object(value: unknown): value is ApiObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function matches(actual: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) return Array.isArray(actual) && expected.length === actual.length &&
    expected.every((value, i) => matches(actual[i], value));
  if (object(expected)) return object(actual) && Object.entries(expected).every(([key, value]) => matches(actual[key], value));
  return actual === expected;
}

// Leave headroom below the shared Cloudflare API ceiling. Other processes may share the quota.
const windowMs = 300_000;
const windowBudget = 1_100;
const sent: number[] = [];
let limited = false;
async function reserveRequest() {
  while (!limited) {
    const now = performance.now();
    while (sent.length && sent[0] <= now - windowMs) sent.shift();
    if (sent.length < windowBudget) {
      sent.push(now);
      return;
    }
    await new Promise(resolve => setTimeout(resolve, Math.ceil(sent[0] + windowMs - now)));
  }
  throw new Error("Rate limited");
}

async function request(path: string, method = "GET", body?: unknown, allowMissing = false) {
  await reserveRequest();
  const res = await fetch("https://api.cloudflare.com/client/v4" + path, {
    method, redirect: "error", headers: buildAuthHeaders(), signal: AbortSignal.timeout(15_000),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 429) limited = true;
  const data: unknown = await res.json();
  if (allowMissing && res.status === 404 && object(data) && data.success === false) return null;
  if (!res.ok || !object(data) || data.success !== true || data.result == null ||
      (data.errors !== undefined && (!Array.isArray(data.errors) || data.errors.length))) {
    throw new Error("Unconfirmed Cloudflare response");
  }
  return data;
}

async function inventory(path: string): Promise<Resource[]> {
  const seen = new Set<string>();
  const rows: Resource[] = [];
  let pages: number | undefined;
  for (let page = 1; ; page++) {
    const url = path + (path.includes("?") ? "&" : "?") + "per_page=50&page=" + page;
    const data = await request(url);
    if (!Array.isArray(data?.result)) throw new Error("Invalid inventory");
    const info = data.result_info;
    if (info !== undefined) {
      if (!object(info) || info.page !== page) throw new Error("Invalid page");
      if (info.total_pages !== undefined) {
        const total = info.total_pages;
        if (typeof total !== "number" || !Number.isSafeInteger(total) || total < 0 ||
            (pages !== undefined && pages !== total) || (total < page && data.result.length)) throw new Error("Invalid page count");
        pages = total;
      }
    }
    for (const row of data.result) {
      if (!object(row) || typeof row.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(row.id) || seen.has(row.id)) {
        throw new Error("Invalid or repeated inventory ID");
      }
      seen.add(row.id);
      rows.push({ ...row, id: row.id });
    }
    if (pages !== undefined && !data.result.length && pages > 0) throw new Error("Incomplete inventory");
    if (pages !== undefined ? page >= pages : data.result.length < 50) {
      if (object(info) && info.total_count !== undefined && rows.length !== info.total_count) throw new Error("Incomplete inventory");
      return rows;
    }
  }
}

async function confirmed(path: string, method: string, body: ApiObject, expected: ApiObject = body) {
  try {
    return matches((await request(path, method, body))?.result, expected);
  } catch {
    return false;
  }
}

interface Rule {
  readonly description: string;
  readonly expression: string;
}

// Legacy managed rules can still override the new pair, even when both desired entries exist.
function reviewCacheRules(rows: readonly ApiObject[]) {
  for (const rule of FREE_CACHE_RULES) {
    const marker = rule.description.split(" ")[0];
    const managed = rows.filter(row => typeof row.description === "string" && row.description.startsWith(marker));
    if (managed.length > 1 || (managed.length === 1 && !matches(managed[0], rule))) {
      throw new Error("Existing cache rule requires review");
    }
  }
}

// Create missing phases or add individual rules. A whole-phase PUT deletes omitted rules.
async function reconcilePhase(zone: string, phase: string, desired: readonly Rule[]) {
  const base = zone + "/rulesets";
  const read = await request(base + "/phases/" + phase + "/entrypoint", "GET", undefined, true);
  let result = read?.result;
  if (read === null) {
    result = (await request(base, "POST", { name: "default", kind: "zone", phase, rules: desired }))?.result;
  } else {
    if (!object(result) || typeof result.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(result.id) ||
        !Array.isArray(result.rules) || !result.rules.every(object)) throw new Error("Invalid phase");
    const path = base + "/" + result.id + "/rules";
    const existing = result.rules;
    if (phase === "http_request_cache_settings") reviewCacheRules(existing);
    const missing = desired.filter(rule => !existing.some(row => matches(row, rule)));
    if (missing.some(rule => existing.some(row => row.description === rule.description || row.expression === rule.expression))) {
      throw new Error("Existing rule requires review");
    }
    for (const rule of missing) {
      result = (await request(path, "POST", rule))?.result;
      if (!object(result) || !Array.isArray(result.rules) || !result.rules.some(item => matches(item, rule))) {
        throw new Error("Unconfirmed rule addition");
      }
    }
  }
  const rules = object(result) ? result.rules : undefined;
  return Array.isArray(rules) && desired.every(rule => rules.some(item => matches(item, rule))) ? desired.length : 0;
}

async function hardenZone(resource: Resource) {
  const zone = "/zones/" + resource.id;
  const failures: string[] = [];
  const apply = async (path: string, method: string, body: ApiObject, expected = body) => {
    const ok = await confirmed(zone + "/" + path, method, body, expected);
    if (!ok) failures.push(path);
    return ok;
  };
  const phase = async (name: string, rules: readonly Rule[]) => {
    const count = await reconcilePhase(zone, name, rules).catch(() => 0);
    if (!count) failures.push(name);
    return count;
  };
  const settings = [];
  for (const item of FREE_ZONE_SETTINGS_ITEMS) {
    settings.push(await apply("settings/" + item.id, "PATCH", { value: item.value }, item));
  }
  const result = {
    zoneId: resource.id, zoneName: resource.name,
    settingsApplied: settings.every(Boolean),
    speedBrainEnabled: await apply("settings/speed_brain", "PATCH", { value: "on" }),
    tieredCacheEnabled: await apply("cache/tiered_cache_smart_topology_enable", "PATCH", { value: "on" }),
    botFightModeEnabled: await apply("bot_management", "PUT", { enable_js: true, fight_mode: true, ai_bots_protection: "block" }),
    leakedCredsEnabled: await apply("leaked-credential-checks", "POST", { enabled: true }),
    pageShieldEnabled: await apply("page_shield", "PUT", {
      enabled: true, use_cloudflare_reporting_endpoint: true, use_connection_url_path: false,
    }),
    dnssecEnabled: await apply("dnssec", "PATCH", { status: "active" }),
    urlNormalizationEnabled: await apply("url_normalization", "PUT", { type: "cloudflare", scope: "both" }),
    wafRulesCount: await phase("http_request_firewall_custom", FREE_WAF_CUSTOM_RULES),
    rateLimitRulesCount: await phase("http_ratelimit", FREE_RATELIMIT_RULES),
    securityHeaderRulesCount: await phase("http_response_headers_transform", FREE_SECURITY_HEADER_RULES),
    cacheRulesCount: await phase("http_request_cache_settings", FREE_CACHE_RULES),
    compressionRulesCount: await phase("http_response_compression", FREE_COMPRESSION_RULES),
    configRulesCount: await phase("http_config_settings", buildZoneConfigRules(String(resource.name))),
  };
  return { ...result, ok: failures.length === 0, failures };
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { "dry-run": { type: "boolean" } } });
  if (values["dry-run"]) {
    console.log(JSON.stringify({
      ok: true, mode: "manifest-only", applied: false, totalZonesHardened: 0,
      reason: "Dry run",
      wafRulesPerZone: FREE_WAF_CUSTOM_RULES.length, rateLimitRulesPerZone: FREE_RATELIMIT_RULES.length,
      securityHeadersPerZone: Object.keys(FREE_SECURITY_HEADER_RULES[0].action_parameters.headers).length,
      zoneSettingsPerZone: FREE_ZONE_SETTINGS_ITEMS.length,
    }));
    return;
  }

  cfApiToken = readSecretFile("CLOUDFLARE_API_TOKEN");
  if (!cfApiToken || /[^\x21-\x7e]/.test(cfApiToken)) {
    console.log(JSON.stringify({ ok: false, mode: "preflight", applied: false, totalZonesHardened: 0,
      reason: "A scoped CLOUDFLARE_API_TOKEN is required" }));
    process.exitCode = 1;
    return;
  }
  const cfAccountId = positionals.length ? "" : readSecretFile("CLOUDFLARE_ACCOUNT_ID");
  if (cfAccountId && !/^[a-zA-Z0-9_-]+$/.test(cfAccountId)) throw new Error("Invalid account ID");
  const names = new Set(positionals.map(name => name.toLowerCase()));
  const all = await inventory("/zones?status=active");
  const unique = new Set<string>();
  const targets = all.filter(row => {
    if (row.status !== "active" || typeof row.name !== "string" || !row.name.trim() || unique.has(row.name.toLowerCase())) {
      throw new Error("Invalid active zone");
    }
    unique.add(row.name.toLowerCase());
    return !names.size || names.has(row.name.toLowerCase());
  });
  if (!targets.length || (names.size && targets.length !== names.size)) throw new Error("Incomplete target selection");
  const gatewayPath = "/accounts/" + encodeURIComponent(cfAccountId) + "/ai-gateway/gateways";
  const gateways = cfAccountId && !names.size ? await inventory(gatewayPath) : [];
  const results = [];
  for (let i = 0; i < targets.length; i += 6) {
    results.push(...await Promise.all(targets.slice(i, i + 6).map(hardenZone)));
  }

  let aiGatewaysHardened = 0;
  const policy = { collect_logs: true, log_classification: true, retry_max_attempts: 3, retry_delay: 1000, retry_backoff: "exponential" };
  for (const gateway of gateways) {
    if (await confirmed(gatewayPath + "/" + gateway.id, "PUT", { ...gateway, ...policy }, { id: gateway.id, ...policy })) {
      aiGatewaysHardened++;
    }
  }

  const summary = {
    ok: results.every(row => row.ok) && aiGatewaysHardened === gateways.length,
    timestamp: new Date().toISOString(), mode: "api-results", limited,
    totalZonesTargeted: targets.length,
    totalZonesHardened: results.filter(row => row.ok).length,
    wafConfiguredZones: results.filter(row => row.wafRulesCount).length,
    rateLimitConfiguredZones: results.filter(row => row.rateLimitRulesCount).length,
    securityHeadersConfiguredZones: results.filter(row => row.securityHeaderRulesCount).length,
    cacheRulesConfiguredZones: results.filter(row => row.cacheRulesCount).length,
    compressionRulesConfiguredZones: results.filter(row => row.compressionRulesCount).length,
    configRulesConfiguredZones: results.filter(row => row.configRulesCount).length,
    tieredCacheConfiguredZones: results.filter(row => row.tieredCacheEnabled).length,
    botFightModeConfiguredZones: results.filter(row => row.botFightModeEnabled).length,
    leakedCredsConfiguredZones: results.filter(row => row.leakedCredsEnabled).length,
    pageShieldConfiguredZones: results.filter(row => row.pageShieldEnabled).length,
    dnssecConfiguredZones: results.filter(row => row.dnssecEnabled).length,
    urlNormalizationConfiguredZones: results.filter(row => row.urlNormalizationEnabled).length,
    settingsConfiguredZones: results.filter(row => row.settingsApplied).length,
    speedBrainConfiguredZones: results.filter(row => row.speedBrainEnabled).length,
    aiGatewaysTargeted: gateways.length, aiGatewaysHardened, zones: results,
  };
  const output = JSON.stringify(summary, null, 2) + "\n";
  const paths = ["/tmp/cloudflare-free-tier-hardening-report.json"];
  if (existsSync(join(home, ".openclaw"))) paths.push(join(home, ".openclaw", "cloudflare-free-tier-hardening-report.json"));
  for (const path of paths) {
    try { writeFileSync(path, output, "utf8"); }
    catch { console.error("Could not persist Cloudflare report"); process.exitCode = 1; }
  }
  process.stdout.write(output);
  if (!summary.ok) process.exitCode = 1;
}

if (import.meta.main) {
  main().catch(() => {
    console.log(JSON.stringify({ ok: false, mode: "preflight", totalZonesHardened: 0, limited }));
    process.exitCode = 1;
  });
}
