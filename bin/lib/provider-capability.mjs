// Only run fixed, noninteractive commands. Discard diagnostics, identifiers and
// arbitrary version output. Installation and model discovery do not prove access.
import { spawnSync } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { parseArgs } from 'node:util';

const launcher = join(import.meta.dirname, '../with-subscription-cli.sh');
const env = { ...process.env };
const envLeak = {
  anthropic_api_key_set: Boolean(env.ANTHROPIC_API_KEY),
  anthropic_auth_token_set: Boolean(env.ANTHROPIC_AUTH_TOKEN),
  openai_api_key_set: Boolean(env.OPENAI_API_KEY),
  codex_api_key_set: Boolean(env.CODEX_API_KEY),
};
for (const key of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'OPENAI_API_KEY', 'CODEX_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY']) {
  delete env[key];
}

function installed(name) {
  return (env.PATH ?? '').split(delimiter).some(dir => {
    if (!dir) return false;
    const file = join(dir, name);
    try {
      accessSync(file, constants.X_OK);
      return statSync(file).isFile();
    } catch {
      return false;
    }
  });
}

function probe(name, args, mode = 'text') {
  const wrapped = ['claude', 'codex', 'agy'].includes(name);
  const result = spawnSync(wrapped ? '/bin/bash' : name, wrapped ? [launcher, name, ...args] : args, {
    env, timeout: 2500, killSignal: 'SIGKILL', maxBuffer: 128 * 1024, encoding: 'utf8',
    stdio: ['ignore', mode === 'exit' ? 'ignore' : 'pipe', mode === 'both' ? 'pipe' : 'ignore'],
  });
  if (result.error || result.status !== 0) return null;
  if (mode === 'exit') return true;
  return [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
}

function version(name) {
  const line = probe(name, ['--version'])?.split(/\r?\n/, 1)[0] ?? '';
  return /^(?:(?:codex-cli|agy|opencode|claude) )?v?\d+\.\d+\.\d+(?: \(Claude Code\))?$/i.test(line) ? line : '';
}

function authenticated(name) {
  if (name === 'agy') return probe(name, ['login', '--status'], 'exit') === true;
  if (name === 'codex') {
    const status = probe(name, ['login', 'status'], 'both');
    return status !== null && /^Logged in using ChatGPT$/i.test(status);
  }
  try {
    return JSON.parse(probe(name, ['auth', 'status']))?.loggedIn === true;
  } catch {
    return false;
  }
}

function client(name, present = installed(name)) {
  const signedIn = present && authenticated(name);
  return { installed: present, version: present ? version(name) : '', authenticated: signedIn, available: signedIn };
}

function openCode() {
  const present = installed('opencode');
  const listing = present ? probe('opencode', ['models']) : null;
  const ids = (listing ?? '').split(/\r?\n/).filter(id =>
    /^[a-z\d._-]+\/(?:[a-z\d._-]+\/)*[a-z\d._-]*deepseek[a-z\d._:-]*$/i.test(id));
  const models = [...new Set(ids)];
  return { installed: present, version: present ? version('opencode') : '', deepseek_models: models, available: models.length > 0 };
}

function main() {
  const { values } = parseArgs({ options: { quiet: { type: 'boolean' } } });
  const claude = installed('claude');
  const broker = installed('get-secret');
  // Presence only. Never fall back to a value lookup on older brokers.
  const deepseek = broker && probe('get-secret', ['--exists', 'DEEPSEEK_API_KEY'], 'exit') === true;
  const ok = claude && deepseek && !Object.values(envLeak).some(Boolean);
  if (values.quiet) return console.log(ok);
  console.log(JSON.stringify({
    claude: client('claude', claude), codex: client('codex'), agy: client('agy'), opencode: openCode(),
    get_secret: { present: broker }, deepseek: { present: deepseek }, env_leak: envLeak, policy_ok: ok,
  }));
}

try {
  main();
} catch {
  console.error('Usage: provider-capability.sh [--quiet]');
  process.exitCode = 2;
}
