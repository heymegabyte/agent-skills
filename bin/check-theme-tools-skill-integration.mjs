#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { visit } from "jsonc-parser";
import { discoverSkills } from "./lib/skill-catalog.mjs";
import { validateSchemaInstance } from "./lib/schema-instance.mjs";

const root = resolve(import.meta.dirname, "..");
const mapPath = "config/theme-tools-skill-map.json";
const schema = JSON.parse(readFileSync(join(root, "schemas/theme-tools-skill-map.schema.json"), "utf8"));
const contractPath = schema.properties.defaultContract.const;
const supplemental = [
  "provider-api-skill", "blog-publishing", "paperclip", "tdd-and-verification",
  "tri-harness-deepseek-ollama-routing",
];

// These packages use the hyphenated scope in upstream manifests.
const hyphenated = new Set(["ui", "themes", "testing", "shared-utils"]);

function isPackageId(value) {
  const match = /^(@theme[-.]tools)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(value);
  return match && match[1] === (hyphenated.has(match[2]) ? "@theme-tools" : "@theme.tools");
}

export function validateMap(source, canonical) {
  let mapping;
  try {
    mapping = JSON.parse(source);
  } catch (error) {
    return [`${mapPath}: invalid JSON (${error.message})`];
  }

  // JSON.parse keeps only the last value. Check decoded keys in their original objects.
  const failures = [];
  const scopes = [];
  visit(source, {
    onObjectBegin() { scopes.push(new Set()); },
    onObjectEnd() { scopes.pop(); },
    onObjectProperty(key, _offset, _length, line) {
      const keys = scopes.at(-1);
      if (keys.has(key)) failures.push(`${mapPath}:${line + 1}: duplicate key ${JSON.stringify(key)}`);
      keys.add(key);
    },
  });
  failures.push(...validateSchemaInstance(schema, mapping).map((issue) => `${mapPath} ${issue}`));
  if (failures.length) return failures;

  const expected = new Set([...canonical, ...supplemental]);
  for (const id of expected) {
    if (!Object.hasOwn(mapping.skills, id)) failures.push(`${id}: missing ${mapPath} entry`);
  }
  for (const [id, route] of Object.entries(mapping.skills)) {
    if (!expected.has(id)) failures.push(`${id}: unknown skill route`);
    for (const [field, values] of Object.entries(route)) {
      if (new Set(values).size !== values.length) failures.push(`${id}.${field}: duplicate item`);
      values.forEach((value, i) => {
        const path = `${id}.${field}[${i}]`;
        if (!value || value.trim() !== value) failures.push(`${path}: expected trimmed non-empty text`);
        if (field === "packages" && !isPackageId(value)) {
          failures.push(`${path}: invalid package ID ${JSON.stringify(value)}`);
        }
      });
    }
  }
  return failures;
}

export function checkContract(id, body) {
  const section = body.split(/^## Theme\.tools ecosystem contract \(required\)[ \t]*\r?$/m)[1]?.split(/^#{1,2} /m)[0];
  return [contractPath, mapPath].filter((path) => !section?.includes(path)).map((path) => `${id}: missing contract reference to ${path}`);
}

function main() {
  // Theme integration applies to root category contracts plus the explicit supplemental map.
  const canonical = discoverSkills(root).filter(({ dir }) => !dir.startsWith("skills/"));
  const failures = validateMap(readFileSync(join(root, mapPath), "utf8"), canonical.map(({ dir }) => dir));
  for (const { dir, body } of canonical) {
    failures.push(...checkContract(dir, body));
    if (body.includes("`.tools/telemetry`")) failures.push(`${dir}: invalid telemetry package name`);
  }
  const template = "forge-templates/SKILL.md.tpl";
  failures.push(...checkContract(template, readFileSync(join(root, template), "utf8")));

  const stalePolicyFiles = [
    "13-observability-and-growth/SKILL.md",
    "_kernel/standards.md",
    "rules/observability-ops-supervisor.md",
    "rules/website-build-manifest.md",
    "13-observability-and-growth/workers-tracing-otlp.md",
  ];
  const stalePatterns = [
    /solo(?: tier|\)|:)?.{0,35}PostHog \+ Workers Tracing(?!.*Sentry)/i,
    /Sentry \(Tier 2\)/i,
    /New projects can go PostHog-only/i,
  ];
  for (const relative of stalePolicyFiles) {
    const body = readFileSync(join(root, relative), "utf8");
    for (const pattern of stalePatterns) if (pattern.test(body)) failures.push(`${relative}: stale observability policy matches ${pattern}`);
  }

  for (const { dir, body } of discoverSkills(root)) {
    for (const term of [contractPath, "src/site.json", "json-render.dev", "install.doctor"]) {
      if (!body.includes(term)) failures.push(dir + ": missing product and host guidance " + term);
    }
  }
  const contract = readFileSync(join(root, contractPath), "utf8");
  for (const term of ["@theme.tools/telemetry", "Sentry", "PostHog", "GA4", "GTM", "Langfuse", "ui.theme.tools", "thin configuration", "browser at representative desktop and mobile widths", "Fix observed issues and recheck before release"]) {
    if (!contract.includes(term)) failures.push(`shared contract: missing ${term}`);
  }

  for (const term of [
    "implement and test the change in `heymegabyte/theme.tools` first",
    "public package exports",
    "Do not copy source files, assemble a private subset",
    "clean frozen install without a sibling checkout",
  ]) {
    if (!contract.includes(term)) failures.push(`shared library workflow: missing ${term}`);
  }

  if (failures.length) {
    console.error(failures.map((failure) => `FAIL ${failure}`).join("\n"));
    process.exitCode = 1;
    return;
  }
  console.log(`PASS theme.tools skill integration: ${canonical.length} canonical skills + provider template + ${supplemental.length - 1} supplemental routes`);
}

if (import.meta.main) main();
