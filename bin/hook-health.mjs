#!/usr/bin/env node
/**
 * Static Claude command-hook inventory. Checks file presence only.
 * node bin/hook-health.mjs [settings.json] [--ci] [--log | --log-file PATH]
 * Checkout settings take precedence over the packaged hooks/hooks.json.
 * CI returns 1 for missing files. Invalid settings fail in both modes.
 * Inline commands, PATH executables, unsupported options, PowerShell and
 * compound shell expressions remain unchecked. No command is executed.
 * Relative paths use the current directory. Claude environment variables
 * take precedence over inferred .claude/settings.json and hooks/hooks.json roots.
 * Log checks count keywords in up to ten complete lines from a 64 KiB tail.
 */

import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = dirname(import.meta.dirname);
const defaultSettings = join(root, 'settings.json');
const pluginSettings = join(root, 'hooks', 'hooks.json');
const logLimit = 64 * 1024;

function roots(settings) {
  const dir = dirname(settings);
  return {
    HOME: homedir(),
    CLAUDE_PROJECT_DIR: process.env.CLAUDE_PROJECT_DIR || (basename(dir) === '.claude' ? dirname(dir) : process.cwd()),
    CLAUDE_PLUGIN_ROOT: process.env.CLAUDE_PLUGIN_ROOT ||
      (basename(dir) === 'hooks' && basename(settings) === 'hooks.json' ? dirname(dir) : dir),
    CLAUDE_PLUGIN_DATA: process.env.CLAUDE_PLUGIN_DATA,
  };
}

// Parse a limited, literal shell subset. Refuse constructs requiring evaluation.
// Strip the catalog's optional diagnostic redirection and best-effort suffix.
function shellWords(command) {
  const source = command.trim().replace(/\s+\|\|\s*true$/, '').replace(/\s+2>\s*\/dev\/null$/, '');
  if (/[\r\n]/.test(source)) return null;
  const words = [];
  let quote = '';
  let word = '';
  let started = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (!quote && /[ \t]/.test(ch)) {
      if (started) words.push(word);
      word = '';
      started = false;
      continue;
    }
    started = true;
    if (quote && ch === quote) {
      quote = '';
    } else if (!quote && (ch === '"' || ch === "'")) {
      quote = ch;
    } else if (ch === '\\' && quote !== "'") {
      if (!source[i + 1] || source[i + 1] === '$') return null;
      if (quote === '"' && !/["\\`]/.test(source[i + 1])) word += '\\';
      word += source[++i];
    } else {
      if (!quote && /[|&;<>()*?\[\]`#]/.test(ch)) return null;
      if (ch === '`' || (ch === '$' && (quote === "'" || source[i + 1] === '('))) return null;
      if (ch === '~' && !word && quote) return null;
      word += ch;
    }
  }
  if (quote) throw new Error('Unclosed command quote');
  if (started) words.push(word);
  return words;
}

// Select only the script operand. Arguments after the script are opaque.
function fileReference(hook, variables) {
  if (hook.shell && hook.shell !== 'bash' && hook.shell !== 'sh') return null;
  const exec = hook.args !== undefined;
  const words = exec ? [hook.command, ...hook.args] : shellWords(hook.command);
  if (!words?.[0] || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) return null;
  const program = basename(words[0]);
  let operand = words[0];
  const interpreter = /^(?:node|python(?:[23](?:\.\d+)?)?|bash|sh|zsh|bun)$/.test(program);
  if (interpreter) {
    let i = 1;
    const flags = program.startsWith('python') ? /^-[BIOSsu]+$/ :
      /^(bash|sh|zsh)$/.test(program) ? /^-[eux]+$/ :
        /^--(?:experimental-strip-types|no-warnings|enable-source-maps)$/;
    while (flags.test(words[i])) i++;
    if (words[i] === '--') i++;
    operand = words[i];
    if (!operand || operand.startsWith('-')) return null;
    if (program === 'bun' && !operand.includes('/') && !operand.includes('.')) return null;
  } else if (!operand.includes('/')) return null;

  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(operand)) return null;
  if (!exec && operand.startsWith('~/')) return resolve(variables.HOME + operand.slice(1));
  if (operand.startsWith('~')) return null;
  const prefix = /^\$(?:\{([A-Z_]+)\}|([A-Z_]+))(?=\/|$)/.exec(operand);
  if (prefix) {
    const key = prefix[1] || prefix[2];
    if (exec && (key === 'HOME' || !prefix[1])) return null;
    if (!Object.hasOwn(variables, key) || !variables[key]) return null;
    const suffix = operand.slice(prefix[0].length);
    if (suffix.includes('$')) return null;
    return resolve(variables[key] + suffix);
  }
  if (operand.includes('$')) return null;
  return resolve(operand);
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function inventory(settings, variables) {
  if (!object(settings) || ('hooks' in settings && !object(settings.hooks))) throw new Error('Invalid settings');
  const entries = [];
  for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    if (!Array.isArray(groups)) throw new Error('Expected an event list');
    for (const group of groups) {
      if (!object(group) || !Array.isArray(group.hooks) ||
          ('matcher' in group && typeof group.matcher !== 'string')) throw new Error('Invalid hook group');
      for (const hook of group.hooks) {
        if (!object(hook) || typeof hook.type !== 'string' || !hook.type.trim()) throw new Error('Invalid hook type');
        if (hook.type !== 'command') continue;
        if (typeof hook.command !== 'string' || !hook.command.trim() || hook.command.includes('\0') ||
            ('args' in hook && (!Array.isArray(hook.args) || hook.args.some(arg => typeof arg !== 'string' || arg.includes('\0'))))) {
          throw new Error('Invalid command or args');
        }
        const file = fileReference(hook, variables);
        const status = !file ? 'unchecked' : statSync(file, { throwIfNoEntry: false })?.isFile() ? 'found' : 'MISSING';
        entries.push({ event, matcher: group.matcher || '*', file, status });
      }
    }
  }
  return entries;
}

function display(value) {
  return JSON.stringify(value).slice(1, -1);
}

function printTable(entries) {
  console.log('EVENT                  MATCHER                  STATUS          FILE');
  const counts = { found: 0, MISSING: 0, unchecked: 0 };
  for (const { event, matcher, file, status } of entries) {
    counts[status]++;
    const label = status === 'found' ? 'OK' : status === 'MISSING' ? 'FAIL' : 'WARN';
    console.log(display(event).padEnd(22), display(matcher).padEnd(24), label, status, file ? display(file) : '');
  }
  console.log('\nTotal hook entries:', entries.length);
  console.log('Inline / no-file:  ', counts.unchecked);
  console.log('Found on disk:     ', counts.found);
  console.log('Missing files:    ', counts.MISSING);
  return counts.MISSING;
}

// Inspect only the final 64 KiB, discarding any partially read first line.
// Count keyword matches without disclosing log contents or treating them as exit codes.
function checkLog(path) {
  let fd;
  try {
    if (!lstatSync(path).isFile()) return console.log('WARN Expected a regular log file');
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile()) return console.log('WARN Expected a regular log file');
    const start = Math.max(0, stat.size - logLimit);
    const buffer = Buffer.alloc(stat.size - start);
    const bytes = readSync(fd, buffer, 0, buffer.length, start);
    const lines = buffer.toString('utf8', 0, bytes).split(/\r?\n/);
    if (start) lines.shift();
    if (lines.at(-1) === '') lines.pop();
    const recent = lines.slice(-10);
    const issues = recent.filter(line => /\b(?:errors?|fail(?:ed|s|ures?)?)\b/i.test(line)).length;
    const warning = start && recent.length < 10 || bytes < buffer.length;
    const status = issues || warning ? 'WARN' : 'OK';
    const label = recent.length === 1 ? 'line' : 'lines';
    console.log(status, issues, 'error/failure matches in last', recent.length, label, warning ? '(truncated)' : '');
  } catch (error) {
    console.log(error.code === 'ENOENT' ? 'WARN Log not found' : 'WARN Cannot read log');
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    ci: { type: 'boolean' }, log: { type: 'boolean' }, 'log-file': { type: 'string' },
  } });
  if (positionals.length > 1 || (values.log && 'log-file' in values) || values['log-file'] === '') {
    throw new Error('Expected one settings file and a single log option');
  }
  const settings = positionals.length ? resolve(positionals[0]) :
    lstatSync(defaultSettings, { throwIfNoEntry: false }) ? defaultSettings : pluginSettings;
  let entries;
  try {
    if (!statSync(settings).isFile()) throw new Error('Invalid settings file');
    entries = inventory(JSON.parse(readFileSync(settings, 'utf8')), roots(settings));
  } catch (error) {
    // JSON parsing errors can include the original command and its arguments.
    const reason = error instanceof SyntaxError ? 'Invalid JSON' : error.code || error.message;
    console.error('[hook-health] Cannot read settings:', display(settings), reason);
    return 1;
  }
  const missing = printTable(entries);
  if (values.log || values['log-file']) {
    const local = join(homedir(), '.claude/hooks/.hook-execution.log');
    checkLog(values['log-file'] ?? (lstatSync(local, { throwIfNoEntry: false }) ? local : '/tmp/claude-hook-execution.log'));
  }
  if (values.ci && missing) {
    console.error('[hook-health] CI FAIL:', missing, 'hook file(s) missing.');
    return 1;
  }
  return 0;
}

try {
  process.exitCode = main();
} catch {
  console.error('Usage: hook-health.mjs [settings.json] [--ci] [--log | --log-file PATH]');
  process.exitCode = 2;
}
