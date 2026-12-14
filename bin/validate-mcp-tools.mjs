#!/usr/bin/env node
/** Check local MCP manifests and dispatch without running the servers. */
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { inspectServer } from './lib/mcp-tool-surface.mjs';

function main() {
  const { values } = parseArgs({ options: {
    ci: { type: 'boolean' }, root: { type: 'string' }, server: { type: 'string' },
  } });
  if (values.server === '' || values.root === '') throw new Error('Empty server or root');
  const base = join(resolve(values.root ?? join(import.meta.dirname, '..')), 'mcp-servers');
  const servers = readdirSync(base, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.endsWith('-mcp'))
    .map(d => d.name)
    .filter(name => !values.server || [values.server, values.server + '-mcp'].includes(name)).sort();
  if (!servers.length) throw new Error('No matching MCP server directories');
  const emit = data => {
    if (values.ci) console.log(JSON.stringify({ ts: new Date().toISOString(), ...data }));
  };
  const summary = { event: 'summary', servers: servers.length, clean: 0, skipped: 0, tools: 0, disabled: 0, violations: 0, notices: 0 };
  for (const server of servers) {
    const report = inspectServer(join(base, server));
    const { tools, disabled, violations, notices } = report;
    summary.tools += tools.length;
    summary.disabled += disabled.length;
    summary.violations += violations.length;
    summary.notices += notices.length;
    if (!violations.length) summary.clean++;
    emit({ event: 'server-result', server, skipped: false, tools: tools.length, disabled: disabled.length, notices, violations });
    for (const violation of violations) emit({ event: 'violation', server, ...violation });
    if (!values.ci) {
      console.error(server + ' — ' + tools.length + ' listed, ' + disabled.length + ' disabled, ' + notices.length + ' name notices');
      for (const v of violations) console.error('  [' + v.kind + '] ' + v.tool + ' — ' + v.detail);
    }
  }
  const exit = summary.violations ? 1 : 0;
  emit({ ...summary, exit });
  console.error((exit ? 'FAIL' : 'PASS') + '  ' + servers.length + ' servers, ' + summary.tools + ' listed, ' +
    summary.disabled + ' disabled, ' + summary.notices + ' name notices, ' + summary.violations + ' violations');
  return exit;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error.message);
  console.error('Usage: node bin/validate-mcp-tools.mjs [--ci] [--server=NAME] [--root=DIR]');
  process.exitCode = 2;
}
