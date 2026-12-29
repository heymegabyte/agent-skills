import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { checkContract, validateMap } from "../bin/check-theme-tools-skill-integration.mjs";
import { discoverSkills } from "../bin/lib/skill-catalog.mjs";

const raw = readFileSync(new URL("../config/theme-tools-skill-map.json", import.meta.url), "utf8");
const canonical = discoverSkills(resolve(import.meta.dirname, "..")).filter(({ dir }) => !dir.startsWith("skills/")).map(({ dir }) => dir);
const validate = (source) => validateMap(source, canonical);

test("real map covers the catalog and uses the testing package manifest name", () => {
  assert.deepEqual(validate(raw), []);
  for (const id of ["06-build-and-slice-loop", "07-quality-and-verification", "25-quality-performance", "tdd-and-verification"]) {
    assert.ok(JSON.parse(raw).skills[id].packages.includes("@theme-tools/testing"), id);
  }
});

for (const [name, change, expected] of [
  ["unknown property", (map) => map.extra = true, /extra: additional property/],
  ["wrong contract", (map) => map.defaultContract = "other.md", /defaultContract: const/],
  ["wrong shape", (map) => map.skills = 42, /skills: type object/],
  ["missing supplemental", (map) => delete map.skills.paperclip, /paperclip: missing/],
  ["missing canonical", (map) => delete map.skills[canonical[0]], /missing .*entry/],
  ["unknown alias", (map) => map.skills.typo = map.skills.paperclip, /typo: unknown/],
  ["empty provider", (map) => map.skills["provider-api-skill"].packages = [], /provider-api-skill.packages: minItems/],
  ["bad member", (map) => map.skills.paperclip.packages.push(null), /paperclip.packages\[3\]: type/],
  ["blank owner", (map) => map.skills.paperclip.consumerOwns.push(" "), /paperclip.consumerOwns/],
  ["duplicate trigger", (map) => map.skills.paperclip.contributeWhen = ["same", "same"], /paperclip.contributeWhen/],
]) {
  test(name, () => {
    const map = JSON.parse(raw);
    change(map);
    assert.match(validate(JSON.stringify(map)).join("\n"), expected);
  });
}

for (const value of ["@other/ui", "@theme.tools/", "@theme.tools/sdk/private", "@theme.tools/testing", "@theme-tools/*", "@theme-tools/telemetry"]) {
  test(`reject mixed package list containing ${value}`, () => {
    const map = JSON.parse(raw);
    map.skills["blog-publishing"].packages.push(value);
    assert.match(validate(JSON.stringify(map)).join("\n"), /blog-publishing.packages\[3\]/);
  });
}

test("reject malformed JSON and duplicate decoded keys within one object", () => {
  assert.match(validate("{").join("\n"), /invalid JSON/);
  assert.match(validate(raw.replace('"packages":', '"packag\\u0065s": [], "packages":')).join("\n"), /duplicate.*packages/);
  assert.match(validate(raw.replace('"skills":', '"skills": {}, "skills":')).join("\n"), /duplicate.*skills/);
});

test("references in unrelated sections cannot satisfy the contract", () => {
  const heading = "## Theme.tools ecosystem contract (required)\n";
  const links = "rules/theme-tools-skill-integration.md config/theme-tools-skill-map.json";
  assert.deepEqual(checkContract("skill", heading + links), []);
  assert.match(checkContract("skill", heading + "## Other\n" + links).join("\n"), /skill: missing/);
});
