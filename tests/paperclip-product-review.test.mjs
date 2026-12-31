import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { discoverSkills } from '../bin/lib/skill-catalog.mjs';
import { projectProductInstructions } from '../bin/lib/product-instructions.mjs';

const root = new URL('../', import.meta.url);
const path = 'policies/paperclip-theme-tools-product-review.md';
const read = (file) => readFileSync(new URL(file, root), 'utf8');

test('The optional company review matches the approved bytes and shared role guidance', () => {
  const review = read(path);
  const common = read('policies/shared-product.md').trimEnd();
  assert.equal(
    createHash('sha256').update(review).digest('hex'),
    '6438f4950f863617abb513ae75d0e82e324b8d18ebdd481079d1c25d84a65eed',
  );
  assert.ok(review.startsWith('---\nname: theme-tools-product-review\n'));
  assert.ok(
    review.includes('/blob/5493e573e85638b4a234947c813088420a178436/policies/shared-product.md'),
  );
  assert.equal(review.split(common).length, 2);
  assert.equal(review.split('swarml-shared-product.v1 ').length, 3);
  assert.doesNotMatch(review, /swarml-(?:ceo-maturity|product-role)/);
  for (const role of ['ceo', 'engineer']) {
    assert.throws(() => projectProductInstructions(review, role), /Review the current/);
    const entry = projectProductInstructions('Original instructions', role);
    assert.equal(entry.split(common).length, 2);
    assert.ok(!entry.includes('theme-tools-product-review'));
  }
});

test('Package the checklist for manual review without making it a global skill', () => {
  for (const files of [
    JSON.parse(read('package.json')).files,
    JSON.parse(read('jsr.json')).publish.include,
  ]) {
    assert.equal(files.filter((item) => item === path).length, 1);
  }
  const catalog = discoverSkills(fileURLToPath(root));
  assert.ok(catalog.some((entry) => entry.dir === 'paperclip-operations'));
  for (const entry of catalog) {
    assert.notEqual(entry.name, 'theme-tools-product-review');
    assert.ok(![entry.path, ...entry.referencePaths, ...entry.assetPaths].includes(path));
  }
});

const policies = [
  'policies/operational-prompt-hydration.md',
  'policies/shared-product.md',
  'policies/ceo-maturity.md',
  path,
];

function workspace(t) {
  const directory = mkdtempSync(join(tmpdir(), 'company-review-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('A fresh composite install renders both roles, repeats safely and refuses local drift', async (t) => {
  const directory = workspace(t);
  const install = () =>
    spawnSync(
      'python3',
      ['-I', fileURLToPath(new URL('../.github/install-skills.py', import.meta.url))],
      {
        cwd: directory,
        env: {
          ...process.env,
          GITHUB_WORKSPACE: directory,
          INSTALL_TOOL: 'all',
          INSTALL_TARGET: 'catalog',
        },
        encoding: 'utf8',
      },
    );
  writeFileSync(join(directory, 'AGENTS.md'), 'Owner instructions\n');
  const first = install();
  assert.equal(first.status, 0, first.stderr);
  const catalog = join(directory, 'catalog');
  for (const file of policies) assert.equal(readFileSync(join(catalog, file), 'utf8'), read(file));
  const renderer = await import(
    pathToFileURL(join(catalog, 'bin/lib/product-instructions.mjs')).href
  );
  for (const role of ['ceo', 'engineer']) {
    assert.equal(
      renderer.projectProductInstructions('Owner', role),
      projectProductInstructions('Owner', role),
    );
  }
  const again = install();
  assert.equal(again.status, 0, again.stderr);
  const changed = join(catalog, path);
  writeFileSync(changed, 'Private edits\n');
  const conflict = install();
  assert.notEqual(conflict.status, 0);
  assert.match(conflict.stderr, /Destination already contains different files/);
  assert.equal(readFileSync(changed, 'utf8'), 'Private edits\n');
  assert.equal(readFileSync(join(directory, 'AGENTS.md'), 'utf8'), 'Owner instructions\n');
});

test('Only named regular policies are staged, even if a link resolves in the source', (t) => {
  const directory = workspace(t);
  const source = join(directory, 'source');
  const target = join(directory, 'target');
  for (const dir of [source, target]) mkdirSync(dir);
  for (const file of policies) cpSync(new URL('../' + file, import.meta.url), join(source, file));
  writeFileSync(join(source, 'policies/other.md'), 'Separate policy');
  const probe = () =>
    spawnSync(
      'python3',
      [
        '-I',
        '-c',
        [
          'from pathlib import Path',
          'import runpy,sys',
          "stage = runpy.run_path(sys.argv[1])['stage_catalog']",
          "stage.__globals__['SOURCE'] = Path(sys.argv[2])",
          "stage(Path(sys.argv[3]),['policies'])",
        ].join('\n'),
        fileURLToPath(new URL('../.github/install-skills.py', import.meta.url)),
        source,
        target,
      ],
      { encoding: 'utf8', cwd: directory },
    );
  const first = probe();
  assert.equal(first.status, 0, first.stderr);
  assert.throws(() => readFileSync(join(target, 'policies/other.md')), { code: 'ENOENT' });
  rmSync(join(source, path));
  for (const linked of [false, true]) {
    rmSync(join(target, 'policies'), { recursive: true, force: true });
    if (linked) symlinkSync('shared-product.md', join(source, path));
    const invalid = probe();
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /Missing or linked policy/);
  }
});
