import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'rules # '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'bin'));
  const script = join(root, 'bin/audit-contradictions.mjs');
  copyFileSync(new URL('../bin/audit-contradictions.mjs', import.meta.url), script);
  if (files) {
    mkdirSync(join(root, 'rules'));
    for (const [file, contents] of Object.entries(files)) writeFileSync(join(root, 'rules', file), contents);
  }
  return (...flags) => spawnSync(process.execPath, [script, '--ci', ...flags], { encoding: 'utf8' });
}

function report(run) {
  const result = run('--json');
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.totalCandidates, data.candidates.length);
  return data.candidates;
}

test('physical locations survive metadata, comments and examples', t => {
  const yes = 'Enable `edge-cache` → `public` pages.';
  const run = fixture(t, {
    'b.md': 'Disable edge-cache public pages.',
    'a.md': ['---', 'title: ' + yes, '---', '~~~js', yes, '~~~', '<!--', yes, '-->',
      '````', '```', yes, '````', '- ' + yes, 'See: ' + yes].join('\r\n'),
    'CHANGELOG.md': yes,
  });
  const pairs = report(run);
  assert.deepEqual(report(run), pairs);
  assert.deepEqual(pairs, [{
    fileA: 'a.md', lineA: 14, textA: yes, fileB: 'b.md', lineB: 1,
    textB: 'Disable edge-cache public pages.', shared: ['edge-cache', 'public', 'pages'],
    vendorClash: null, confidence: 'HIGH',
  }]);
  assert.match(run().stdout, /HIGH/);
});

test('only positive unambiguous alternatives clash', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Use lefthook.\nUse classes.\nUse vitest or jest.',
    'b.md': 'Never use husky.\nPrefer husky.\nUse resend.\nUse jest.',
  }));
  assert.deepEqual(pairs.map(c => [c.vendorClash, c.confidence]), [['lefthook vs husky', 'HIGH']]);
});

test('opposing directives need two distinct terms across files', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Must not include private headers.\nInclude private headers.\nAdd pages pages.',
    'b.md': 'Include private headers.\nRemove pages pages.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB, c.confidence]), [[1, 1, 'MEDIUM']]);
});

test('large piped reports are complete', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Always include public headers.\n'.repeat(30),
    'b.md': 'Never include public headers.\n'.repeat(30),
  }));
  assert.equal(pairs.length, 900);
});

test('input failures do not yield clean reports', t => {
  for (const files of [null, {}, { 'invalid.md': Buffer.from([255]) }]) {
    const result = fixture(t, files)('--json');
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /rules/);
  }
});

test('fixture lists, incidental UI vocabulary and negated requirements are not vendor selections', t => {
  const run = fixture(t, {
    'a.md': [
      'Exercise Resend and Square. No provider key is required.',
      'Use only authorized source material.',
      'Required order for material work',
      'Use `@angular/localize` for alternatives to Spartan.',
      'Resend is not required.',
      'No Resend key is required.',
    ].join('\n'),
    'b.md': 'Use Amazon SES.\nPrefer Spartan.\nUse Material UI.',
  });
  assert.deepEqual(report(run), []);
});

test('opposite clauses preserve their own polarity and physical location', t => {
  for (const separator of ['. ', '; ', ', ', ' and ', ', but ', ' — ']) {
    const pairs = report(fixture(t, {
      'a.md': '\nEnable public headers' + separator + 'disable private cookies.',
      'b.md': 'Enable private cookies.\nDisable public headers.\nEnable public headers.\nDisable private cookies.',
    }));
    assert.deepEqual(pairs.map(x => [x.lineA, x.lineB, x.shared]), [
      [2, 1, ['private', 'cookies']], [2, 2, ['public', 'headers']],
    ], separator);
    assert.doesNotMatch(pairs[0].textA, /public headers/);
  }
});

test('agreements across adjacent policies do not inherit nearby prohibitions', t => {
  assert.deepEqual(report(fixture(t, {
    'a.md': [
      'Type database access with RQBv2; never maintain parallel types.',
      'Push async work to `ctx.waitUntil()`, never block delivery.',
      'Never add a bolt-on. Every platform output is Zod-validated.',
      'Never use slow tooling.** Prefer Gemini for visual review.',
    ].join('\n'),
    'b.md': [
      'Always use RQBv2 for database access.',
      'Use `ctx.waitUntil()` for async work.',
      'Platform output must be Zod-validated.',
      'Prefer Gemini for visual review.',
    ].join('\n'),
  })), []);
});

test('keep real vendor conflicts, inline subjects and double negation', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Use Amazon SES. Avoid old systems.\nPrefer Material UI.\nNever disable edge-cache public pages.\nUse ``field ` disable; value`` for public headers.',
    'b.md': 'Use Resend.\nUse Spartan.\nDisable edge-cache public pages.\nRemove public headers.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB, c.confidence]).sort(), [
    [1, 1, 'HIGH'], [2, 2, 'HIGH'], [3, 3, 'HIGH'], [4, 4, 'MEDIUM'],
  ]);
});

test('retain the strongest evidence once per physical line pair', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Include public headers. Enable secure edge-cache routes.',
    'b.md': 'Remove public headers. Disable secure edge-cache routes.',
  }));
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0].shared, ['secure', 'edge-cache', 'routes']);
});

test('unterminated metadata cannot supply a clean report', t => {
  const result = fixture(t, { 'a.md': '---\ntitle: Use SES.\n' })('--json');
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
});

test('list fences and literal comment markers do not hide subsequent rules', t => {
  const pairs = report(fixture(t, {
    'a.md': ['- ```js', '  Use Resend.', '  ```', 'See `<!--`.', 'Use Resend.'].join('\n'),
    'b.md': 'Use Amazon SES.',
  }));
  assert.deepEqual(pairs.map(c => c.lineA), [5]);
});

test('modal negation, optionality and inline punctuation stay distinct', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Must never include private headers.\nPrivate headers are not required.\nDo not disable private headers.\nUse `edge.cache; v2` public cookies.',
    'b.md': 'Include private headers.\nDisable private headers.\nRemove edge.cache public cookies.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]).sort(), [[1, 1], [3, 2], [4, 3]]);
});

test('direct vendor prohibitions conflict even with a single shared tool name', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Use SES; never use Resend.\nUse Vitest or Jest.\nUse source material.',
    'b.md': 'Never use SES.\nUse Resend.\nAvoid Jest.\nNever use Material UI.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB, c.confidence]).sort(), [[1, 1, 'HIGH'], [1, 2, 'HIGH']]);
});

test('show the directive even after a long line prefix', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Context '.repeat(30) + 'Never enable edge-cache public routes.',
    'b.md': 'Enable edge-cache public routes.',
  }));
  assert.match(pairs[0].textA, /Never enable edge-cache public routes/);
});

test('linked and formatted vendor names still express a choice', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Use [Amazon SES](https://example.org/).\nPrefer **Material UI**.\nUse `vitest`.',
    'b.md': 'Prefer SendGrid.\nUse Spartan.\nUse Jest.',
  }));
  assert.deepEqual(pairs.map(c => c.vendorClash).sort(), ['material vs spartan', 'ses vs sendgrid', 'vitest vs jest']);
});

test('a tool used as a modifier does not imply a policy on the whole tool', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Omit SES list-management options.\nAvoid Jest snapshot updates.\nDo not use SES for marketing.',
    'b.md': 'Use Amazon SES for marketing.\nUse Jest.',
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]), [[3, 1]]);
});

test('all tool groups distinguish alternatives, prohibitions and double negatives', t => {
  const groups = [
    ['Lefthook', 'Husky'], ['Biome', 'Oxlint'], ['Spartan', 'PrimeNG', 'Material UI'],
    ['Resend', 'Amazon SES', 'SendGrid'], ['pnpm', 'Yarn'], ['Vitest', 'Jest'], ['Tailwind', 'Bootstrap'],
  ];
  const actions = [
    ['Use', true], ['Never use', false], ['Do not disable', true], ['Must not use', false], ['Prefer', true],
  ];
  const cases = groups.flatMap(group => group.flatMap(tool => actions.map(([verb, positive]) => ({
    group, tool, positive, phrase: verb + ' ' + tool + '.',
  }))));
  const body = cases.map(c => c.phrase).join('\n');
  const pairs = report(fixture(t, { 'a.md': body, 'b.md': body }));
  const hits = new Set(pairs.map(c => c.lineA + '/' + c.lineB));
  assert.equal(hits.size, pairs.length);
  for (const [i, a] of cases.entries()) {
    for (const [j, b] of cases.entries()) {
      const conflict = a.group === b.group && (a.tool === b.tool
        ? a.positive !== b.positive : a.positive && b.positive);
      assert.equal(hits.has((i + 1) + '/' + (j + 1)), conflict, a.phrase + ' vs ' + b.phrase);
    }
  }
});

test('a matching tool exclusion corroborates a distinct author on the same line', t => {
  const ban = 'Never write release notes for `build-v2` with `quill` (Ink).';
  const assignment = 'Release notes for `build-v2` MUST be authored by **Editor (`editor`)**.';
  const repeat = 'NEVER write release notes with `quill`.';
  for (const files of [
    { 'a.md': ban, 'b.md': assignment + ' ' + repeat },
    { 'a.md': assignment + ' ' + repeat, 'b.md': ban },
  ]) assert.deepEqual(report(fixture(t, files)), []);
});

test('uncertain authors, overlapping tools and unrelated exclusions remain visible', t => {
  const ban = 'Never write release notes for `build-v2` with `quill` (Ink).';
  const subject = 'Release notes for `build-v2` must be authored by ';
  const repeat = ' Never write release notes with `quill`.';
  const lines = [
    subject + '`editor` or `quill`.' + repeat,
    subject + '`Ink`.' + repeat,
    subject + 'the assigned team.' + repeat,
    subject + '`editor`.',
    subject + '`editor`.' + repeat.replace('quill', 'paper'),
    subject + '`editor`.' + repeat.replace('release notes', 'project reports'),
    subject + '`editor`.' + repeat.replace('write', 'delete'),
    subject + '`editor`.' + repeat + ' Always write release notes for `build-v2` with `quill`.',
  ];
  const pairs = report(fixture(t, { 'a.md': ban, 'b.md': lines.join('\n') }));
  assert.deepEqual(pairs.map(c => c.lineB).sort(), lines.map((_, i) => i + 1));
  assert.ok(pairs.every(c => c.confidence === 'HIGH'));
  assert.match(pairs.find(c => c.lineB === lines.length).textB, /Always write/);
});

test('an extra excluded author prevents a single-tool inference', t => {
  const pairs = report(fixture(t, {
    'a.md': 'Never write release notes with `editor` or with `quill`.',
    'b.md': 'Release notes must be authored by `editor`. Never write release notes with `quill`.',
  }));
  assert.equal(pairs.length, 1);
});

test('a shared prohibition applies to each action without importing adjacent subjects', t => {
  const pairs = report(fixture(t, {
    'a.md': [
      'Keep existing workspaces intact. Never scaffold Angular, add Spartan UI or introduce a second framework application.',
      'Do not include private cookies, enable public headers, or add audit exports.',
      'Must not use Jest and disable tenant checks.',
    ].join('\n'),
    'b.md': [
      'Never introduce Angular, Spartan UI, or a second framework app.',
      'Add Spartan UI or introduce a second framework application.',
      'Enable public headers.',
      'Add audit exports.',
      'Disable tenant checks.',
      'Remove private cookies.',
      'Never enable public headers.',
      'Never add audit exports.',
      'Enable tenant checks.',
    ].join('\n'),
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]).sort(), [[1, 2], [2, 3], [2, 4], [3, 5]]);
  assert.match(pairs.find(c => c.lineA === 1).textA, /Never.*add Spartan UI/);
  assert.deepEqual(pairs.find(c => c.lineB === 3).shared, ['public', 'headers']);
});

test('prohibitions stop at contrast, positive modifiers, replacement advice and line breaks', t => {
  for (const joiner of ['. ', '; ', ' — ', ', but ', ' but ', ', always ', '\n']) {
    const pairs = report(fixture(t, {
      'a.md': 'Never include session keys' + joiner + 'use audit records.',
      'b.md': 'Use audit records.\nNever use audit records.',
    }));
    assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]), [[joiner === '\n' ? 2 : 1, 2]], joiner);
  }
  const pairs = report(fixture(t, {
    'a.md': 'Never include session keys, use audit records instead.',
    'b.md': 'Use audit records.\nNever use audit records.',
  }));
  assert.deepEqual(pairs.map(c => c.lineB), [2]);
});

test('formatted list modifiers and code spans keep vendor direction and double negatives', t => {
  const pairs = report(fixture(t, {
    'a.md': '**Never** include `a, but use Jest`, use Resend or disable public headers.',
    'b.md': 'Use Resend.\nUse Amazon SES.\nDisable public headers.\nEnable public headers.',
  }));
  assert.deepEqual(pairs.map(c => c.lineB).sort(), [1, 3]);
  assert.equal(pairs.find(c => c.lineB === 1).confidence, 'HIGH');
});

test('a coordinated list keeps its scope across nor and clears it at a new modifier', t => {
  const pairs = report(fixture(t, {
    'a.md': [
      'Never add private tokens, nor include personal details.',
      'Do not disable public headers, remove audit logs or omit security checks.',
      'Never use Jest, but always use Vitest and enable browser testing.',
      'Use Vitest or use Jest.',
    ].join('\n'),
    'b.md': [
      'Include personal details.',
      'Never include personal details.',
      'Remove audit logs.',
      'Omit security checks.',
      'Disable browser testing.',
      'Use Vitest.',
      'Include private details.',
    ].join('\n'),
  }));
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]).sort(), [[1, 1], [2, 3], [2, 4], [3, 5]]);
});

test('same-line conditions accompany evidence without changing topics or polarity', t => {
  const run = fixture(t, {
    'a.md': [
      '- If only a self-review is available, identify it explicitly. Never claim an independent review occurred.',
      'When public headers change, disable private cookies.',
      'Unless explicitly authorized, do not enable private cookies.',
      'Disable private cookies.',
      '`If public headers change`. Disable private cookies.',
    ].join('\n'),
    'b.md': 'Require independent review.\nEnable private cookies.\nEnable public headers.',
  });
  const pairs = report(run).sort((a, b) => a.lineA - b.lineA);
  assert.deepEqual(pairs.map(c => [c.lineA, c.lineB]), [[1, 1], [2, 2], [3, 2], [4, 2], [5, 2]]);
  assert.ok(!pairs[0].textA.includes('controls.…'));
  assert.match(pairs[0].textA, /If only a self-review is available.*Never claim/);
  assert.match(pairs[1].textA, /When public headers change.*disable private cookies/);
  assert.match(pairs[2].textA, /Unless explicitly authorized.*do not enable/);
  assert.equal(pairs[3].textA, 'Disable private cookies.');
  assert.equal(pairs[4].textA, 'Disable private cookies.');
  const human = run();
  assert.equal(human.status, 0);
  assert.match(human.stdout, /If only a self-review is available.*Never claim/);
});

test('bounded evidence retains whole supplementary characters and the directive', t => {
  const suffix = ' private cookies ';
  const pairs = report(fixture(t, {
    'a.md': [
      'When ' + 'x'.repeat(5000) + ', disable private cookies.',
      'Only when ' + 'y'.repeat(400) + ' disable private cookies.',
      'prefix 🧭' + ' '.repeat(95) + 'Disable private cookies.',
      'Disable' + suffix + 'x'.repeat(159 - suffix.length) + '🧭 end.',
    ].join('\n'),
    'b.md': 'Enable private cookies.',
  }));
  assert.equal(pairs.length, 4);
  for (const { textA } of pairs) {
    assert.ok(textA.length < 450);
    assert.ok(textA.isWellFormed());
    assert.match(textA, /disable private cookies/i);
  }
  assert.match(pairs.find(c => c.lineA === 1).textA, /When x+…/);
  assert.match(pairs.find(c => c.lineA === 2).textA, /Only when y+…/);
});
