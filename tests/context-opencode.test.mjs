import assert from 'node:assert/strict';
import test from 'node:test';
import { contextEvidenceHooks } from '../control-plane/context-opencode.mjs';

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
