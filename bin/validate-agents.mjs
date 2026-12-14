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

// Project only consumed fields. Inline server settings never enter the diagnostics.
const reader = String.raw`
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path("lib").resolve()))
from agent_metadata import read_profile

directory = Path("../agents")
if directory.is_symlink() or not directory.is_dir():
    sys.exit(1)
profiles = []
for path in sorted(directory.iterdir()):
    if path.suffix != ".md" or path.name == "BACKGROUND-OUTPUT.md":
        continue
    try:
        fields = read_profile(path)
    except (ValueError, OSError):
        profiles.append([path.stem, None])
        continue
    data = {}
    for key in ("name", "description", "model", "context", "effort", "model_fallback",
                "fallback_model", "fallback_effort", "effort_fallback"):
        value = fields.get(key)
        if isinstance(value, str):
            data[key] = value.strip()
    if "maxTurns" in fields:
        turns = fields["maxTurns"]
        data["maxTurns"] = turns if type(turns) in (int, str) else None
    tools = fields.get("tools")
    if isinstance(tools, str):
        tools = tools.split(",")
    if isinstance(tools, list) and tools and all(isinstance(t, str) and t.strip() for t in tools):
        data["tools"] = [t.strip() for t in tools]
    servers = fields.get("mcpServers", [])
    data["references"], data["inline"] = [], []
    for entry in servers if isinstance(servers, list) else [servers]:
        if isinstance(entry, str) and entry.strip():
            data["references"].append(entry.strip())
        elif isinstance(entry, dict) and len(entry) == 1 and isinstance(next(iter(entry.values())), dict):
            data["inline"].extend(entry.keys())
        else:
            data["invalidServer"] = True
    profiles.append([path.stem, data])
print(json.dumps(profiles))
`;

const violations = [];
function error(agent, field, message) {
  violations.push({ severity: 'ERROR', agent, field, message });
}
function warn(agent, field, message) {
  violations.push({ severity: 'WARN', agent, field, message });
}

function readProfiles() {
  const result = spawnSync('python3', ['-B', '-c', reader], {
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
  if (!names) return;
  const available = new Set([...names, ...profile.inline]);
  const refs = new Set();
  for (const tool of profile.tools ?? []) {
    const match = /^mcp__([a-zA-Z0-9_-]+?)__/.exec(tool);
    if (match) refs.add(match[1]);
  }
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
