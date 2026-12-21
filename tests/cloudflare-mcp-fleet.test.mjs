import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const audit = fileURLToPath(new URL("../bin/audit-cloudflare-mcp-fleet.mjs", import.meta.url));

function fixture(t, files, status = 0) {
  const root = mkdtempSync(join(tmpdir(), "inventory-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, data] of Object.entries(files)) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    if (typeof data === "function") data(file);
    else writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
  }
  const result = spawnSync(process.execPath, [audit], {
    cwd: root, env: { HOME: root, USERPROFILE: root }, timeout: 5000, encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /CANARY/);
  return JSON.parse(result.stdout);
}

test("native transports preserve source boundaries and redact connection values", t => {
  const report = fixture(t, {
    ".vscode/mcp.json": '{"servers":{"one":{"url":"https://example.com/*x*/?token=CANARY"},}, // ok\n}',
    ".claude.json": { projects: { "/a": { mcpServers: { two: { command: "CANARY", args: ["https://example.com"] } } } } },
    ".config/opencode/opencode.jsonc": { mcp: { three: { type: "local", command: ["CANARY"] } } },
    ".gemini/settings.json": { mcpServers: { four: { httpUrl: "https://mcp.cloudflare.com/mcp" } } },
    ".codex/config.toml": '[mcp_servers.five]\nurl = "https://example.com/CANARY"',
    ".claude/settings.json": { unrelated: { servers: { bogus: {} } } },
  });
  assert.deepEqual(report.summary, { total: 5, portalCandidates: 2, directCloudflareApi: 1, localOnly: 2, inspect: 0 });
  assert.equal(report.errors.length, 0);
});

test("local, invalid and contradictory endpoints never become portal candidates", t => {
  const mcpServers = Object.fromEntries([
    "http://127.3.2.1", "http://[::ffff:127.0.0.1]", "http://foo.localhost.",
    "http://10.3.2.1", "http://[fc00::1]", "http://169.254.169.254", "http://host.local",
    "https://[", "https://CANARY@example.com", "ftp://example.com", "http://intranet",
  ].map((url, i) => [i, { url }]));
  mcpServers.mix = { command: "node", url: "https://example.com" };
  mcpServers.bad = { type: "stdio", url: "https://example.com" };
  mcpServers.disabled = { enabled: false, url: "https://example.com" };
  const { summary } = fixture(t, { ".mcp.json": { mcpServers } });
  assert.equal(summary.portalCandidates, 0);
  assert.equal(summary.localOnly, 3);
  assert.equal(summary.inspect, 11);
});

test("partial scans retain good entries and report failures without parser detail", t => {
  const report = fixture(t, {
    ".mcp.json": '{"CANARY":',
    ".github/mcp.json": '{"servers":{},"servers":{}}',
    ".vscode/mcp.json": { servers: [] },
    ".gemini/settings.json": " ".repeat(2097153),
    ".claude.json": file => symlinkSync("missing", file),
    ".copilot/mcp-config.json": { mcpServers: { valid: { command: "true" } } },
  }, 1);
  assert.equal(report.errors.length, 5);
  assert.equal(report.servers[0].name, "valid");
  assert.equal(report.scanned.length, 6);
});

test("missing optional files produce a clean empty inventory", t => {
  assert.deepEqual(fixture(t, {}).scanned, []);
});
