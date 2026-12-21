#!/usr/bin/env node
/** Generate the fleet inventory from static server sources. Use --check for read-only verification. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { inspectServer } from './lib/mcp-tool-surface.mjs';

const marker = '<!-- generated:mcp-catalog -->';
function guide(report, locked) {
  const { server, tools, disabled, policy, notices } = report;
  const lines = [
    '# ' + server, '', marker, '',
    'The checked-in stdio server advertises the following tools in this order.',
    'The [source](src/index.ts) determines availability. This list does not establish a live provider connection.', '',
  ];
  if (policy) lines.push('The names match the [local pruning policy](../.mcp-prune-rules.json).', '');
  if (disabled.length) lines.push('The source retains ' + disabled.length + ' disabled branches for reversible pruning. They are excluded below.', '');
  if (notices.length) lines.push('These legacy identifiers include slashes. Check [client naming support](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#tool-names) before use.', '');
  const install = locked ? 'ci' : 'install';
  lines.push('## Build and connect', '',
    'In this directory run `npm ' + install + ' --ignore-scripts` and `npm run build`.',
    'Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.',
    'Review the provider configuration in [the entry point](src/index.ts) before connecting.', '');
  if (!server.endsWith('-hardened-mcp')) {
    lines.push('## Legacy client migration', '',
      'Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.',
      'Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.',
      'Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.',
      'The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.', '');
  }
  if (server.startsWith('twilio-')) {
    lines.push('## Twilio authentication', '',
      'Supply `TWILIO_API_KEY_SID` and `TWILIO_API_KEY_SECRET` together via the parent process for [HTTP Basic](https://www.twilio.com/docs/usage/requests-to-twilio).',
      'For [OAuth](https://www.twilio.com/docs/iam/oauth-apps/overview), omit both key variables and supply `TWILIO_ACCESS_TOKEN`. Legacy `API_KEY` accepts a bearer access token only.',
      'A partial pair fails before fetch. Keep secrets out of registration files and replace both values together when rotating keys.', '');
  }
  if (server.startsWith('posthog-')) {
    lines.push('Set `POSTHOG_HOST` to your [instance origin](https://posthog.com/docs/api). The default is `https://us.posthog.com`.',
      server.includes('-hardened-') ? 'Configure `POSTHOG_PROJECT_ID` and `POSTHOG_ENVIRONMENT_ID` for your instance.' :
        'Supply the project or environment ID requested by each tool.', '');
  }
  if (server.startsWith('openai-')) {
    lines.push('For `createFile`, pass `body.file.filename`, `body.file.base64` and `body.purpose`. The server builds the multipart upload in memory.', '');
  }
  if (server.startsWith('resend-')) {
    lines.push('Pass an array in `body` for `post-emails-batch` and `patch-contacts-contact-id-topics`.',
      'For `patch-emails-email-id`, supply `email_id` and `scheduled_at` as separate arguments.', '');
  }
  lines.push('## Tools (' + tools.length + ')', '');
  for (const { name, description } of tools) {
    const summary = description.replace(/<[^>]+>/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ').trim();
    lines.push('- `' + name + '` — ' + (summary.length > 220 ? summary.slice(0, 217).trimEnd() + '…' : summary));
  }
  lines.push('', '## Local verification', '',
    'From the repository root run `node bin/validate-mcp-tools.mjs --server=' + server + '` after installing the root development dependencies.',
    'Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.', '');
  return lines.join('\n');
}

function main() {
  const { values } = parseArgs({ options: { check: { type: 'boolean' }, guides: { type: 'boolean' }, root: { type: 'string' } } });
  const root = resolve(values.root ?? join(import.meta.dirname, '..'));
  const fleet = join(root, 'mcp-servers');
  const outputs = new Map();
  const names = readdirSync(fleet, { withFileTypes: true }).filter(d => d.isDirectory() && d.name.endsWith('-mcp')).map(d => d.name).sort();
  if (!names.length) throw new Error('No MCP servers found');
  const servers = names.map(name => {
    const dir = join(fleet, name);
    const report = inspectServer(dir);
    if (report.violations.length) throw new Error(name + ' failed inspection. Run the tool validator for details.');
    const base = name.replace(/-hardened-mcp$/, '-mcp');
    const hardened = base !== name;
    const evalDir = join(dir, 'evals');
    if ((values.guides || values.check) && (hardened || names.includes(name.replace(/-mcp$/, '-hardened-mcp')))) {
      const path = join(dir, 'mcp-server/README.md');
      const prior = existsSync(path) ? readFileSync(path, 'utf8') : '';
      if (prior && !prior.includes(marker) && !prior.includes('Auto-generated from OpenAPI spec')) {
        throw new Error('Preserve hand-written guide ' + relative(root, path));
      }
      outputs.set(path, guide(report, existsSync(join(dir, 'mcp-server/package-lock.json'))));
    }
    return {
      name, variant: hardened ? 'hardened' : 'base',
      canonical: hardened || !names.includes(name.replace(/-mcp$/, '-hardened-mcp')),
      supersedes: hardened && names.includes(base) ? base : null,
      mainEntry: 'mcp-server/src/index.ts',
      evals: existsSync(evalDir) ? readdirSync(evalDir).filter(f => f.endsWith('.json')).length : 0,
      toolCount: report.tools.length, toolNamesSha256: report.digest,
      disabledHandlers: report.disabled.length, legacyNames: report.notices.length,
    };
  });
  for (const server of servers) {
    if (!server.supersedes) continue;
    if (servers.find(s => s.name === server.supersedes).toolNamesSha256 !== server.toolNamesSha256) {
      throw new Error(server.name + ' differs from the ordered base tool names');
    }
  }
  const registry = {
    _comment: 'Generated by bin/gen-mcp-registry.mjs. Digests cover the ordered JSON array of tool names. Only paired base variants have a hardened successor.',
    generatedFrom: 'mcp-servers/', count: servers.length, toolCount: servers.reduce((sum, s) => sum + s.toolCount, 0), servers,
  };
  outputs.set(join(fleet, '_registry.json'), JSON.stringify(registry, null, 2) + '\n');
  const stale = [...outputs].filter(([p, data]) => !existsSync(p) || readFileSync(p, 'utf8') !== data);
  if (values.check && stale.length) throw new Error('Stale MCP inventory: ' + stale.map(([p]) => relative(root, p)).join(', '));
  for (const [path, data] of stale) writeFileSync(path, data);
  console.log(servers.length + ' servers, ' + registry.toolCount + ' listed tools, ' + (outputs.size - 1) + ' guides, ' + stale.length + ' files updated');
}

try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
