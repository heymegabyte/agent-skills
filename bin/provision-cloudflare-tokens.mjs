#!/usr/bin/env node
// @file bin/provision-cloudflare-tokens.mjs
// @description Mint the estate's canonical "perfect set" of narrowly-scoped Cloudflare API tokens —
// one per service/purpose — via the CF API, then store each in Infisical (the host workspace from
// ~/.infisical.json, env=prod, path=/) using the logged-in `infisical` user session. Idempotent:
// skips a token whose NAME already exists at Cloudflare. NEVER prints a token value; stores via a
// 0600 temp .env + CLI --file, then removes it. Prints only name · scope-summary · status.
// Sibling of provision-oauth.sh / provision-exa.sh. Doctrine: rules/credential-automation.md.
//
// Auth (first available wins):
//   CF_MINT_TOKEN env            → Bearer, a token with "API Tokens: Edit" (PREFERRED — no global key)
//   CLOUDFLARE_API_KEY+_EMAIL    → global-key headers (break-glass; operator-installed fresh key)
// Usage:
//   node bin/provision-cloudflare-tokens.mjs --dry   # resolve perms + show plan, mint nothing
//   node bin/provision-cloudflare-tokens.mjs         # mint missing tokens + store in Infisical
import { execFileSync } from "node:child_process";
import { writeFileSync, rmSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

const API = "https://api.cloudflare.com/client/v4";
const GET = `${homedir()}/.local/bin/get-secret`;
const WORKSPACE = JSON.parse(readFileSync(`${homedir()}/.infisical.json`, "utf8")).workspaceId;
const DRY = process.argv.includes("--dry");

function getSecret(name) {
  try { return execFileSync(GET, [name], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null; }
  catch { return null; }
}
function authHeaders() {
  if (process.env.CF_MINT_TOKEN) return { authorization: `Bearer ${process.env.CF_MINT_TOKEN}` };
  const key = process.env.CLOUDFLARE_API_KEY || getSecret("CLOUDFLARE_API_KEY");
  const email = process.env.CLOUDFLARE_EMAIL || getSecret("CLOUDFLARE_EMAIL");
  if (key && email) return { "x-auth-key": key, "x-auth-email": email };
  throw new Error("No CF auth: set CF_MINT_TOKEN (a token with 'API Tokens: Edit'), or CLOUDFLARE_API_KEY + CLOUDFLARE_EMAIL.");
}
async function cf(path, init = {}) {
  const r = await fetch(`${API}${path}`, { ...init, headers: { "content-type": "application/json", ...authHeaders(), ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!j.success) throw new Error(`CF ${init.method || "GET"} ${path} → ${r.status} ${JSON.stringify(j.errors || j).slice(0, 300)}`);
  return j.result;
}
function storeInfisical(name, value) {
  const f = `/tmp/.cf-tok-${name}.env`;
  const old = process.umask(0o077);
  try {
    writeFileSync(f, `${name}=${value}\n`, { mode: 0o600 });
    execFileSync("infisical", ["secrets", "set", "--file", f, "--projectId", WORKSPACE, "--env", "prod", "--path", "/"],
      { stdio: ["ignore", "ignore", "ignore"] });
  } finally { rmSync(f, { force: true }); process.umask(old); }
}

// The canonical per-service token set. `acct`/`zone`/`user` list CF permission-group NAMES (resolved
// → IDs at runtime). Resources default to "*"; tighten per-token once stable (least privilege).
const TOKENS = [
  { secret: "CLOUDFLARE_TOKEN_ADMIN",         user: ["API Tokens Write"] },
  { secret: "CLOUDFLARE_TOKEN_DEPLOY",        acct: ["Workers Scripts Write","Workers KV Storage Write","Workers R2 Storage Write","D1 Write","Workers AI Write","Queues Write","Cloudflare Pages Write","Vectorize Write","Account Settings Read"], zone: ["Workers Routes Write"], user: ["Memberships Read"] },
  { secret: "CLOUDFLARE_TOKEN_DNS",           acct: ["Zone Write"], zone: ["DNS Write","Zone Read","Zone Settings Write","SSL and Certificates Write"] },
  { secret: "CLOUDFLARE_TOKEN_CACHE",         zone: ["Cache Purge"] },
  { secret: "CLOUDFLARE_TOKEN_AI",            acct: ["Workers AI Write","AI Gateway Write","Vectorize Write"] },
  { secret: "CLOUDFLARE_TOKEN_EDGE_SECURITY", acct: ["Turnstile Sites Write","Access: Apps and Policies Write","Account WAF Write"], zone: ["Firewall Services Write","Zone WAF Write","Zone Settings Write"] },
  { secret: "CLOUDFLARE_TOKEN_BROWSER",       acct: ["Browser Rendering Write"] },
  { secret: "CLOUDFLARE_TOKEN_SECRETS_STORE", acct: ["Secrets Store Write"] },
];

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || getSecret("CLOUDFLARE_ACCOUNT_ID");
const groups = await cf("/user/tokens/permission_groups");
const byName = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
const resolve = (names) => (names || []).map((n) => {
  const id = byName.get(n.toLowerCase());
  if (!id) throw new Error(`Unknown CF permission group: "${n}" (catalog has ${groups.length})`);
  return { id, name: n };
});
const existing = DRY ? new Set() : new Set((await cf("/user/tokens")).map((t) => t.name));

let minted = 0, skipped = 0;
for (const t of TOKENS) {
  if (existing.has(t.secret)) { console.log(`• ${t.secret} — exists at CF, skip`); skipped++; continue; }
  const policies = [];
  if (t.acct) policies.push({ effect: "allow", resources: { [`com.cloudflare.api.account.${accountId}`]: "*" }, permission_groups: resolve(t.acct) });
  if (t.zone) policies.push({ effect: "allow", resources: { "com.cloudflare.api.account.zone.*": "*" }, permission_groups: resolve(t.zone) });
  if (t.user) policies.push({ effect: "allow", resources: { "com.cloudflare.api.user.*": "*" }, permission_groups: resolve(t.user) });
  const scope = [...(t.acct || []), ...(t.zone || []), ...(t.user || [])].join(", ");
  if (DRY) { console.log(`• ${t.secret} — WOULD mint [${scope}]`); continue; }
  const created = await cf("/user/tokens", { method: "POST", body: JSON.stringify({ name: t.secret, policies }) });
  storeInfisical(t.secret, created.value);
  console.log(`✓ ${t.secret} — minted + stored [${scope}]`);
  minted++;
}
console.log(`\n${DRY ? "DRY-RUN" : `minted ${minted}, skipped ${skipped}`}. Stored in Infisical workspace ${WORKSPACE} (env prod).`);
