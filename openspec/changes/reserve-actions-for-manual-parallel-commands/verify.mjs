import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../../../" + path, import.meta.url), "utf8");
const rule = "github-actions-manual-only";
assert.equal(read("_packs/core.yml").split("\n").filter(line => line.trim() === "- rules/" + rule).length, 1);
assert.ok(read("rules/main-only-branch.md").includes("(" + rule + ".md)"));
const policy = read("rules/" + rule + ".md");
for (const text of ["workflow_dispatch", "AI agent", "parallel commands", "approved runner", "block release"]) {
  assert.ok(policy.includes(text), text);
}

const pilot = read("skills/tdd-and-verification/references/f12-deployment-platform-packaging-and-infrastructure.md");
assert.ok(pilot.includes("Historical pilot evidence") && pilot.includes("approved independent runner"));
assert.equal(pilot.match(/^\| `F12\.\d{2}`/gm)?.length, 30);

const examples = {
  "08-deploy-and-runtime-verification/ci-cd-pipeline.md": ["vitest run --coverage", "playwright test", "Lighthouse", "purge", "health", "rollback"],
  "07-quality-and-verification/visual-regression.md": ["approved independent runner", "playwright test --config playwright.visual.config.mjs --update-snapshots=none", "expected, actual and diff images"],
  "07-quality-and-verification/llm-evals.md": [
    "python3 bin/eval-skill-router.py", "score drop greater than 0.5",
    "score.parse(current) < score.parse(baseline) - 0.5;",
  ],
  "reference/supply-chain-integrity.md": ["git verify-commit", "npm audit --audit-level=moderate", "sbom.json", "Socket"],
  "reference/conditional-ci-gates.md": ["validate-manifests", "validate-email-auth", "0.85", "Playwright"],
  "rules/conditional-ci-gates.md": ["BLOCKED", "SKIP"],
  "rules/principle-stability-monitoring.md": ["--gate", "LOST", "Save stdout with the source revision", "preserve the process status"],
  "rules/eval-mock-mode-discipline.md": ["A missing fixture fails the test", "no live fallback", "Verify live provider behavior separately"],
  "rules/uptimeflare-per-domain-monitoring.md": ["Terraform", "wrangler pages deploy", "1-min cron"],
  "rules/drift-detection.md": ["validate-feature-drift", "predeploy"],
  "rules/feature-module-architecture.md": ["npm run validate:features"],
  "rules/fetch-defaults.md": ["09:17 UTC", "≥5"],
  "skills/tdd-and-verification/SKILL.md": ["300-second", "reconcileDeploymentGate"],
  "rules/workstation-shared-provisioning-policy.md": ["approved runner"],
  "08-deploy-and-runtime-verification/gh-fix-ci.md": ["diagnose existing runs", "independent runner"],
  "rules/auto-integrate-recs.md": ["local or approved independent runners"],
  "rules/file-target-disambiguation.md": ["manual-only policy"],
  "rules/frontend-stack.md": ["approved independent runner with Chromium"],
  "rules/secret-auto-provisioning.md": ["Keep GitHub Actions disabled by default", "Avoid shared shell initialization"],
};
for (const [path, required] of Object.entries(examples)) {
  const body = read(path);
  for (const term of required) assert.ok(body.includes(term), path + " missing " + term);
  assert.doesNotMatch(body, /actions\/checkout@|runs-on:|\$GITHUB_OUTPUT|hashFiles\(|\.github\/workflows\/[\w.-]+\.ya?ml|github\.event_name|^\s*on:\s*\[|GitHub Actions.{0,24}canonical CI runtime/im, path);
}
console.log("Verified core routing and " + Object.keys(examples).length + " portable guidance files.");
