import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const project = dirname(fileURLToPath(import.meta.url));
const cwd = mkdtempSync(join(tmpdir(), 'gateway consumer '));
const npm = (args, directory) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
  cwd: directory, encoding: 'utf8', timeout: 180000,
  env: { ...process.env, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' },
});

try {
  const [packed] = JSON.parse(npm(['pack', '--json', '--pack-destination', cwd], project));
  const files = new Set(packed.files.map(row => row.path));
  for (const path of ['dist/index.js', 'dist/index-builder.js', 'dist/measure.js', 'dist/search.js']) {
    assert.ok(files.has(path), path);
  }
  assert.ok([...files].every(path => !path.includes('.test.') && !path.startsWith('src/')));
  writeFileSync(join(cwd, 'package.json'), '{"private":true}');
  npm(['install', '--ignore-scripts', join(cwd, packed.filename)], cwd);
  const root = join(cwd, 'sample catalog');
  mkdirSync(join(root, 'rules'), { recursive: true });
  writeFileSync(join(root, 'rules', 'guide.md'), '---\nname: Guide\ndescription: 東京\n---\n# Guide\nOriginal body');
  const client = new Client({ name: 'gateway-package-check', version: '1' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(cwd, 'node_modules', 'skills-gateway-mcp', 'dist', 'index.js')],
    cwd, env: { SKILLS_GATEWAY_ROOT: root, SKILLS_GATEWAY_NO_CACHE: '1', SKILLS_GATEWAY_WATCH: '0' },
  });
  try {
    await client.connect(transport);
    assert.deepEqual((await client.listTools()).tools.map(tool => tool.name).sort(),
      ['find_rule', 'load_skill', 'search_skills']);
    for (const [name, args, expected] of [
      ['search_skills', { query: '東京' }, 'rules/guide.md'],
      ['load_skill', { name: 'rules/guide.md' }, 'Original body'],
      ['find_rule', { topic: 'guide' }, 'Original body'],
    ]) {
      const result = await client.callTool({ name, arguments: args });
      assert.ok(!result.isError && result.content.some(row => row.type === 'text' && row.text.includes(expected)), name);
    }
    console.log('Offline npm installation and all three stdio tools passed.');
  } finally {
    await client.close();
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
