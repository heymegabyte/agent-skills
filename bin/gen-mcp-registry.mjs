#!/usr/bin/env node
/** Generate the fleet inventory from static server sources. Use --check for read-only verification. */
import { randomUUID } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkEvals, discoverServers } from './audit-mcp-fleet.mjs';
import { inspectServer } from './lib/mcp-tool-surface.mjs';

const marker = '<!-- generated:mcp-catalog -->';
const bearerSetup = new Map([
  ['github-mcp', 'For `https://api.github.com`, use a [fine-grained access token](https://docs.github.com/en/rest/authentication/authenticating-to-the-rest-api) limited to the required repositories and permissions.'],
  ['openai-mcp', 'For `https://api.openai.com`, use an authorized [project API key](https://developers.openai.com/api/reference/overview). Model requests can incur charges. Use JSON responses and disable streaming.'],
  ['posthog-mcp', 'Use a scoped [personal API key](https://posthog.com/docs/api) for private endpoints. For EU Cloud set `POSTHOG_HOST` to `https://eu.posthog.com`. Only configure trusted HTTPS instance origins.'],
  ['resend-mcp', 'For `https://api.resend.com`, use a [sending-only key](https://resend.com/docs/dashboard/api-keys/introduction) restricted to the intended domain for email delivery. Other operations may require broader permissions.'],
  ['square-mcp', 'This server targets production at `https://connect.squareup.com`. Use an authorized [production access token](https://developer.squareup.com/docs/build-basics/access-tokens). A Sandbox token cannot switch the destination.'],
  ['stripe-mcp', 'For `https://api.stripe.com`, start with a [restricted test key](https://docs.stripe.com/keys). Verify the account and mode before any write.'],
]);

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
  if (bearerSetup.has(server)) {
    lines.push('## Provider access', '',
      '- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.',
      '- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.',
      '- ' + bearerSetup.get(server),
      '- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.', '');
  }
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

function regular(path, optional = false) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info && optional) return undefined;
  if (!info?.isFile()) throw new Error('Expected a regular file: ' + path);
  return info;
}

function checkSources(dir) {
  const pkg = join(dir, 'mcp-server');
  const src = join(pkg, 'src');
  for (const path of [pkg, src]) {
    if (!lstatSync(path).isDirectory()) throw new Error('Expected a directory: ' + path);
  }
  regular(join(src, 'index.ts'));
  regular(join(src, 'tools.ts'), true);
  regular(join(dir, '.mcp-prune-rules.json'), true);
}

function generatedGuide(text, server) {
  const [title, blank, tag] = text.split(/\r?\n/, 3);
  if (blank !== '') return false;
  if (title === '# ' + server && tag === marker) return true;
  return title === '# ' + server + ' MCP Server' &&
    tag === 'Auto-generated from OpenAPI spec by `forge-skill-from-openapi --target=mcp-server`.';
}

function publish(changes) {
  // Prepare every file before replacing any destination. The registry is last.
  const pending = new Map();
  try {
    for (const [path, data] of changes) {
      const mode = regular(path, true)?.mode;
      const temp = path + '.' + randomUUID();
      const fd = openSync(temp, 'wx', mode === undefined ? 0o644 : mode & 0o777);
      pending.set(temp, path);
      try {
        writeFileSync(fd, data);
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

async function main() {
  const { values } = parseArgs({ options: { check: { type: 'boolean' }, guides: { type: 'boolean' }, root: { type: 'string' } } });
  const root = resolve(values.root ?? join(import.meta.dirname, '..'));
  const fleet = join(root, 'mcp-servers');
  const outputs = new Map();
  const names = await discoverServers(fleet);
  const evals = await checkEvals(fleet, names);
  const invalid = evals.findings.find(item => item.kind !== 'low-eval-coverage');
  if (invalid) throw new Error(invalid.server + ': ' + invalid.detail);
  const servers = names.map(name => {
    const dir = join(fleet, name);
    checkSources(dir);
    const report = inspectServer(dir);
    if (report.violations.length) throw new Error(name + ' failed inspection. Run the tool validator for details.');
    const base = name.replace(/-hardened-mcp$/, '-mcp');
    const hardened = base !== name;
    if ((values.guides || values.check) && (hardened || names.includes(name.replace(/-mcp$/, '-hardened-mcp')))) {
      const path = join(dir, 'mcp-server/README.md');
      const prior = regular(path, true) ? readFileSync(path, 'utf8') : null;
      if (prior !== null && !generatedGuide(prior, name)) {
        throw new Error('Preserve hand-written guide ' + relative(root, path));
      }
      outputs.set(path, guide(report, regular(join(dir, 'mcp-server/package-lock.json'), true)));
    }
    return {
      name, variant: hardened ? 'hardened' : 'base',
      canonical: hardened || !names.includes(name.replace(/-mcp$/, '-hardened-mcp')),
      supersedes: hardened && names.includes(base) ? base : null,
      mainEntry: 'mcp-server/src/index.ts',
      evals: evals.suites[name],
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
  const guides = outputs.size;
  // An isolated fleet (--root elsewhere) has no checkout metadata or architecture map.
  let map;
  if ((values.guides || values.check) && root === resolve(import.meta.dirname, '..')) {
    const { architectureMap } = await import('./gen-architecture-map.mjs');
    map = architectureMap(registry);
    if (map.previous !== null && !map.previous.startsWith(map.prefix)) {
      throw new Error('Review changes outside the MCP table in docs/ARCHITECTURE.md before regenerating the architecture map.');
    }
    outputs.set(map.path, map.content);
  }
  outputs.set(join(fleet, '_registry.json'), JSON.stringify(registry, null, 2) + '\n');
  const stale = [...outputs].filter(([p, data]) => !regular(p, true) || readFileSync(p, 'utf8') !== data);
  if (values.check && stale.length) throw new Error('Stale MCP inventory: ' + stale.map(([p]) => relative(root, p)).join(', '));
  if (!values.check) {
    if (map && map.previous === null) mkdirSync(map.docs, { recursive: true });
    publish(stale);
  }
  console.log(servers.length + ' servers, ' + registry.toolCount + ' listed tools, ' + guides + ' guides, ' + stale.length + ' files updated');
}

try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
