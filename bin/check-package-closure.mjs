#!/usr/bin/env node
/** Verify that canonical skills and pack members are both present and publishable. */
import { requiredReferences } from './check-reference-pointers.mjs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkInstalledHydration } from './lib/check-installed-hydration.mjs';
import { hydrationModules } from './lib/hydration-modules.mjs';
import { discoverSkills } from './lib/skill-catalog.mjs';
import { harnessMembers, platformMembers, releaseSources, verifyArchive, verifyBundleLock, verifyJsrCatalog } from './lib/package-inventory.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = new Set(['reference/e2e-visual-inspection.md', '15-site-generation/_visual-evidence.mjs', '15-site-generation/_offline-document.mjs', '15-site-generation/validate-brand-colors.mjs', '15-site-generation/validate-source-fidelity.mjs', 'CHANGELOG.md', 'bin/session-recap.sh', 'bin/lib/session_recap.py', 'bin/lib/emit-json.sh', 'scripts/visual-review.py', 'scripts/visual-tdd-loop.sh', 'scripts/gpt4o-vision-analyze.sh', 'bin/with-subscription-cli.sh', 'bin/lib/skill_metadata.py', 'bin/lib/skill_audit.py', 'scripts/validate-skills.sh', 'package.json', 'README.md', 'LICENSE', 'CLAUDE.md', 'platforms.json', 'control-plane/FLEET.md', 'control-plane/INSTRUCTION-POLICY.md']);
for (const file of ['control-plane/rtk-telemetry-journal.mjs', 'schemas/hydrated-prompt.schema.json', 'reference/hydration-evidence.md', 'reference/fleet-sync.md', 'bin/lib/fleet_profiles.py', 'bin/sync-paperclip-fleet.mjs', 'reference/multi-harness-portability.md', 'config/theme-tools-skill-map.json', 'forge-templates/SKILL.md.tpl', 'forge-templates/command.md.tpl', 'forge-templates/types.ts.tpl', 'forge-templates/client.ts.tpl', 'forge-templates/mcp-fields.ts.tpl', 'forge-templates/mcp-multipart.ts.tpl', 'template/utils/mcp-error-response.ts', 'fixtures/forge-client-inventory.json', 'bin/forge-skill-from-openapi.mjs', 'bin/forge-skill-from-openapi.test.mjs', 'bin/verify-square-snapshot.mjs', 'bin/lib/forge-model-docs.mjs']) required.add(file);
required.add('template/utils/auth0-domain.ts');
required.add('template/utils/auth0-token-cache.ts');
required.add('template/utils/oauth2-client-credentials-cache.ts');
required.add('template/utils/oauth2-pkce-cache.ts');
const probe = 'fixtures/theme-tools-release/controlled-registry/';
for (const path of ['scenario.json', 'registry-metadata.json', 'probe/package.json', 'probe/index.mjs',
  'consumer/package.json', 'consumer/package-lock.json', 'consumer/verify.mjs', 'theme.tools-prompt-hydration-probe-1.0.1.tgz']) required.add(probe + path);
const npm = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
for (const source of releaseSources(ROOT, npm.files)) required.add(source);
// Hidden plugin config and nested READMEs are not selected by the positive globs.
for (const file of ['.claude-plugin/.lsp.json', 'control-plane/README.md', 'reference/README.md']) required.add(file);
const manifestBins = npm.bin;
const platforms = JSON.parse(readFileSync(join(ROOT, 'platforms.json'), 'utf8'));
for (const member of platformMembers(ROOT, platforms.variants)) required.add(member);
for (const target of Object.values(npm.exports)) required.add(posix.normalize(target));
required.add('bin/lib/package-inventory.mjs');
for (const file of Object.values(manifestBins)) required.add(file);
for (const path of [...hydrationModules, 'lib/hydration-modules.mjs', 'lib/check-installed-hydration.mjs', 'prompt-hydration-entry.mjs', 'maintenance-recursion.mjs']) {
  required.add('bin/' + path);
}
for (const file of ['schemas/orchestration-run.schema.json', 'bin/orchestration-run-state.ts', 'bin/validate-schema-instance.ts']) required.add(file);
required.add('fixtures/prompt-hydration/notion-primary-evidence.json');
for (const file of ['bin/lib/plugin-typescript.mjs', 'bin/change-ownership.ts', 'bin/change-ownership.mjs',
  'bin/doctor.mjs', 'bin/audit-crosslinks.mjs', 'hooks/hooks.json', 'hooks/openspec-ownership-session-start.sh',
  'hooks/openspec-ownership-precompact.sh']) required.add(file);
const loopManifest = 'run-the-loop/manifest.json';
const loop = JSON.parse(readFileSync(join(ROOT, loopManifest), 'utf8'));
required.add(loopManifest);
required.add('bin/sync-run-the-loop.mjs');
required.add('bin/audit-doctrine.py');
for (const kind of ['shared', 'templates']) {
  for (const name of loop[kind]) required.add(posix.join('run-the-loop', loop[kind + 'Dir'], name));
}
const routeHealth = 'bin/check-route-health.mjs';
for (const file of [routeHealth, 'bin/skill-router.py', 'bin/prompt-hydration-hook.mjs']) required.add(file);
const codexManifestPath = '.codex-plugin/plugin.json';
const codexFiles = new Set();

for (const path of [codexManifestPath, '.opencode/config.json', '.kimi-plugin/plugin.json']) {
  required.add(path);
  const location = join(ROOT, path);
  if (!existsSync(location)) continue;
  const manifest = JSON.parse(readFileSync(location, 'utf8'));
  required.add(manifest.policy.source);
  for (const file of harnessMembers(path, manifest)) {
    required.add(file);
    if (path === codexManifestPath) codexFiles.add(file);
  }
}


const claudeManifestPath = '.claude-plugin/plugin.json';
required.add(claudeManifestPath);
required.add('.claude-plugin/marketplace.json');
const claudeManifest = JSON.parse(readFileSync(join(ROOT, claudeManifestPath), 'utf8'));
for (const file of claudeManifest.outputStyles) {
  required.add(posix.normalize(file));
}
// Claude discovers agents in its default directory. npm excludes symlink aliases.
for (const entry of readdirSync(join(ROOT, 'agents'), { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.md')) required.add(`agents/${entry.name}`);
}
const claudeSkillDirectories = new Set(claudeManifest.skills.map((directory) => posix.normalize(directory)));

if (claudeSkillDirectories.size !== claudeManifest.skills.length) throw new Error('Duplicate Claude skills');
const skills = discoverSkills(ROOT);
for (const {dir, name, flatFile, path, referencePaths, assetPaths} of skills) {
  if (!claudeSkillDirectories.delete(dir)) throw new Error('Missing Claude skill entry for ' + path);
  required.add(`.agents/skills/${flatFile}`);
  required.add(`.agents/skills/${name}/SKILL.md`);
  required.add(`.claude/skills/${name}/SKILL.md`);
  for (const reference of [path, ...referencePaths, ...assetPaths]) {
    required.add(reference);
    if (!codexFiles.has(reference)) throw new Error('Missing Codex asset ' + reference);
  }
}
if (claudeSkillDirectories.size) {
  throw new Error(`Unknown Claude skill directories: ${[...claudeSkillDirectories].join(", ")}`);
}
// The discovery index must also work in the extracted package.
for (const [, target] of readFileSync(join(ROOT, 'llms.txt'), 'utf8').matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)) {
  if (!target.startsWith('https://')) required.add(target);
}
const validationFiles = [
  'rules/google-maps-panels.md',
  'rules/neon-database-conservation.md',
  'rules/oauth-client-provisioning.md',
  'rules/suno-song-generation.md',
  'mcp-estate-control-plane/SKILL.md',
  'openclaw-integration/SKILL.md',
  'paperclip-operations/SKILL.md',
  'paperclip-stage-verdict/SKILL.md',
  'rules/context-hydration.md',
  'rules/evidence-gated-autonomous-orchestration.md',
  'rules/greenfield-saas-prompt-hydration.md',
  'rules/openspec-operating-contract.md',
  'rules/theme-tools-skill-integration.md',
  'rules/docker-slim-all-containers.md',
  'rules/repo-folder-hygiene.md',
  'rules/workstation-shared-provisioning-policy.md',
  'rules/github-actions-manual-only.md',
  'control-plane/CONFERENCE-REVIEW.md',
  'control-plane/DELIVERY-TRACE.md',
  'evals/router-routing-cases.json',
  'rules/internal-skill-discovery.md',
  'rules/eval-mock-mode-discipline.md',
  'bin/eval-skill-router.py',
  'bin/__tests__/skill_router_test.py',
  '07-quality-and-verification/llm-evals.md',
  'rules/evals.md',
  'commands/run-evals.md',
  'template/evals/golden-test.json',
  'bin/check-compression-regression.mjs',
  'bin/skill-health-report.mjs',
  'bin/audit-skill-authoring.mjs',
  'bin/validate-fail-mode.mjs',
  '06-build-and-slice-loop/keyboard-shortcuts-and-command-palette.md',
  '06-build-and-slice-loop/easter-eggs.md',
  '06-build-and-slice-loop/contact-forms-and-endpoints.md',
  '06-build-and-slice-loop/microcopy-library.md',
  '06-build-and-slice-loop/data-tables.md',
  '06-build-and-slice-loop/pwa-kit.md',
  '08-deploy-and-runtime-verification/service-worker.md',
  '06-build-and-slice-loop/web-manifest-system.md',
  '06-build-and-slice-loop/custom-error-pages.md',
  '06-build-and-slice-loop/notification-center.md',
  '15-site-generation/validate-pwa-kit.mjs',
  '15-site-generation/_pwa-resources.mjs',
  '15-site-generation/validate-favicon-set.mjs',
  '08-deploy-and-runtime-verification/backup-and-disaster-recovery.md',
  '08-deploy-and-runtime-verification/r2-lifecycle.md',
  '08-deploy-and-runtime-verification/changelog-and-releases.md',
  '08-deploy-and-runtime-verification/ci-cd-pipeline.md',
  '08-deploy-and-runtime-verification/gh-fix-ci.md',
  '06-build-and-slice-loop/file-uploads-and-storage.md',
  '07-quality-and-verification/ui-completeness-sweep.md',
  '07-quality-and-verification/e2e-accumulation.md',
  '07-quality-and-verification/chrome-and-browser-workflows.md',
  '07-quality-and-verification/performance-optimization.md',
  '08-deploy-and-runtime-verification/font-subsetting.md',
  '07-quality-and-verification/visual-regression.md',
  '08-deploy-and-runtime-verification/pipeline-health-check.md',
  '07-quality-and-verification/evidence-collection.md',
  '07-quality-and-verification/testing-matrices.md',
  '08-deploy-and-runtime-verification/launch-day-sequence.md',
  '08-deploy-and-runtime-verification/uptime-and-health.md',
  '13-observability-and-growth/sentry-alert-rules.md',
  'templates/launch-checklist.md',
  '06-build-and-slice-loop/empty-states-and-loading.md',
  '06-build-and-slice-loop/internationalization.md',
  '06-build-and-slice-loop/onboarding-and-first-run.md',
  '06-build-and-slice-loop/site-search.md',
  '13-observability-and-growth/user-feedback-collection.md',
  '05-architecture-and-stack/cf-browser-rendering.md', '05-architecture-and-stack/cf-rag-vectorize-pattern.md',
  '12-media-orchestration/technical-diagramming.md', '15-site-generation/non-technical-owner-onboarding.md',
  '05-architecture-and-stack/heartbeat-polling.md', '05-architecture-and-stack/cf-websocket-do-pattern.md',
  '15-site-generation/_sitemap.mjs', '05-architecture-and-stack/dynamic-sitemap-from-d1.md', '15-site-generation/pseo-templates.md',
  '15-site-generation/validate-html-entities.mjs', '15-site-generation/build-image-redirects.mjs',
  '15-site-generation/validate-slice-log.mjs', '15-site-generation/validate-typography.mjs',
  'reference/feature-flags.md', 'rules/feature-flags.md',
  '15-site-generation/_public-pages.mjs', '15-site-generation/check-routes.sh', '15-site-generation/scan-assets.mjs',
  '15-site-generation/validate-page-count.mjs', '15-site-generation/validate-page-set-completeness.mjs',
  '15-site-generation/_citation-document.mjs', '15-site-generation/validate-citations.mjs', '15-site-generation/validate-banned-slop.mjs',
  'bin/sync-llms.mjs', 'llms.txt', 'llms-full.txt', 'CONVENTIONS.md',
  'bin/audit-crosslinks.mjs', 'bin/audit-crosslink-graph.mjs', 'bin/lib/crosslinks.mjs',
  'bin/audit-rule-metadata.mjs', 'bin/audit-trigger-collisions.mjs', 'bin/audit-skill-discoverability.mjs',
  'bin/lib/audit-catalog.mjs', 'bin/skill-router.py', 'bin/provider-capability.sh',
  'bin/lib/provider-capability.mjs', 'bin/with-subscription-cli.sh', 'rules/agent-provider-policy.md',
  'schemas/harness-capability-matrix.schema.json', 'bin/hook-health.mjs', 'template/utils/date.ts',
  'template/utils/deprecation-headers.ts', 'template/utils/slug.ts',
  'bin/effort-escalator.py',
  'bin/lib/agent_metadata.py', 'bin/lib/skill_metadata.py', 'bin/deepseek-routing.sh', 'bin/check-agent-fallback.sh',
  'rules/model-routing.md', 'rules/website-build-doctrine.md', 'rules/vendored-skill-compression.md',
  'bin/check-global-homes-policy.mjs', 'bin/manage-policy-blocks.ts', 'bin/cli-entrypoint.ts',
  'bin/validate-schema-instance.ts', 'config/instruction-targets.json', 'schemas/instruction-targets.schema.json',
  'policies/operational-prompt-hydration.md', 'AGENTS.md', 'CLAUDE.md', 'CODEX.md', 'GEMINI.md',
  'bin/gen-harness-manifests.mjs', 'bin/audit-instruction-files.mjs', 'template/utils/fetch-with-retry.ts',
  'rules/secret-provisioning.md', 'rules/secret-auto-provisioning.md',
  'commands/install-lint-stack.md', 'commands/improve-lint.md', 'templates/lint-stack/README.md',
  'bin/install-lint-stack.sh', 'bin/lib/install-lint-stack.mjs',
  ...['lefthook.yml', 'scripts/log-check.sh', 'scripts/gitmoji-enforce.sh', 'commitlint.config.cjs',
    'dev-dependencies.json', '.czrc', '.editorconfig', '.gitmessage', '.prettierrc.cjs',
    '.stylelintrc.cjs', 'eslint.config.mjs', '.markdownlint.jsonc', '.yamllint.yml',
    '.hadolint.yaml', '.semgrep/baseline.yml', 'jscpd.json', 'release.config.cjs',
  ].map(file => 'templates/lint-stack/' + file),
  'templates/qa-report.json', 'schemas/qa-report.schema.json', 'bin/check-qa-report.mjs',
  'bin/lib/schema-instance.mjs', 'bin/check-theme-tools-skill-integration.mjs',
  'template/utils/zod-validate.ts', 'template/utils/idempotency.ts',
  'reference/template-utility-conventions.md',
  'rules/uniform-json-output.md', 'reference/uniform-json-output.md',
  'rules/data-residency-by-default.md', 'reference/data-residency-by-default.md',
  'bin/lint-all.sh', 'bin/lib/emit-json.sh', 'bin/lib/lint_report.py',
  'bin/validate-data-residency.mjs', 'bin/validate-ttfr.mjs',
];
for (const file of validationFiles) required.add(file);
const packCheck = 'scripts/validate-packs.mjs';
const platformCheck = 'scripts/check-platform-policy.py';
for (const file of [packCheck, platformCheck, 'bin/lib/pack_contract.py', '.validate-packs-ignore']) required.add(file);
const packFiles = JSON.parse(execFileSync(process.execPath, [join(ROOT, packCheck), '--files'], { encoding: 'utf8' }));
for (const file of packFiles) required.add(file);

const jsrManifest = JSON.parse(readFileSync(join(ROOT, 'jsr.json'), 'utf8'));
const localGuides = requiredReferences(ROOT);
for (const guide of localGuides) required.add(guide);
verifyJsrCatalog(jsrManifest, npm, [...codexFiles, ...localGuides]);
required.add('jsr.json');
for (const file of Object.values(jsrManifest.exports)) required.add(posix.normalize(file));

required.add('bin/serene-history.json');
required.add('bin/serene-convergence-loop.ts');
for (const file of ['bin/estate-blog-publish.ts', 'bin/estate-ceo-command-router.ts', 'skills/blog-publishing/references/publishing-operations.md', 'skills/blog-publishing/requirement-manifest.json']) required.add(file);
for (const skill of ['skills/tdd-and-verification', 'skills/blog-publishing']) {
  required.add(skill + '/SKILL.md');
  for (const entry of readdirSync(join(ROOT, skill, 'references'), { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.md')) required.add(skill + '/references/' + entry.name);
  }
}

for (const file of ['blog-import', 'enhance-blog-posts', '_blog-editor', '_blog-data', '_blog-feeds', '_blog-images', '_real-ua']) {
  required.add('15-site-generation/' + file + '.mjs');
}
const destination = mkdtempSync(join(tmpdir(), 'skill-archive-'));
try {
  const [archive] = JSON.parse(execFileSync('npm', ['pack', '--pack-destination', destination, '--ignore-scripts', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  }));
  const clients = JSON.parse(readFileSync(join(ROOT, 'fixtures/forge-client-inventory.json'), 'utf8'));
  for (const service of Object.keys(clients)) {
    for (const file of ['SKILL.md', 'client.ts', 'types.ts', 'references/operations.md']) required.add('skills/' + service + '/' + file);
  }
  const archivePath = join(destination, archive.filename);
  execFileSync('tar', ['-xzf', archivePath, '-C', destination]);
  const unpacked = join(destination, 'package');
  const packed = verifyArchive(ROOT, unpacked, required, archive.files);
  const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8'));
  const bundled = verifyBundleLock(npm, lock, unpacked, packed);
  console.log(`Verified ${bundled} bundled dependencies against package-lock.json`);
  checkInstalledHydration(destination, archivePath, packed);
  const installed = join(destination, 'npm consumer', 'node_modules', ...npm.name.split('/'));
  for (const command of ['check-mcp-builds', 'audit-mcp-fleet', 'gen-architecture-map', 'verify-provider-ownership']) {
    const output = execFileSync(process.execPath, [
      '--input-type=module', '--eval',
      "import { pathToFileURL } from 'node:url'; await import(pathToFileURL(process.argv[2]));",
      'probe', join(installed, 'bin', command + '.mjs'),
    ], { cwd: destination, timeout: 15000 });
    if (output.length) throw new Error('Unexpected output from installed import of ' + command);
  }
  execFileSync(process.execPath, [join(installed, 'bin/check-reference-pointers.mjs'), '--local-only', '--ci'], {
    cwd: destination, stdio: 'inherit', timeout: 30000,
  });
  execFileSync(process.execPath, [join(unpacked, 'bin/sync-llms.mjs'), '--check'], { cwd: unpacked });
  const project = join(destination, 'fresh-project');
  execFileSync(process.execPath, [join(unpacked, 'bin/sync-run-the-loop.mjs'), '--init', project, '--apply'],
    { cwd: destination, stdio: 'pipe' });
  for (const kind of ['shared', 'templates']) {
    for (const name of loop[kind]) {
      const installed = readFileSync(join(project, loop.targetDir, name));
      const original = readFileSync(join(ROOT, 'run-the-loop', loop[kind + 'Dir'], name));
      let restored = installed;
      if (kind === 'templates' && name === 'README.md') {
        const link = '(./CONSTITUTION.md)';
        const index = installed.indexOf(link);
        if (index < 0) throw new Error('Missing installed constitution link');
        // Reverse only the expected path change and compare all remaining bytes.
        restored = Buffer.concat([
          installed.subarray(0, index), Buffer.from('(../_shared/CONSTITUTION.md)'),
          installed.subarray(index + link.length),
        ]);
      }
      if (!restored.equals(original)) {
        throw new Error('Installed loop document mismatch: ' + name);
      }
    }
  }
  execFileSync('python3', [join(unpacked, 'bin/audit-doctrine.py'), '--gate'], { cwd: destination });
  execFileSync(process.execPath, [join(unpacked, routeHealth), '--ci'], { cwd: unpacked, stdio: 'inherit' });
  execFileSync(process.execPath, [join(unpacked, packCheck)], { cwd: unpacked, stdio: 'inherit' });
  execFileSync('python3', ['-B', join(unpacked, platformCheck)], { cwd: unpacked, stdio: 'inherit' });
  execFileSync(process.execPath, ['--test', join(unpacked, 'bin/forge-skill-from-openapi.test.mjs')], { cwd: unpacked, stdio: 'inherit' });
  execFileSync('bash', [join(unpacked, 'scripts/validate-skills.sh'), unpacked, '--archive-content'], { cwd: unpacked, stdio: 'inherit' });
  const fleet = JSON.parse(execFileSync(process.execPath, [join(unpacked, 'bin/sync-paperclip-fleet.mjs')], { cwd: unpacked, encoding: 'utf8' }));
  if (fleet.status !== 'offline' || !Number.isSafeInteger(fleet.agents) || fleet.agents < 1 ||
      !Number.isSafeInteger(fleet.runtimes) || fleet.runtimes < fleet.agents)
    throw new Error('Unverified fleet package');
  console.log(`✓ package closure: ${required.size} required files, ${packed.size} verified in archive and offline install`);
} finally {
  rmSync(destination, { recursive: true, force: true });
}
