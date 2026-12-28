import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { isCliEntrypoint } from './lib/cli-entrypoint.mjs';
import { registerPluginModules } from './lib/plugin-typescript.mjs';

const hooks = import.meta.filename.split(sep).includes('node_modules')
  ? registerPluginModules(import.meta.url, ['./sync-fleet-harnesses.ts', './cli-entrypoint.ts'])
  : undefined;
const { GLOBAL_INSTRUCTION_SYNC } = await import('./sync-fleet-harnesses.ts').finally(() => hooks?.deregister());

const root = join(import.meta.dirname, '..');
const read = path => readFileSync(path, 'utf8');
const targets = ['.claude/CLAUDE.md', '.codex/AGENTS.md', '.gemini/GEMINI.md', '.config/opencode/AGENTS.md'];
const marker = 'Change Ownership — Plan & Decompose Early';

function passage(text) {
  if (text.split(marker).length !== 2) return '';
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const start = lines.findIndex(line => line.includes(marker));
  if (lines[start].startsWith('- **OpenSpec ')) return lines[start];
  const end = lines.findIndex((line, index) => index > start && /^#{1,2} /.test(line));
  return lines.slice(start, end === -1 ? undefined : end).join('\n').trimEnd();
}

export function verifyInstalled(home) {
  const full = passage(read(join(root, 'CLAUDE.md')));
  for (const target of targets) {
    const native = passage(read(join(root, target.split('/').at(-1))));
    const installed = passage(read(join(home, target)));
    if (!full || !native || !installed || (installed !== native && installed !== full)) {
      throw new Error('Missing, duplicate or changed ownership policy in ' + target);
    }
  }
}

export function verifyHooks(hooks) {
  const expected = {
    UserPromptSubmit: 'node "${CLAUDE_PLUGIN_ROOT}/bin/prompt-hydration-hook.mjs"',
    SessionStart: 'bash "${CLAUDE_PLUGIN_ROOT}/hooks/openspec-ownership-session-start.sh"',
    PreCompact: 'bash "${CLAUDE_PLUGIN_ROOT}/hooks/openspec-ownership-precompact.sh"',
  };
  for (const [event, command] of Object.entries(expected)) {
    const groups = hooks?.[event];
    const handlers = groups?.[0]?.hooks;
    if (!Array.isArray(groups) || groups.length !== 1 || !Array.isArray(handlers) || handlers.length !== 1 ||
        handlers[0]?.type !== 'command' || handlers[0].command !== command) {
      throw new Error('Unexpected ownership handler for ' + event);
    }
  }
}

export function verifyProjection(script = GLOBAL_INSTRUCTION_SYNC) {
  const home = mkdtempSync(join(tmpdir(), 'ownership-'));
  try {
    const source = join(home, '.agentskills');
    mkdirSync(source);
    for (const name of ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md']) copyFileSync(join(root, name), join(source, name));
    const setup = 'const fs = require("node:fs"), path = require("node:path"), home = require("node:os").homedir();';
    for (let pass = 1; pass <= 2; pass++) {
      execFileSync(process.execPath, ['--input-type=commonjs', '-e', setup + '\n' + script], {
        cwd: home, env: { HOME: home }, timeout: 10000, stdio: 'pipe',
      });
      for (const target of targets) {
        if (read(join(home, target)) !== read(join(root, target.split('/').at(-1)))) {
          throw new Error('Instruction drift on pass ' + pass + ' in ' + target);
        }
      }
      verifyInstalled(home);
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

if (isCliEntrypoint(import.meta)) {
  try {
    verifyInstalled(homedir());
    verifyHooks(JSON.parse(read(join(root, 'hooks/hooks.json'))).hooks);
    verifyProjection();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
