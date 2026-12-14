#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { isDeepStrictEqual, parseArgs } from "node:util";

const changes = [];
const skipped = [];
const unchanged = [];
const plan = [];
let stage = "configuration";
let cfg, apiBase, headers;
const text = value => typeof value === "string" && value.trim().length > 0;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
function requireValid(value) {
  if (!value) throw new Error("Invalid fabric evidence");
}
function names(values) {
  requireValid(Array.isArray(values) && values.every(text) && new Set(values).size === values.length);
  return values;
}

async function cf(path, payload) {
  const res = await fetch(apiBase + path, {
    method: payload ? "POST" : "GET", headers, signal: AbortSignal.timeout(15000),
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const body = await res.json();
  requireValid(res.ok && body?.success === true &&
    (body.errors === undefined || (Array.isArray(body.errors) && !body.errors.length)));
  return body;
}

async function list(path) {
  const rows = [];
  const seen = new Set();
  let total, pages;
  for (let page = 1; ; page++) {
    const body = await cf(path + "?page=" + page + "&per_page=20");
    const data = body.data ?? body.result;
    const batch = Array.isArray(data) ? data : data?.routes ?? data?.data;
    const info = body.result_info ?? (object(data) ? data : {});
    requireValid(Array.isArray(batch) && (info.page === undefined || info.page === page));
    const size = info.per_page ?? 20;
    requireValid(Number.isSafeInteger(size) && size > 0 && batch.length <= size);
    if (info.total_count !== undefined) {
      requireValid(Number.isSafeInteger(info.total_count) && info.total_count >= 0 &&
        (total === undefined || total === info.total_count));
      total = info.total_count;
    }
    if (info.total_pages !== undefined) {
      requireValid(Number.isSafeInteger(info.total_pages) && info.total_pages >= 0 &&
        (pages === undefined || pages === info.total_pages));
      pages = info.total_pages;
    }
    if (info.count !== undefined) requireValid(info.count === batch.length);
    for (const row of batch) {
      requireValid(text(row?.id) && !seen.has(row.id));
      seen.add(row.id);
      rows.push(row);
    }
    if (pages !== undefined && page >= pages) {
      requireValid((page === pages || (pages === 0 && !rows.length)) && (total === undefined || total === rows.length));
      return rows;
    }
    if (total !== undefined) {
      requireValid(rows.length <= total);
      if (rows.length === total && pages === undefined) return rows;
    } else if (pages === undefined && batch.length < size) return rows;
    requireValid(batch.length > 0);
  }
}

function modelRef(spec, label) {
  const provider = process.env[spec.providerEnv];
  const model = process.env[spec.modelEnv];
  if (!text(provider) || !text(model)) {
    skipped.push(`${label}: missing ${spec.providerEnv}/${spec.modelEnv}`);
    return null;
  }
  return { provider, model };
}

function routeElements(intent, routeCfg) {
  const primary = modelRef(routeCfg.primary, `${intent}.primary`);
  if (!primary) return null;
  const fallback = routeCfg.fallback && modelRef(routeCfg.fallback, intent + ".fallback");
  if (routeCfg.fallback && !fallback) return null;
  const endId = `${intent}-end`;
  const primaryId = `${intent}-primary`;
  const fallbackId = `${intent}-fallback`;

  const elements = [
    { id: `${intent}-start`, type: "start", outputs: { next: { elementId: primaryId } } },
    {
      id: primaryId,
      type: "model",
      properties: {
        provider: primary.provider,
        model: primary.model,
        timeout: routeCfg.timeoutMs ?? 60000,
        retries: routeCfg.retries ?? 1
      },
      outputs: {
        success: { elementId: endId },
        ...(fallback ? { fallback: { elementId: fallbackId } } : {})
      }
    }
  ];
  if (fallback) {
    elements.push({
      id: fallbackId,
      type: "model",
      properties: {
        provider: fallback.provider,
        model: fallback.model,
        timeout: routeCfg.timeoutMs ?? 60000,
        retries: 0
      },
      outputs: { success: { elementId: endId } }
    });
  }
  elements.push({ id: endId, type: "end", outputs: {} });
  return elements;
}

async function activeGraph(path, route, expectedVersion) {
  const current = (await cf(path)).result;
  requireValid(current?.id === route.id && current.name === route.name);
  const version = current.deployment?.version_id;
  requireValid(text(version) && (!expectedVersion || expectedVersion === version));
  const detail = (await cf(path + "/versions/" + encodeURIComponent(version))).result;
  requireValid(detail?.version_id === version && Array.isArray(detail.elements));
  return detail.elements;
}

async function reconcileRoutes() {
  names((cfg.gateways ?? []).map(gateway => gateway.id));
  for (const gateway of cfg.gateways ?? []) {
    const path = "/ai-gateway/gateways/" + encodeURIComponent(gateway.id) + "/routes";
    const routes = await list(path);
    names(routes.map(route => route.name));
    requireValid(gateway.routes?.length);
    for (const name of names(gateway.routes)) {
      const label = "dynamic/" + name + " on " + gateway.id;
      const spec = cfg.routeModels?.[name];
      if (!spec) { skipped.push(label + " missing configuration"); continue; }
      requireValid(Number.isSafeInteger(spec.timeoutMs ?? 60000) && (spec.timeoutMs ?? 60000) > 0 &&
        Number.isSafeInteger(spec.retries ?? 1) && (spec.retries ?? 1) >= 0);
      const elements = routeElements(name, spec);
      if (!elements) continue;
      const route = routes.find(row => row.name === name);
      if (!route) {
        plan.push({ label, action: "create", apply: async () => {
          const created = (await cf(path, { name, elements })).result;
          requireValid(text(created?.id) && created.name === name);
          requireValid(isDeepStrictEqual(await activeGraph(path + "/" + encodeURIComponent(created.id), created), elements));
        } });
        continue;
      }
      const url = path + "/" + encodeURIComponent(route.id);
      if (isDeepStrictEqual(await activeGraph(url, route), elements)) {
        unchanged.push(label);
        continue;
      }
      plan.push({ label, action: "deploy", apply: async () => {
        const version = (await cf(url + "/versions", { elements })).result;
        let versionId = version?.version_id ?? version?.id;
        if (versionId === route.id) {
          const latest = (await cf(url)).result;
          requireValid(latest?.id === route.id && latest.name === name);
          versionId = latest.version?.version_id;
        }
        requireValid(text(versionId) && versionId !== route.id);
        const candidate = (await cf(url + "/versions/" + encodeURIComponent(versionId))).result;
        requireValid(candidate?.version_id === versionId && isDeepStrictEqual(candidate.elements, elements));
        await cf(url + "/deployments", { version_id: versionId });
        requireValid(isDeepStrictEqual(await activeGraph(url, route, versionId), elements));
      } });
    }
  }
}

async function reconcileAiSearch() {
  const search = cfg.aiSearch;
  if (!search) return;
  const ns = search.namespace ?? "default";
  requireValid(text(ns));
  const path = "/ai-search/namespaces/" + encodeURIComponent(ns) + "/instances";
  const instances = await list(path);
  for (const id of names(search.instances)) {
    const label = "AI Search " + ns + "/" + id;
    if (instances.some(row => row.id === id)) {
      unchanged.push(label);
      continue;
    }
    plan.push({ label, action: "create", apply: async () => {
      const response = await cf(path, { id, custom_metadata: search.customMetadata ?? [] });
      requireValid(response.result?.id === id);
    } });
  }
}

async function reconcilePortal() {
  const portal = cfg.mcpPortal;
  if (!portal) return;
  const hostname = process.env[portal.hostnameEnv]?.trim().toLowerCase();
  if (!hostname) { skipped.push("MCP Portal hostname unavailable"); return; }
  const id = process.env[portal.idEnv] || hostname.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = "/access/ai-controls/mcp/portals";
  const portals = await list(path);
  requireValid(text(id) && portals.every(row => text(row.hostname)));
  const matches = row => row?.id === id && row.hostname?.toLowerCase() === hostname;
  const existing = portals.filter(row => row.id === id || row.hostname.toLowerCase() === hostname);
  const label = "MCP Portal " + id + " at " + hostname;
  if (existing.length) {
    requireValid(existing.length === 1 && matches(existing[0]));
    unchanged.push(label);
    return;
  }
  plan.push({ label, action: "create", apply: async () => {
    const response = await cf(path, {
      id, name: portal.name || id, hostname, allow_code_mode: true,
      code_mode: portal.codeMode || "default_on", secure_web_gateway: portal.secureWebGateway !== false,
    });
    requireValid(matches(response.result));
  } });
}

let mode = "dry-run";
try {
  const { values } = parseArgs({ options: { apply: { type: "boolean" }, config: { type: "string" } } });
  if (values.apply) mode = "apply";
  cfg = JSON.parse(readFileSync(resolve(values.config ?? "config/cloudflare-agent-fabric.json"), "utf8"));
  requireValid(cfg?.$schemaVersion === 1 && (cfg.gateways?.length || cfg.aiSearch?.instances?.length || cfg.mcpPortal));
  const account = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN;
  requireValid(text(account) && text(token));
  apiBase = "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(account);
  headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  stage = "discovery";
  await reconcileRoutes();
  await reconcileAiSearch();
  await reconcilePortal();
  requireValid(!skipped.length);
  for (const operation of plan) {
    if (!values.apply) changes.push("would " + operation.action + " " + operation.label);
    else {
      stage = operation.action + " " + operation.label;
      await operation.apply();
      changes.push((operation.action === "deploy" ? "deployed " : "created ") + operation.label);
    }
  }
  stage = null;
} catch {
  process.exitCode = 1;
}
console.log(JSON.stringify({
  ok: stage === null, mode, changes, unchanged, skipped, unconfirmed: stage,
  notes: [
    "Route comparisons use the active version. Search and portal checks cover identity only.",
    "Verify portal DNS separately. Upstream server registration and secret distribution are separate operations.",
  ],
}, null, 2));
