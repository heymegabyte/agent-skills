import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import adapter, { contextEvidenceHooks } from '../control-plane/context-opencode.mjs';

test('Context Mode leaves Bash presentation to RTK and preserves its before hook', async () => {
  const deny = async () => { throw new Error('denied'); };
  const hooks = contextEvidenceHooks({
    tool: { ctx_search: {}, ctx_execute: {}, ctx_batch: {}, ctx_purge: {} },
    'tool.execute.before': deny,
    'tool.execute.after': async (_input, output) => { output.output = 'context preview'; },
  });
  assert.deepEqual(Object.keys(hooks.tool), ['ctx_search']);
  await assert.rejects(hooks['tool.execute.before'](), /denied/);
  const result = { output: 'raw diagnostic', metadata: { exit: 1 } };
  await hooks['tool.execute.after']({ tool: 'bash' }, result);
  assert.deepEqual(result, { output: 'raw diagnostic', metadata: { exit: 1 } });
  await hooks['tool.execute.after']({ tool: 'read' }, result);
  assert.equal(result.output, 'context preview');
});

test('OpenCode loads the configured evidence module and keeps the five approved tools', async t => {
  const key = 'EMDASH_CONTEXT_OPENCODE_PLUGIN';
  const prior = process.env[key];
  const dir = mkdtempSync(join(tmpdir(), 'context #'));
  t.after(() => {
    if (prior === undefined) delete process.env[key];
    else process.env[key] = prior;
    rmSync(dir, { recursive: true, force: true });
  });
  delete process.env[key];
  assert.deepEqual(await adapter.server(), {});
  process.env[key] = 'relative.mjs';
  assert.deepEqual(await adapter.server(), {});
  const tools = ['ctx_index', 'ctx_search', 'ctx_resume', 'ctx_stats', 'ctx_doctor'];
  const tool = Object.fromEntries([...tools, 'ctx_execute', 'ctx_purge'].map(name => [name, { name }]));
  const input = { tool, event: () => 'preserved' };
  const options = { 'tool.execute.after': async (_, out) => { out.output = 'changed'; } };
  for (const declaration of ['export { server };', 'export default { server };']) {
    const file = join(dir, declaration.includes('default') ? 'default.mjs' : 'named.mjs');
    writeFileSync(file, 'async function server(input, options) { return { ...input, ...options }; }\n' + declaration);
    process.env[key] = file;
    const hooks = await adapter.server(input, options);
    assert.deepEqual(Object.keys(hooks.tool), tools);
    assert.equal(hooks.event, input.event);
    const out = { output: 'original' };
    await hooks['tool.execute.after']({ tool: 'bash' }, out);
    assert.equal(out.output, 'original');
    await hooks['tool.execute.after']({ tool: 'read' }, out);
    assert.equal(out.output, 'changed');
  }

  const invalid = join(dir, 'invalid.mjs');
  writeFileSync(invalid, 'export const server = false; export default { server() { return {}; } };');
  process.env[key] = invalid;
  await assert.rejects(adapter.server(input, options), /requires a server hook/);
});
