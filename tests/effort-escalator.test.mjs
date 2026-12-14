import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../bin/effort-escalator.py', import.meta.url));

function run(args, input = '', expected = 0) {
  const result = spawnSync('python3', ['-I', '-B', script, ...args], {
    encoding: 'utf8', input, timeout: 10000, env: { PATH: process.env.PATH },
  });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stderr.slice(0, 256));
  return result.stdout.trim();
}

const classify = text => JSON.parse(run(['classify', '--json', '--', text]));
const hook = payload => JSON.parse(run(['hook', '--json'], JSON.stringify(payload)));

test('a single maximum signal beats low keywords without losing the additive score', () => {
  const text = 'Rename the AUTH middleware, lint, format and sort imports. Auth.';
  assert.deepEqual(classify(text), {
    level: 'max', score: -1, text_length: text.length,
    matches: { max: ['auth'], low: ['rename', 'format', 'lint', 'sort imports'] },
  });
  assert.equal(run(['classify', 'debug', 'a typo']), 'max');
});

test('routine signals can neither escalate to max by addition nor lose to cosmetic work', () => {
  assert.equal(classify('implement feature and write tests').level, 'high');
  assert.equal(classify('rename, format, lint, implement a component').level, 'high');
  assert.equal(classify('add feature').level, 'high');
});

test('phrase separators and case preserve canonical evidence without matching fragments', () => {
  assert.deepEqual(classify('ROOT-CAUSE and race\t condition').matches.max, ['root cause', 'race condition']);
  assert.deepEqual(classify('multi file and cross-cutting').matches.max, ['multi-file', 'cross-cutting']);
  assert.deepEqual(classify('docs-only and version-bump').matches.low, ['docs only', 'version bump']);
  assert.deepEqual(classify('reformat an author, migrations, pre-auth, auth_token').matches, { low: ['reformat'] });
  assert.equal(classify('write me a poem about migrations of geese').level, 'medium');
});

test('neutral length promotion is strict and respects explicit low evidence', () => {
  assert.equal(classify('x'.repeat(1200)).level, 'medium');
  assert.equal(classify('x'.repeat(1201)).level, 'high');
  assert.equal(classify('rename ' + 'x'.repeat(1201)).level, 'low');
  assert.deepEqual(classify(''), { level: 'medium', score: 0, matches: {}, text_length: 0 });
});

test('hook extraction distinguishes actual work from incidental metadata', () => {
  assert.deepEqual(hook({ prompt: 'security', cwd: '/tmp/rename' }), classify('security'));
  assert.deepEqual(hook({ tool_input: { command: 'refactor payment', description: 'rename' } }), classify('refactor payment'));
  assert.equal(hook({ prompt: '  ', tool_input: { task: 'fix typos' } }).level, 'low');
  assert.deepEqual(hook({ cwd: '/tmp/auth', session_id: 'payment' }), classify(''));
  assert.equal(run(['hook'], 'rename this'), 'low');
  assert.deepEqual(hook('clarify docs-only'), classify('clarify docs-only'));
  assert.deepEqual(hook(['auth']), classify(''));
  assert.equal(run(['hook'], ''), 'medium');
});

test('malformed or excessive JSON nesting cannot block a hook', () => {
  assert.equal(run(['hook'], '{"prompt":"auth"'), 'max');
  assert.equal(run(['hook'], '['.repeat(3000) + ']'.repeat(3000)), 'medium');
  assert.equal(run(['hook'], '{"id":' + '2'.repeat(5000) + ', "prompt": "rename"}'), 'low');
});

test('levels, plain output and usage errors keep their CLI contract', () => {
  assert.equal(run(['levels']), 'low\nmedium\nhigh\nmax');
  assert.equal(run(['classify', 'update the changelog']), 'low');
  assert.equal(run(['classify'], '', 2), '');
});

test('every maximum keyword survives all pairs of lower-tier signals', () => {
  const result = spawnSync('python3', ['-I', '-B', '-c', `
import itertools, runpy, sys
module = runpy.run_path(sys.argv[1])
words = module["KEYWORDS"]
for high, low in itertools.product(words["high"], words["low"]):
    pair = f"{high} {low}"
    assert module["classify"](pair).level == "high", pair
    for maximum in words["max"]:
        text = f"{maximum} {pair}"
        assert module["classify"](text).level == "max", text
`, script], { encoding: 'utf8', timeout: 15000, env: { PATH: process.env.PATH } });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});
