#!/usr/bin/env node
/**
 * run-golden-evals.mjs — execute all three gateway suites against the
 * real server over stdio. No network, no mocks: the gateway is pure-local.
 *
 * Usage:
 *   node run-golden-evals.mjs [--root=<plugin-root>] [--json]
 *
 * Exit codes: 0 all pass · 1 a test failed · 2 harness error.
 *
 * @module
 */
import { check, validateSuites } from './golden-scorer.mjs';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(
  process.argv.find((a) => a.startsWith('--root='))?.slice('--root='.length) ??
    join(HERE, '..', '..', '..'),
);
const JSON_OUT = process.argv.includes('--json');
const SUITES = [
  'skills-gateway-golden.json',
  'skills-gateway-retrieval.json',
  'skills-gateway-budget.json',
];

async function run(client, transport, tests) {
  try {
    await client.connect(transport);
    const { tools, nextCursor } = await client.listTools();
    if (nextCursor) throw new Error('unexpected paginated gateway listing');
    const results = [];
    for (const test of tests) {
      let failures;
      try {
        const result = test.tool === '__meta_list_tools' ? undefined
          : await client.callTool({ name: test.tool, arguments: test.input });
        const full = test.scoring === 'section-budget'
          ? await client.callTool({ name: 'load_skill', arguments: { name: test.input.name } })
          : undefined;
        failures = check(test, result, { tools, full });
      } catch (err) {
        failures = [`threw: ${String(err)}`];
      }
      results.push({ id: test.id, ok: failures.length === 0, failures });
    }
    return results;
  } finally {
    await client.close();
  }
}

async function main() {
  const tests = validateSuites(SUITES.map(file => JSON.parse(readFileSync(join(HERE, file), 'utf8'))));
  const require = createRequire(new URL('../mcp-server/package.json', import.meta.url));
  const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(HERE, '..', 'mcp-server', 'dist', 'index.js')],
    env: { SKILLS_GATEWAY_ROOT: ROOT },
  });
  const client = new Client({ name: 'skills-gateway-evals', version: '1.0.0' }, { capabilities: {} });
  const results = await run(client, transport, tests);
  const passed = results.filter((r) => r.ok).length;
  if (JSON_OUT) {
    process.stdout.write(`${JSON.stringify({ suites: SUITES.length, passed, total: results.length, results }, null, 2)}\n`);
  } else {
    for (const r of results) {
      process.stdout.write(`${r.ok ? '✓' : '✗'} ${r.id}${r.ok ? '' : ` — ${r.failures.join('; ')}`}\n`);
    }
    process.stdout.write(`\n${passed}/${results.length} passed\n`);
  }
  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch((err) => {
  process.stderr.write(`harness error: ${String(err)}\n`);
  process.exitCode = 2;
});
