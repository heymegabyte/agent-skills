import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'counts "test" '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, text = '') => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  for (const file of ['check-doc-counts.sh', 'check-doc-counts.mjs', 'lib/emit-json.sh']) {
    const source = new URL('../bin/' + file, import.meta.url);
    if (existsSync(source)) {
      put('bin/' + file);
      copyFileSync(source, join(root, 'bin', file));
    }
  }
  const totals =
    '2 categories, 1 reference docs, 1 agents, 1 doctrinal rules, 1 slash commands, 1 templates';
  const readme = [
    totals,
    'The full 1 docs. 2 platform variants. Spawn 4 agents.',
    '| # | Category | Docs | What It Handles |',
    '|--:|---|:---:|---|',
    '| 01 | One | 1 | first |',
    '| 22 | Two | — | second |',
  ].join('\n');
  put('README.md', readme);
  for (const name of [
    'AGENTS.md',
    'llms.txt',
    'CODEX.md',
    'GEMINI.md',
    'AMP.md',
    'QODO.MD',
    'replit.md',
  ])
    put(name, totals);
  put('CLAUDE.md', '**Skills 2** · **Agents 1**');
  put('rules/website-completeness-checklist.md', '# Checklist (2 — none optional)\n1. One\n2. Two');
  for (const name of [
    '01-one/SKILL.md',
    '01-one/a\nb.md',
    '01-one/sub/nested.md',
    '22-two/SKILL.md',
    'agents/foo.md',
    'commands/tool.md',
    'templates/sub/script.sh',
  ])
    put(name);
  put(
    'platforms.json',
    JSON.stringify({
      variants: [
        { id: 'a', tool: 'Agent', path: 'AGENTS.md' },
        { id: 'b', tool: 'Skill', path: '01-one/' },
      ],
    }),
  );
  for (const args of [
    ['init', '-q'],
    ['add', '.'],
  ])
    execFileSync('git', args, { cwd: root });
  const run = (...args) =>
    spawnSync('bash', [join(root, 'bin/check-doc-counts.sh'), ...args], {
      cwd: tmpdir(),
      encoding: 'utf8',
    });
  return { root, put, run, totals, readme };
}

test('compact manifest, newline file names, nested references, and untracked notes', (t) => {
  const { put, run } = fixture(t);
  put('01-one/notes.md');
  put('agents/new.md');
  put('99-temp/SKILL.md');
  const result = run('--json');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const { meta, counts } = JSON.parse(result.stdout);
  assert.equal(meta.git_sha, 'unknown');
  assert.equal(counts.match, true);
  assert.equal(counts.actual, 1);
  assert.equal(counts.agentsActual, 1);
  assert.equal(run().stdout, '');
});

test('report all mismatches including repeated totals, duplicate rows and skipped checklist numbers', (t) => {
  const { put, run, totals, readme } = fixture(t);
  put(
    'README.md',
    readme.replace('01 | One | 1', '01 | One | 2').replace('22 | Two', '01 | Two') +
      '\n9 reference docs. Full 8 docs.',
  );
  put('GEMINI.md', totals.toUpperCase().replace('1 AGENTS', '7 AGENTS'));
  put('AGENTS.md', totals + '\n## Platform Variants (3 total)');
  put('llms.txt', totals.replace('1 templates', '3 templates'));
  put('CLAUDE.md', 'Skills 2 Agents 1\nSkills 9 Agents 9');
  put('rules/website-completeness-checklist.md', '# Checklist (2)\n1. A\n3. B');
  const result = run('--json');
  assert.equal(result.status, 1);
  const { counts, errors } = JSON.parse(result.stdout);
  assert.equal(counts.exit, 1);
  assert.equal(counts.match, false);
  const messages = errors.map((e) => e.message).join('\n');
  for (const pattern of [
    /9 reference docs/,
    /8 docs/,
    /GEMINI.md/,
    /AGENTS.md/,
    /templates/,
    /CLAUDE.md.*[Ss]kills/,
    /CLAUDE.md.*[Aa]gents/,
    /duplicate.*01/i,
    /missing.*22/i,
    /category 01/,
    /checklist.*3/i,
  ])
    assert.match(messages, pattern);
  const human = run();
  assert.equal(human.stdout, '');
  assert.match(human.stderr, /GEMINI.md/);
});

test('reject invalid manifest and absent required inputs with usable JSON', (t) => {
  const { put, run, root } = fixture(t);
  for (const manifest of [
    '{',
    '{}',
    '{"variants":[]}',
    '{"variants":[{"path":"missing"},{"path":"AGENTS.md"}]}',
  ]) {
    put('platforms.json', manifest);
    const result = run('--json');
    assert.equal(result.status, 1);
    assert.match(JSON.stringify(JSON.parse(result.stdout).errors), /platforms.json/);
  }
  for (const file of ['platforms.json', 'CODEX.md', 'CLAUDE.md', 'README.md'])
    rmSync(join(root, file));
  const result = run('--json');
  assert.equal(result.status, 1);
  const errors = JSON.stringify(JSON.parse(result.stdout).errors);
  for (const name of ['platforms.json', 'CODEX.md', 'CLAUDE.md', 'README.md'])
    assert.ok(errors.includes(name));
});

test('sample list items in fenced code do not change checklist numbering', (t) => {
  const { put, run } = fixture(t);
  put(
    'rules/website-completeness-checklist.md',
    ['# Checklist (2)', '1. First', '~~~~markdown', '~~~', '1. Example', '~~~~', '2. Last'].join(
      '\n',
    ),
  );
  const result = run('--json');
  assert.equal(result.status, 0, result.stdout);
});

test('duplicate manifest entries and absent Git metadata cannot pass', (t) => {
  const { root, put, run } = fixture(t);
  put(
    'platforms.json',
    JSON.stringify({
      variants: [
        { id: 'a', tool: 'Agent', path: 'AGENTS.md' },
        { id: 'a', tool: 'Agent', path: './AGENTS.md' },
      ],
    }),
  );
  const result = run('--json');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /duplicate id/);
  assert.match(result.stdout, /duplicate path/);
  rmSync(join(root, '.git'), { recursive: true });
  const missing = run('--json');
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stdout).counts.match, false);
});

test('reject untracked, empty and incorrectly typed platform paths', (t) => {
  const { root, put, run } = fixture(t);
  put('local.md');
  put('local/notes.md');
  mkdirSync(join(root, 'empty'));
  for (const path of [
    'local.md',
    'local/',
    'empty/',
    '01-one',
    'AGENTS.md/',
    './AGENTS.md',
    '01-one//',
  ]) {
    put(
      'platforms.json',
      JSON.stringify({
        variants: [
          { id: 'one', tool: 'One', path },
          { id: 'two', tool: 'Two', path: 'CODEX.md' },
        ],
      }),
    );
    const result = run('--json');
    assert.equal(result.status, 1, path);
    assert.match(JSON.parse(result.stdout).errors[0].message, /platforms.json variants\[0\]/);
  }
});

test('a deleted tracked directory member cannot be replaced with an untracked note', (t) => {
  const { root, put, run } = fixture(t);
  rmSync(join(root, '01-one'), { recursive: true });
  put('01-one/untracked.md');
  const result = run('--json');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /01-one\//);
});

test('require tool labels and stable platform identifiers', (t) => {
  const { put, run } = fixture(t);
  for (const fields of [
    { tool: '' },
    { tool: 123 },
    { tool: '   ' },
    { id: ' uppercase' },
    { id: 'a b' },
  ]) {
    put(
      'platforms.json',
      JSON.stringify({
        variants: [
          { id: 'one', tool: 'One', path: 'AGENTS.md', ...fields },
          { id: 'two', tool: 'Two', path: 'CODEX.md' },
        ],
      }),
    );
    assert.equal(run('--json').status, 1, JSON.stringify(fields));
  }
});

test('support heading must agree even when the main badge is correct', (t) => {
  const { put, run, readme } = fixture(t);
  put('README.md', readme + '\n## Cross-Platform Support (99 variants)');
  const result = run('--json');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /99 variants/);
});
