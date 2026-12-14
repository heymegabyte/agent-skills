#!/usr/bin/env node
/**
 * gen-harness-manifests.mjs
 *
 * Generates companion harness manifests from the canonical agentskills source of truth.
 * Emits: .codex-plugin/plugin.json, .opencode/config.json, .kimi-plugin/plugin.json
 *
 * Source of truth: skill catalog, rules, canonical policy and Claude plugin inventory
 * Never edit the output files directly — re-run this script instead.
 *
 * @see reference/multi-harness-portability.md
 *
 * @example
 * node bin/gen-harness-manifests.mjs
 * # → writes 3 manifest files relative to the repo root
 */

import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { discoverSkills } from './lib/skill-catalog.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const POLICY = 'policies/operational-prompt-hydration.md';
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const readText = path => utf8.decode(readFileSync(path));

export const PUBLISH_INSTRUCTION_TARGETS = [
  'AGENTS.md', '.cursorrules', '.windsurfrules', '.clinerules', 'GEMINI.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md', '.amazonq/rules/cloudflare-workers-hono-angular-saas.md',
  '.rules', '.junie/guidelines.md', '.augment-guidelines', '.aider-conventions.md',
  'AMP.md', 'CODEX.md', '.trae/rules/project_rules.md',
  '.tabnine/guidelines/guidelines.md', '.kilo/rules/cloudflare-workers-hono-angular-saas.md',
  '.roo/rules/cloudflare-workers-hono-angular-saas.md',
  '.continue/rules/cloudflare-workers-hono-angular-saas.md', 'replit.md',
  '.cursor/rules/emdash-skills.mdc', '.windsurf/rules/emdash-skills.md',
  '.augment/rules/emdash-skills.md', '.github/instructions/emdash-skills.instructions.md',
  '.openhands/microagents/repo.md', '.aiassistant/rules/emdash-skills.md',
  '.kiro/steering/emdash-skills.md', '.void/rules/emdash-skills.md', 'QODO.MD',
  '.bolt/promptfile', '.cursor/BUGBOT.md', '.devin/skills/emdash/SKILL.md',
];

function options() {
  const flag = { type: 'boolean' };
  const value = { type: 'string' };
  const { values, tokens } = parseArgs({ tokens: true, options: {
    check: flag, 'list-skill-paths': flag, 'publish-instructions': flag, 'check-publish-instructions': flag,
    'source-root': value, 'expected-revision': value, 'previous-canonical': value, json: flag,
  } });
  const names = tokens.filter(t => t.kind === 'option').map(t => t.name);
  if (names.length !== new Set(names).size) throw new Error('Duplicate option');
  const modes = ['check', 'list-skill-paths', 'publish-instructions', 'check-publish-instructions'];
  if (modes.filter(mode => values[mode]).length > 1) throw new Error('Conflicting modes');
  if (values['publish-instructions'] || values['check-publish-instructions']) {
    if (!values['source-root'] || !values['expected-revision']) {
      throw new Error('--source-root and --expected-revision are required');
    }
    if ('previous-canonical' in values && (!values['publish-instructions'] || !values['previous-canonical'])) {
      throw new Error('--previous-canonical requires an install and a path');
    }
  } else if (names.some(name => !modes.includes(name))) {
    throw new Error('Policy options require a policy operation');
  }
  return values;
}

// Inspect each component before reading it. All paths here are generator constants.
function inspect(root, relative, required = true) {
  const components = relative.split('/');
  let path = root;
  for (const [index, component] of components.entries()) {
    path = join(path, component);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) {
      if (required) throw new Error('Missing required file ' + relative);
      return;
    }
    if (index === components.length - 1 ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error('Unexpected file or link at ' + path);
    }
    if (index === components.length - 1) return stat;
  }
}

// Stage the entire set before the first rename. Each rename replaces one file.
function replaceChanged(changes) {
  const pending = new Map();
  try {
    for (const { path, content, mode } of changes) {
      mkdirSync(dirname(path), { recursive: true });
      const temp = path + '.' + randomUUID();
      const fd = openSync(temp, 'wx', mode);
      pending.set(temp, path);
      try {
        writeFileSync(fd, content);
      } finally {
        closeSync(fd);
      }
    }
    for (const [temp, path] of pending) {
      renameSync(temp, path);
      pending.delete(temp);
    }
  } finally {
    for (const temp of pending.keys()) unlinkSync(temp);
  }
}

function verifyCheckout(root, expected) {
  // Git hooks export repository-local variables, which can override the explicit root.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  const result = execFileSync('git', ['-C', root, 'rev-parse', '--show-toplevel', 'HEAD'], { env, encoding: 'utf8' });
  const [top, revision] = result.trimEnd().split('\n');
  if (realpathSync(top) !== root) throw new Error('Source must be the checkout root');
  if (revision !== expected) throw new Error('Source revision mismatch');
}

async function projectPublishInstructions(args) {
  const mode = args['check-publish-instructions'] ? 'check' : 'install';
  const selectedRoot = realpathSync(args['source-root']);
  const expectedRevision = args['expected-revision'];
  verifyCheckout(selectedRoot, expectedRevision);
  const generator = await import(new URL('./manage-policy-blocks.ts', import.meta.url));
  const { content: canonicalContent } = readPolicy(selectedRoot);
  const policySourceRevision = generator.canonicalSourceRevision(canonicalContent);
  const previousPath = args['previous-canonical'];
  const previousCanonical = previousPath ? readText(resolve(previousPath)) : undefined;
  const changes = [];
  const receipts = [];
  for (const relativeTarget of PUBLISH_INSTRUCTION_TARGETS) {
    const target = join(selectedRoot, relativeTarget);
    const stat = inspect(selectedRoot, relativeTarget);
    const targetContent = readText(target);
    const projection = mode === 'check'
      ? generator.checkManagedPolicy(targetContent, canonicalContent, policySourceRevision)
      : generator.projectManagedPolicy(targetContent, canonicalContent, policySourceRevision, previousCanonical);
    if (mode === 'install' && projection.changed) changes.push({ path: target, content: projection.content, mode: stat.mode });
    receipts.push({
      target: relativeTarget,
      changed: projection.changed,
      policyId: projection.metadata.policyId,
      version: projection.metadata.version,
      digest: `sha256:${projection.metadata.digest}`,
      sourceRevision: projection.metadata.sourceRevision,
    });
  }
  replaceChanged(changes);
  if (args.json) process.stdout.write(`${JSON.stringify({ ok: true, mode, expectedRevision, policySourceRevision, targets: receipts })}\n`);
  else console.log(`gen-harness-manifests: ${mode === 'check' ? 'verified' : 'projected'} canonical policy ${mode === 'check' ? 'across' : 'into'} ${receipts.length} instruction targets at ${expectedRevision}`);
}

// Match the SemVer core and reject leading zeroes in numeric prerelease identifiers.
function validVersion(version) {
  if (typeof version !== 'string') return false;
  const match = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-([\w-]+(?:\.[\w-]+)*))?(?:\+[\w-]+(?:\.[\w-]+)*)?$/.exec(version);
  return !!match && !version.includes('_') && !match[1]?.split('.').some(part => /^0\d+$/.test(part));
}

function readVersion(root, skills) {
  const pluginPath = '.claude-plugin/plugin.json';
  inspect(root, pluginPath);
  const data = JSON.parse(readText(join(root, pluginPath)));
  if (!validVersion(data.version)) throw new Error('Invalid version in ' + pluginPath);
  const declared = new Set(Array.isArray(data.skills) ? data.skills : []);
  if (declared.size !== skills.length || declared.size !== data.skills.length ||
      skills.some(skill => !declared.has('./' + skill.dir))) {
    throw new Error('Skill directory mismatch in ' + pluginPath);
  }
  return data.version;
}

function readPolicy(root) {
  inspect(root, POLICY);
  const content = readText(join(root, POLICY));
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(content)?.[1];
  // The managed block renderer consumes plain canonical header fields.
  function field(key) {
    const keyPattern = new RegExp(`^\\s*['"]?${key}['"]?\\s*:`);
    const entries = header?.split('\n').filter(line => keyPattern.test(line)) ?? [];
    if (entries.length !== 1 || !entries[0].startsWith(key + ': ')) throw new Error('Expected one ' + key + ' field in ' + POLICY);
    return entries[0].slice(key.length + 1).trim();
  }
  const id = field('policy_id');
  const version = field('policy_version');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !validVersion(version)) {
    throw new Error('Invalid policy_id or policy_version in ' + POLICY);
  }
  const source_digest = 'sha256:' + createHash('sha256').update(content).digest('hex');
  return { content, metadata: { id, version, source: POLICY, source_digest } };
}

/**
 * Discover all .md files in rules/ (excluding subdirectories).
 *
 * @param {string} root - Repo root path.
 * @returns {string[]} Relative paths like "rules/always.md"
 */
function discoverRules(root) {
  const rulesDir = join(root, 'rules');
  if (!lstatSync(rulesDir).isDirectory()) throw new Error('Expected a rules directory');
  const entries = readdirSync(rulesDir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => `rules/${e.name}`)
    .sort();
}

// ─── always-load rules (harness-neutral subset) ─────────────────────────────

/** Rules to always include in every harness manifest (ordered by priority). */
const ALWAYS_LOAD_RULES = [
  'rules/always.md',
  'rules/evidence-gated-autonomous-orchestration.md',
  'rules/autonomous-mission-policy.md',
  'rules/autonomous-engineering.md',
  'rules/code-style.md',
  'rules/feature-flags.md',
  'rules/brian-preferences.md',
  'rules/solo-builder-doctrine.md',
  'rules/main-only-branch.md',
  'rules/no-staging-doctrine.md',
  'rules/zod-everywhere.md',
  'rules/fetch-defaults.md',
  'rules/model-routing.md',
  'rules/agent-neutrality.md',
  'rules/verification-loop.md',
  'rules/prompt-as-training-signal.md',
  'rules/intent-complete-delivery.md',
  'rules/context-hydration.md',
  'rules/production-delivery-closure.md',
  'rules/greenfield-saas-prompt-hydration.md',
  'rules/parallel-multi-swarm-orchestration.md',
  'rules/total-convergence-and-openspec-handoff.md',
];

// ─── main ────────────────────────────────────────────────────────────────────

async function main() {
  const args = options();
  if (args['publish-instructions'] || args['check-publish-instructions']) return projectPublishInstructions(args);
  const skills = discoverSkills(ROOT);
  const version = readVersion(ROOT, skills);
  const skillPaths = skills.map(skill => skill.path);
  if (args['list-skill-paths']) return console.log(skillPaths.join('\n'));
  const allRules = discoverRules(ROOT);
  const { metadata: canonicalPolicyMetadata } = readPolicy(ROOT);
  const alwaysLoadRules = ALWAYS_LOAD_RULES;
  for (const rule of alwaysLoadRules) {
    if (!allRules.includes(rule)) throw new Error('Missing required rule ' + rule);
  }

  // ── 1. .codex-plugin/plugin.json ─────────────────────────────────────────────
  /**
   * OpenAI Codex harness manifest.
   * Keep the asset list for companion tools alongside native skill discovery.
   *
   * @see reference/multi-harness-portability.md § "OpenAI Codex"
   */
  const codexManifest = {
    _generated_by: 'bin/gen-harness-manifests.mjs — do not edit directly',
    policy: canonicalPolicyMetadata,
    name: 'heymegabyte-skills',
    skills: './.agents/skills/',
    version,
    instructions: 'Load rules/ directory as standing instructions. Load skill files and their references on demand.',
    files: [...new Set([...alwaysLoadRules, ...skillPaths, ...skills.flatMap((skill) => skill.referencePaths)])],
  };

  // ── 2. .opencode/config.json ─────────────────────────────────────────────────
  /**
   * OpenCode companion inventory. Native configuration uses opencode.json or opencode.jsonc.
   *
   * @see reference/multi-harness-portability.md § "opencode"
   */
  const opencodeConfig = {
    _generated_by: 'bin/gen-harness-manifests.mjs — do not edit directly',
    policy: canonicalPolicyMetadata,
    instructions: alwaysLoadRules,
    skills: skills.map((s) => ({ path: s.path })),
  };

  // ── 3. .kimi-plugin/plugin.json ──────────────────────────────────────────────
  /**
   * Kimi companion inventory. Skill paths are relative to the manifest directory.
   *
   * @see reference/multi-harness-portability.md § "Kimi"
   */
  const kimiManifest = {
    _generated_by: 'bin/gen-harness-manifests.mjs — do not edit directly',
    policy: canonicalPolicyMetadata,
    name: 'heymegabyte-skills',
    version,
    locale: 'zh-CN',
    fallback_locale: 'en',
    skills: skills.map((s) => ({
      path: `../${s.path}`,
      id: s.name,
    })),
  };

  const changes = [];
  for (const [file, data] of [
    ['.codex-plugin/plugin.json', codexManifest],
    ['.opencode/config.json', opencodeConfig],
    ['.kimi-plugin/plugin.json', kimiManifest],
  ]) {
    const stat = inspect(ROOT, file, false);
    const path = join(ROOT, file);
    const content = JSON.stringify(data, null, 2) + '\n';
    if (stat && readFileSync(path).equals(Buffer.from(content))) continue;
    if (args.check) throw new Error('Manifest drift in ' + file + '. Run node bin/gen-harness-manifests.mjs');
    changes.push({ path, content, mode: stat?.mode });
  }
  replaceChanged(changes);

  // ─── summary ────────────────────────────────────────────────────────────────

  console.log(`gen-harness-manifests: ${args.check ? 'verified' : 'synchronized'} 3 manifests (version ${version})`);
  console.log(`  skills: ${skills.length}  always-load rules: ${alwaysLoadRules.length}`);
  console.log(`  .codex-plugin/plugin.json  (${codexManifest.files.length} files)`);
  console.log(`  .opencode/config.json      (${opencodeConfig.skills.length} skills)`);
  console.log(`  .kimi-plugin/plugin.json   (${kimiManifest.skills.length} skills)`);
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error('gen-harness-manifests:', error.message);
    process.exitCode = 1;
  }
}
