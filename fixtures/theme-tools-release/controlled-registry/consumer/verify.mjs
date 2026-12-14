import assert from 'node:assert/strict';
import { describeConsumer } from '@theme.tools/prompt-hydration-probe';

const result = describeConsumer('  Agent-Skills  ');
assert.deepEqual(result, {
  name: '@theme.tools/prompt-hydration-probe',
  version: '1.0.1',
  consumer: 'agent-skills',
});
console.log(JSON.stringify({ behavior: 'verified', ...result }));
