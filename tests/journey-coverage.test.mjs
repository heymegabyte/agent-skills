import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../07-quality-and-verification/e2e-accumulation.md', import.meta.url), 'utf8');
const code = guide.split('```js\n')[1]?.split('\n```')[0];
assert.ok(code, 'missing executable contract');
const api = await import('data:text/javascript,' + encodeURIComponent(code));

function run(patch = {}) {
  return { title: 'save', parent: { project: () => ({ name: 'desktop' }) },
    expectedStatus: 'passed', outcome: () => 'expected', results: [{ status: 'passed' }], ...patch };
}
test('enforce exactly one observed clean pass for each independent plan entry', () => {
  const plan = [['desktop', 'save']];
  assert.doesNotThrow(() => api.verify(plan, [run()]));
  for (const cases of [[], [run(), run()], [run({ title: 'other' })],
    [run({ expectedStatus: 'failed' })], [run({ outcome: () => 'skipped' })],
    [run({ results: [] })], [run({ results: [{ status: 'interrupted' }] })],
    [run({ results: [{ status: 'failed' }, { status: 'passed' }], outcome: () => 'flaky' })]]) {
    assert.throws(() => api.verify(plan, cases));
  }
  assert.throws(() => api.verify([], [run()]));
  assert.throws(() => api.verify([...plan, ...plan], [run()]));
  assert.throws(() => api.verify([['desktop', 'save'], ['mobile', 'save']], [run()]));
});

test('reporter never promotes a failed run or accepts absent tests', () => {
  const reporter = new api.default();
  reporter.onBegin({}, { allTests: () => [] });
  assert.equal(reporter.onEnd({ status: 'passed' }).status, 'failed');
  assert.notEqual(reporter.onEnd({ status: 'failed' })?.status, 'passed');
});
