#!/usr/bin/env node
// Validate local agent profiles. Requires Python 3 and PyYAML like check-agent-fallback.sh.
// Usage: node bin/validate-agents.mjs [--json]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const modelEfforts = new Map([
  ['claude-haiku-4-5', ['low']],
  ['claude-sonnet-4-6', ['medium']],
  ['claude-opus-4-8', ['high', 'xhigh']],
]);

const violations = [];
function error(agent, field, message) {
  violations.push({ severity: 'ERROR', agent, field, message });
}
function warn(agent, field, message) {
  violations.push({ severity: 'WARN', agent, field, message });
}

function readProfiles() {
  const result = spawnSync('python3', ['-B', 'lib/agent_metadata.py'], {
    cwd: import.meta.dirname,
    encoding: 'utf8',
    timeout: 30000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0 || result.error) {
    error('agents', 'catalog', 'Cannot load profiles. Check agents/, Python 3 and PyYAML.');
    return [];
  }
  const profiles = JSON.parse(result.stdout);
  if (!profiles.length) error('agents', 'catalog', 'No agent profiles found');
  return profiles;
}

function readServers() {
  try {
    const config = JSON.parse(readFileSync(join(homedir(), '.claude.json'), 'utf8'));
    const mapping = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!mapping(config) || ('mcpServers' in config && !mapping(config.mcpServers))) {
      throw new TypeError('Expected MCP settings object');
    }
    return Object.keys(config.mcpServers ?? {});
  } catch (cause) {
    if (cause.code !== 'ENOENT') {
      warn(
        'agents',
        'mcpServers',
        'Cannot read MCP settings in ~/.claude.json. Skipping local server lookup.',
      );
    }
    return null;
  }
}

function checkEffort(agent, model, effort, field) {
  const allowed = modelEfforts.get(model?.replace(/\[1m\]$/, ''));
  if (allowed && effort && !allowed.includes(effort)) {
    warn(agent, field, `Model "${model}" expects effort ${allowed.join('/')}, got "${effort}"`);
  }
}

function checkServers(agent, profile, names) {
  if (profile.invalidServer)
    warn(agent, 'mcpServers', 'Expected server names or inline definitions');
  const refs = new Set();
  for (const tool of profile.tools ?? []) {
    const match = /^mcp__([a-zA-Z0-9_-]+?)__.+$/.exec(tool);
    if (!match && tool.startsWith('mcp__') && tool !== 'mcp__*') error(agent, 'tools', 'Incomplete MCP tool selector');
    if (match) refs.add(match[1]);
  }
  if (!names) return;
  const available = new Set([...names, ...profile.inline]);
  for (const ref of refs) {
    if (available.has(ref)) continue;
    const candidates = [...available].filter((n) => n.startsWith(ref) || ref.startsWith(n));
    const hint = candidates.length ? ` (similar names: ${candidates.join(', ')})` : '';
    warn(agent, 'tools', `MCP ref "mcp__${ref}__*" has no exact local match${hint}`);
  }
  for (const name of new Set(profile.references)) {
    if (!available.has(name))
      warn(agent, 'mcpServers', `MCP server "${name}" not found in ~/.claude.json mcpServers`);
  }
}

// Static catalog policy. Runtime approval and sandboxing remain client responsibilities.
const permittedModes = new Set(['default', 'manual', 'acceptEdits', 'auto', 'dontAsk', 'plan']);
const protectedRoles = new Map([
  ['ceo', ['mcp__stripe__*']],
  ['incident-responder', ['mcp__stripe__*', 'mcp__*_stripe__*']],
  ['security-reviewer', ['Write', 'Edit', 'Agent']],
]);
for (const role of [
  'accessibility-auditor', 'architect', 'browser-operator', 'completeness-checker',
  'computer-use-operator', 'cost-estimator', 'dependency-auditor', 'deploy-verifier',
  'performance-profiler', 'visual-qa',
]) protectedRoles.set(role, ['Write', 'Edit']);

function checkAuthority(stem, profile) {
  if (profile.invalidAuthorityKey) {
    error(stem, 'frontmatter', 'Use exact permissionMode and disallowedTools field names');
  }
  if ('permissionMode' in profile && !permittedModes.has(profile.permissionMode)) {
    error(stem, 'permissionMode', 'Unsupported or unsafe permission mode');
  }
  const denied = profile.disallowedTools;
  const required = new Set([
    ...(protectedRoles.get(stem) ?? []),
    ...(protectedRoles.get(profile.name) ?? []),
  ]);
  if (denied !== undefined && (
    !Array.isArray(denied) ||
    denied.some(tool => !/^[A-Za-z][A-Za-z0-9_*-]*$/.test(tool)) ||
    new Set(denied).size !== denied.length
  )) {
    error(stem, 'disallowedTools', 'Expected a nonempty list of distinct tool names');
    return;
  }
  const missing = [...required].filter(tool => !denied?.includes(tool));
  if (missing.length) error(stem, 'disallowedTools', 'Missing required denials: ' + missing.join(', '));
}

const profiles = readProfiles();
const names = readServers();
for (const [stem, profile] of profiles) {
  if (!profile) {
    error(stem, 'frontmatter', 'Invalid local agent profile or YAML header');
    continue;
  }
  const agent = profile.name || stem;
  for (const field of ['name', 'description', 'model', 'tools']) {
    if (!profile[field]) error(agent, field, `Missing or invalid required field "${field}"`);
  }
  if (profile.name && (agent.startsWith('-') || agent.includes(':') || [...agent].length > 256)) {
    error(agent, 'name', 'Unsupported agent name');
  }
  checkAuthority(stem, profile);
  checkEffort(agent, profile.model, profile.effort, 'effort');
  checkEffort(
    agent,
    profile.model_fallback ?? profile.fallback_model,
    profile.effort_fallback ?? profile.fallback_effort,
    'fallback_effort',
  );
  checkServers(agent, profile, names);
  if (profile.context !== 'fork') {
    warn(agent, 'context', `Expected context: fork, got "${profile.context || '(missing)'}"`);
  }
  const turns = profile.maxTurns;
  if (turns === undefined) {
    warn(agent, 'maxTurns', 'Missing maxTurns field');
  } else if (
    !/^[0-9]+$/.test(String(turns)) ||
    !Number.isSafeInteger(Number(turns)) ||
    Number(turns) < 1
  ) {
    error(agent, 'maxTurns', 'maxTurns must be a positive safe integer');
  }
}

const total = violations.length;
const errors = violations.filter((v) => v.severity === 'ERROR').length;
const warnings = total - errors;
if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify({ violations, total, errors, warnings }, null, 2));
} else {
  console.log(`\n Agent Validation — ${profiles.length} agents checked`);
  console.log(` ${errors} ERRORS  ${warnings} WARNINGS`);
  console.log('─'.repeat(70));
  for (const v of violations) {
    const icon = v.severity === 'ERROR' ? '🔴' : '🟡';
    console.log(` ${icon} [${v.severity}] ${v.agent} :: ${v.field} — ${v.message}`);
  }
  if (!total) console.log(' All agents pass validation.');
}
process.exitCode = errors ? 1 : 0;
