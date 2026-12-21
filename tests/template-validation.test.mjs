import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { scanUtilities } from '../bin/validate-template-utils.mjs';

const sample = `/** @module sample */
/** @example value() */
export function value() { return 42; }`;
const colocated = `if (import.meta.vitest) {
  const { it } = import.meta.vitest;
  it('value', () => value());
}`;
const imports = `import test from 'node:test';
import { value as read } from '../template/utils/sample.ts';`;

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'templates-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'template/utils'), { recursive: true });
  mkdirSync(join(root, 'tests'));
  return async (source, suite = '', index = "export { value } from './sample.ts';") => {
    if (source) writeFileSync(join(root, 'template/utils/sample.ts'), source);
    writeFileSync(join(root, 'tests/sample.test.mjs'), suite);
    if (index !== null) writeFileSync(join(root, 'template/utils/index.ts'), index);
    const result = await scanUtilities(root);
    return result.violations.map(v => v.id).sort();
  };
}

test('source checkout has real utilities and no convention errors', async () => {
  const result = await scanUtilities(join(import.meta.dirname, '..'));
  assert.ok(result.files.includes('mcp-error-response.ts'));
  assert.deepEqual(result.violations.filter(v => v.level === 'error'), []);
});

test('recognize direct standalone calls and guarded Vitest without executing either', async t => {
  const scan = fixture(t);
  assert.deepEqual(await scan(sample, imports + "\ntest('ok', () => { read(); throw Error(); });"), []);
  assert.deepEqual(await scan(sample + '\n' + colocated), []);
  for (const fake of ["// test('ok', () => read())", "test('empty', () => 1)", "test.skip('skipped', () => read())"]) {
    assert.deepEqual(await scan(sample + '\n// import.meta.vitest', imports + '\n' + fake), ['V1']);
  }
  assert.deepEqual(await scan(sample + '\nif (import.meta.vitest) {}'), ['V1']);
});

test('check declarations and runtime nodes without matching prose', async t => {
  const scan = fixture(t);
  const valid = sample + '\n' + colocated;
  assert.deepEqual(await scan(valid + '\n// throw new Error(); require("x"); process.env.X'), []);
  assert.deepEqual(await scan(valid + '\nexport const other = 1;'), ['V4', 'V9']);
  assert.deepEqual(await scan(valid + '\nimport {\n x\n} from "external";'), ['V2']);
  assert.deepEqual(await scan(valid + '\nexport { x } from "external";'), ['V2']);
  assert.deepEqual(await scan(valid + '\nvoid import("external");'), ['V2']);
  assert.deepEqual(await scan(valid + '\nprocess.env.X; process["env"].Y;'), ['V5', 'V5']);
  assert.deepEqual(await scan(valid + '\nrequire("x"); throw new Error("bad"); export default value;'), ['V6', 'V7', 'V8']);
  assert.deepEqual(await scan(valid.replace('/** @module sample */', '// @module sample')), ['V3']);
});

test('empty and malformed sources cannot pass', async t => {
  const scan = fixture(t);
  await assert.rejects(scan(''), /No utility files/);
  await assert.rejects(scan('export const ='), /sample.ts/);
});

test('validator rejects unrecognized CLI switches', async () => {
  const { spawnSync } = await import('node:child_process');
  const result = spawnSync(process.execPath, [join(import.meta.dirname, '../bin/validate-template-utils.mjs'), '--ic'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Expected only --ci/);
});

test('the entry point preserves each runtime export by identity', async () => {
  const { files } = await scanUtilities(join(import.meta.dirname, '..'));
  const api = await import('../template/utils/index.ts');
  const names = [];
  for (const file of files) {
    const utility = await import('../template/utils/' + file);
    for (const [name, binding] of Object.entries(utility)) {
      names.push(name);
      assert.equal(api[name], binding, file + ' exports ' + name);
    }
  }
  assert.deepEqual(Object.keys(api).sort(), names.sort());
  const registry = api.createProviderRegistry();
  assert.equal(typeof registry.invalidate, 'function');
});

test('validate explicit exports without evaluating utility or entry point code', async t => {
  const scan = fixture(t);
  const source = sample + '\n' + colocated + '\nexport interface Options {}\nthrow 42;';
  const correct = "export { value, type Options } from './sample.ts';";
  assert.deepEqual(await scan(source, '', correct), []);
  for (const index of [
    '', "export * from './sample.ts';", correct.replace('type ', ''),
    correct.replace('value', 'value as other'), correct.replace('sample', 'other'),
    correct.replace('value', 'type value'), correct + '\nthrow 42;',
    correct + "\nexport { unknown } from './sample.ts';",
  ]) {
    assert.ok((await scan(source, '', index)).includes('V9'), index);
  }
  assert.deepEqual(await fixture(t)(source, '', null), ['V9']);
});
