#!/usr/bin/env node
// Inventory declarations against user-level registrations only. No runtime permission or connectivity checks.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

function userServers() {
  const mapping = value => value && typeof value === 'object' && !Array.isArray(value);
  let config;
  try {
    config = JSON.parse(readFileSync(join(homedir(), '.claude.json'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  if (!mapping(config) || ('mcpServers' in config && !mapping(config.mcpServers))) throw new Error();
  return Object.keys(config.mcpServers ?? {});
}

function inventory(profiles, names) {
  const rows = [];
  if (!profiles.length) throw new Error();
  for (const [stem, profile] of profiles) {
    if (!profile || profile.invalidServer || profile.invalidTools) throw new Error();
    const refs = new Set();
    for (const tool of profile.tools ?? []) {
      if (tool === 'mcp__*') refs.add('*');
      else {
        const match = /^mcp__([a-zA-Z0-9_-]+?)__.+$/.exec(tool);
        if (match) refs.add(match[1]);
        else if (tool.startsWith('mcp__')) throw new Error();
      }
    }
    for (const name of [...profile.references, ...profile.inline]) refs.add(name);
    for (const ref of refs) {
      const inline = profile.inline.includes(ref);
      const exact = inline || names.includes(ref);
      const matched = exact ? [ref] : names.filter(name => name.startsWith(ref) || ref.startsWith(name));
      const status = ref === '*' ? 'WILDCARD' : inline ? 'INLINE' : exact ? 'MATCH'
        : matched.length > 1 ? 'AMBIGUOUS' : matched.length ? 'MISMATCH' : 'MISSING';
      rows.push({
        agent: profile.name || stem, file: stem + '.md', mcpRef: ref === '*' ? 'mcp__*' : 'mcp__' + ref + '__*',
        resolvedServer: matched.join(', ') || '-', status,
      });
    }
  }
  return rows;
}

function main(args) {
  if (args.length > 1 || (args.length && args[0] !== '--json')) throw new Error();
  const profiles = JSON.parse(execFileSync('python3', ['-B', 'lib/agent_metadata.py'], {
    cwd: import.meta.dirname, encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }));
  const rows = inventory(profiles, userServers());
  if (args.length) process.stdout.write(JSON.stringify(rows, null, 2) + '\n');
  else {
    console.log('Agent declarations and user registrations (' + profiles.length + ' profiles, ' + rows.length + ' references)');
    const safe = value => value.replace(/[\x00-\x1f\x7f-\x9f]/g, '?');
    console.log('Agent\tMCP Ref\tResolved Server\tStatus');
    for (const row of rows) console.log([row.agent, row.mcpRef, row.resolvedServer, row.status].map(safe).join('\t'));
    console.log(['MATCH', 'INLINE', 'WILDCARD', 'MISMATCH', 'MISSING', 'AMBIGUOUS']
      .map(status => rows.filter(row => row.status === status).length + ' ' + status).join('  '));
  }
  if (rows.some(row => !['MATCH', 'INLINE', 'WILDCARD'].includes(row.status))) process.exitCode = 1;
}

if (import.meta.main) {
  try { main(process.argv.slice(2)); }
  catch {
    console.error('Cannot map agents. Check profiles, Python 3 with PyYAML, user configuration and the optional --json flag.');
    process.exitCode = 1;
  }
}
