#!/usr/bin/env node
// Usage: node bin/mcp-healthcheck.mjs [--json]
// ACTIVE means an executable or a TCP listener was found. No MCP handshake is performed.
import { accessSync, constants, readFileSync, statSync } from 'node:fs';
import net from 'node:net';
import { homedir } from 'node:os';
import { delimiter, join, sep } from 'node:path';

// Never export launch parameters, URL components or arbitrary exception text.
const networkCodes = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ETIMEDOUT',
]);

function displayName(name) {
  return name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (char) =>
    '\\u{' + char.codePointAt(0).toString(16) + '}');
}

function checkCommand(command) {
  const paths = command.includes(sep)
    ? [command]
    : (process.env.PATH?.split(delimiter) ?? []).map((dir) => join(dir, command));
  return paths.some((path) => {
    try {
      if (!statSync(path).isFile()) return false;
      accessSync(path, constants.X_OK);
      return true;
    } catch {
      return false;
    }
  });
}

async function checkHttpUrl(server, url) {
  const parsed = typeof url === 'string' && URL.parse(url);
  if (!parsed || !['http:', 'https:'].includes(parsed.protocol) || parsed.port === '0') {
    return { server, type: 'http', status: 'UNKNOWN', detail: 'Invalid HTTP URL' };
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const port = Number(parsed.port || (parsed.protocol === 'https:' ? 443 : 80));
  const endpoint = { server, type: 'http' };
  try {
    await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host, port }, () => {
        socket.destroy();
        resolve();
      });
      socket.setTimeout(5000, () => {
        socket.destroy();
        reject(new Error('timeout'));
      });
      socket.once('error', reject);
    });
    return { ...endpoint, status: 'ACTIVE', detail: 'Reachable (TCP only)' };
  } catch (error) {
    const reason = error.message === 'timeout' ? 'timed out' :
      networkCodes.has(error.code) ? error.code : 'connection failed';
    return { ...endpoint, status: 'UNREACHABLE', detail: `TCP unreachable: ${reason}` };
  }
}

function checkServer(server, config) {
  const { type = 'stdio', command, args = [], url } = config ?? {};
  if (type === 'http') return checkHttpUrl(server, url);
  if (
    type !== 'stdio' ||
    typeof command !== 'string' ||
    !command.trim() ||
    !Array.isArray(args) ||
    !args.every((arg) => typeof arg === 'string')
  ) {
    return {
      server,
      type: 'unknown',
      status: 'UNKNOWN',
      detail: 'Invalid or unsupported configuration',
    };
  }
  const found = checkCommand(command);
  return {
    server,
    type,
    status: found ? 'ACTIVE' : 'UNREACHABLE',
    detail: found ? 'Executable found (launcher only)' : 'Executable unavailable',
  };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readServers() {
  const config = JSON.parse(readFileSync(join(homedir(), '.claude.json'), 'utf8'));
  if (!isRecord(config) || (config.mcpServers !== undefined && !isRecord(config.mcpServers))) {
    throw new Error('Invalid MCP server map');
  }
  return config.mcpServers ?? {};
}

function printTable(results) {
  console.log(`\n MCP Server Health Check — ${results.length} servers from ~/.claude.json`);
  console.log('─'.repeat(90));
  console.log(' Server'.padEnd(26), 'Type'.padEnd(10), 'Status'.padEnd(14), 'Detail');
  console.log('─'.repeat(90));
  const counts = { ACTIVE: 0, UNREACHABLE: 0, UNKNOWN: 0 };
  const icons = { ACTIVE: '🟢', UNREACHABLE: '🔴', UNKNOWN: '⚪' };
  for (const r of results) {
    counts[r.status]++;
    console.log(
      ` ${icons[r.status]} ${displayName(r.server).padEnd(24)}`,
      r.type.padEnd(10),
      r.status.padEnd(14),
      r.detail,
    );
  }
  console.log('─'.repeat(90));
  console.log(
    ` ${counts.ACTIVE} ACTIVE  ${counts.UNREACHABLE} UNREACHABLE  ${counts.UNKNOWN} UNKNOWN`,
  );
}

let servers;
try {
  servers = readServers();
} catch {
  console.error('Cannot read valid MCP configuration from ~/.claude.json');
  process.exitCode = 1;
}
if (servers) {
  const entries = Object.entries(servers).sort(([a], [b]) => a.localeCompare(b));
  const results = await Promise.all(entries.map(([name, config]) => checkServer(name, config)));
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(results, null, 2));
  else printTable(results);
  process.exitCode = results.some((r) => r.status !== 'ACTIVE') ? 1 : 0;
}
