import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const validator = fileURLToPath(new URL('../scripts/validate-skills.sh', import.meta.url));
const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], {
  cwd: dirname(validator),
  encoding: 'utf8',
}).trim();

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'validate skills '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, text = '') => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const run = () =>
    spawnSync('bash', [validator, root], {
      env: { ...process.env, GIT_DIR: gitDir },
      encoding: 'utf8',
    });
  put('_router.md');
  put('SKILL_PROFILES.md');
  put('bin/gen-harness-manifests.mjs', 'console.log("manifest checked")');
  put('skills/blog/SKILL.md', '---\nname: blog\ndescription: Write articles\n---\n');
  return { root, put, run };
}

test('portable entry and nested guide report missing links with code labels', (t) => {
  const { put, run } = fixture(t);
  put('skills/blog/SKILL.md', '---\nname: blog\ndescription: Blog\n---\n[`seo`](../seo/SKILL.md)');
  put('skills/blog/references/post.md', '[guide](lost.md?raw=1#title)');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /skills\/blog\/SKILL.md:.*\.\.\/seo\/SKILL.md/);
  assert.match(result.stderr, /post.md:.*lost.md/);
});

test('alias, code samples, URI schemes and encoded filenames pass', (t) => {
  const { root, put, run } = fixture(t);
  put('01-seo/SKILL.md', '---\nname: seo\ndescription: SEO\n---');
  symlinkSync('../01-seo', join(root, 'skills/seo'));
  put('skills/blog/a b.md');
  put(
    'skills/blog/example.md',
    [
      '[`guide`](../seo/SKILL.md#title)',
      '[file](a%20b.md?raw=1 "label")',
      '[file](<a b.md>)',
      '[event](webhook:customer.updated)',
      '[section](#id)',
      '`[code](missing.md)`',
      '~~~md',
      '[code](missing.md)',
      '~~~',
      '```sh',
      'run `command`',
      '[code](missing.md)',
      '```',
    ].join('\n'),
  );
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /manifest checked/);
});

test('a broken directory alias and malformed frontmatter both fail', (t) => {
  const { root, put, run } = fixture(t);
  symlinkSync('../01-seo', join(root, 'skills/seo'));
  put('skills/blog/SKILL.md', '---\nname: blog');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /skills\/seo\/SKILL.md/);
  assert.match(result.stderr, /missing closing frontmatter delimiter/);
});

test('only generated entries are exempt from length checks and links still count', (t) => {
  const { put, run } = fixture(t);
  const long = 'line\n'.repeat(501);
  put('skills/blog/SKILL.md', '---\nname: blog\ndescription: Blog\n---\n' + long);
  put(
    'skills/api/SKILL.md',
    '---\nname: api\ndescription: API\nforged-from: openapi\n---\n' + long + '[lost](api.md)',
  );
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /blog\/SKILL.md:.*500/);
  assert.doesNotMatch(result.stderr, /api\/SKILL.md:.*500/);
  assert.match(result.stderr, /api\/SKILL.md:.*api.md/);
});

test('template links require installed targets and allow literal project paths', (t) => {
  const { put, run } = fixture(t);
  loopFixture(put);
  put(
    'run-the-loop/_templates/README.md',
    '[project](./BACKLOG.md) [shared](./CONSTITUTION.md) [typo](./UNKNOWN.md)',
  );
  put('templates/repo-map.md', '[example](docs/adr/ADR-001-example.md) [typo](unknown.md)');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /UNKNOWN.md/);
  assert.match(result.stderr, /CONSTITUTION.md/);
  assert.match(result.stderr, /unknown.md/);
  assert.match(result.stderr, /BACKLOG.md/);
  assert.match(result.stderr, /ADR-001/);
  put('run-the-loop/_templates/README.md', '`./BACKLOG.md` [shared](./CONSTITUTION.md) [other](./UNKNOWN.md)');
  put('templates/repo-map.md', '`docs/adr/ADR-001-example.md` [record](docs/adr/real.md) [other](unknown.md)');
  put('templates/docs/adr/real.md');
  put('run-the-loop/_shared/CONSTITUTION.md', '[overview](./README.md?raw=1#title)');
  put('run-the-loop/_templates/UNKNOWN.md', 'Other template');
  put('templates/unknown.md');
  const fixed = run();
  assert.equal(fixed.status, 0, fixed.stderr);
});

test('fresh loop links resolve before project documents exist', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'loop-destinations-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const install = () => execFileSync(process.execPath, [
    join(dirname(dirname(validator)), 'bin/sync-run-the-loop.mjs'), '--init', root, '--apply',
  ], { stdio: 'pipe' });
  install();
  const loop = join(root, '.claude/run-the-loop');
  const backlog = join(loop, 'BACKLOG.md');
  assert.throws(() => readFileSync(backlog), { code: 'ENOENT' });
  const readme = readFileSync(join(loop, 'README.md'), 'utf8');
  assert.ok(readme.includes('(./CONSTITUTION.md)'));
  assert.ok(readFileSync(join(loop, 'CONSTITUTION.md'), 'utf8').trim());
  const architecture = readFileSync(join(loop, 'ARCHITECTURE.md'), 'utf8');
  assert.ok(architecture.includes('(./README.md)'));
  assert.ok(architecture.includes('BACKLOG.md'));
  assert.ok(!architecture.includes('(./BACKLOG.md)'));
  writeFileSync(backlog, 'owner content');
  install();
  assert.equal(readFileSync(backlog, 'utf8'), 'owner content');
});

test('catalog labels each canonical packaged path with its portable slug and keeps aliases resolvable', () => {
  const root = dirname(dirname(validator));
  const catalog = readFileSync(join(root, 'skills/emdash-skills/SKILL.md'), 'utf8');
  for (const dir of readdirSync(root).filter((name) => /^\d\d-/.test(name))) {
    const slug = dir.slice(3);
    assert.ok(catalog.includes(`[${slug}](../../${dir}/SKILL.md)`), dir);
    assert.equal(realpathSync(join(root, 'skills', slug)), realpathSync(join(root, dir)));
  }
});

test('validate the public alias as well as its numbered source', (t) => {
  const { root, put, run } = fixture(t);
  symlinkSync('../01-seo', join(root, 'skills/other'));
  put('01-seo/SKILL.md', '---\nname: seo\ndescription: SEO\n---\n');
  assert.match(run().stderr, /skills\/other\/SKILL.md:.*name/);
  put('01-seo/SKILL.md', '# No metadata');
  assert.match(run().stderr, /01-seo\/SKILL.md: missing skill frontmatter/);
});

test('release archive checks source and generated headers without aliases', (t) => {
  const { root, put } = fixture(t);
  put('01-seo/SKILL.md', '---\nname: seo\ndescription: SEO\ncompatibility: {cli: v1}\n---');
  put('.agents/skills/seo/SKILL.md', '---\nname: seo\ndescription: false\n---');
  const result = spawnSync('bash', [validator, root, '--archive-content'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /01-seo\/SKILL.md:.*compatibility/);
  assert.match(result.stderr, /\.agents\/skills\/seo\/SKILL.md:.*description/);
});

test('reject malformed YAML, duplicate fields and ambiguous shared types', (t) => {
  const { put, run } = fixture(t);
  const invalid = {
    empty: 'description: "  "',
    missing: 'license: MIT',
    long: 'description: ' + '🦊'.repeat(1025),
    repeated: 'description: A\ndescription: B',
    nested: 'description: A\nmetadata: {a: b, a: c}',
    broken: 'description: [bad',
    typed: 'description: A\nmetadata: {internal: true}',
    compat: 'description: A\ncompatibility: ' + 'x'.repeat(501),
    license: 'description: A\nlicense: [MIT]',
    'bad--slug': 'description: A',
    ['a'.repeat(65)]: 'description: A',
  };
  for (const [slug, fields] of Object.entries(invalid)) {
    put('skills/' + slug + '/SKILL.md', '---\nname: ' + slug + '\n' + fields + '\n---');
  }
  const result = run();
  assert.equal(result.status, 1);
  for (const slug of Object.keys(invalid)) {
    assert.ok(result.stderr.includes('skills/' + slug + '/SKILL.md:'), slug);
  }
  assert.doesNotMatch(result.stderr, /Traceback/);
});

test('Unicode limits, multiline content and routing extensions survive', (t) => {
  const { put, run } = fixture(t);
  const slug = 'a'.repeat(64);
  put('skills/' + slug + '/SKILL.md', [
    '---', 'name: ' + slug, 'description: ' + '🦊'.repeat(1024),
    'compatibility: ' + 'x'.repeat(500), 'metadata: {internal: "true"}',
    'triggers: [site, page]', '---',
  ].join('\r\n'));
  put('skills/blog/SKILL.md', '---\nname: blog\ndescription: |-\n  Blog\n  ---\n  Guide\n---');
  const result = run();
  assert.equal(result.status, 0, result.stderr);
});

function loopFixture(put, extra = {}) {
  put('run-the-loop/manifest.json', JSON.stringify({
    version: 1, targetDir: '.claude/run-the-loop',
    templatesDir: '_templates', sharedDir: '_shared',
    projectOwned: ['BACKLOG.md'], shared: ['CONSTITUTION.md'],
    templates: ['README.md', 'UNKNOWN.md'], ...extra,
  }));
}

test('source-only paths cannot satisfy links in a fresh project', (t) => {
  const { put, run } = fixture(t);
  loopFixture(put);
  put('run-the-loop/_shared/CONSTITUTION.md', 'Shared instructions');
  put('run-the-loop/_templates/UNKNOWN.md', '[guide](%52EADME.md)');
  put('run-the-loop/_templates/README.md', [
    '[source](../_shared/CONSTITUTION.md)', '[note](BACKLOG.md)',
    '[other](extra.md)', '[missing](missing)', '[shared](./CONSTITUTION.md)',
  ].join('\n'));
  put('run-the-loop/_templates/BACKLOG.md', 'Local');
  put('run-the-loop/_templates/extra.md', 'Local');
  const result = run();
  assert.equal(result.status, 1);
  for (const link of ['../_shared/CONSTITUTION.md', 'BACKLOG.md', 'extra.md', 'missing']) {
    assert.ok(result.stderr.includes('-> ' + link), result.stderr);
  }
  assert.doesNotMatch(result.stderr, /-> \.\/CONSTITUTION|%52EADME/);
});

test('malformed loop layouts and absent assets report useful errors', (t) => {
  const { put, run } = fixture(t);
  for (const data of ['{', 'null', '{}', '{"shared":1}']) {
    put('run-the-loop/manifest.json', data);
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /run-the-loop\/manifest\.json/);
    assert.doesNotMatch(result.stderr, /Traceback/);
  }
  loopFixture(put, { templates: ['constitution.md'] });
  assert.match(run().stderr, /duplicate/i);
  loopFixture(put);
  assert.match(run().stderr, /_templates\/UNKNOWN\.md/);
});

test('bad link input does not hide other missing files', (t) => {
  const { put, run } = fixture(t);
  put('skills/blog/doc.md', '[bad](https://[broken) [null](a%00b) [other](missing.md)');
  const result = run();
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /Traceback/);
  for (const ref of ['https://[broken', 'a%00b', 'missing.md']) {
    assert.ok(result.stderr.includes('-> ' + ref), result.stderr);
  }
});

test('index links support encoded names, query strings and fragments', (t) => {
  const { put, run } = fixture(t);
  put('docs/hello world.md');
  put('llms.txt', '[file](docs/hello%20world.md?raw=1#part) [top](#top)');
  assert.equal(run().status, 0);
  put('llms.txt', '[file](docs/missing.md#part) [broken](%00)');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /llms.txt:.*missing.md/);
  assert.match(result.stderr, /llms.txt:.*%00/);
  assert.doesNotMatch(result.stderr, /Traceback/);
});

test('broken loop assets cannot abort remaining validation', (t) => {
  const { root, put, run } = fixture(t);
  loopFixture(put);
  put('run-the-loop/_templates/README.md', '[bad](README.md/.)');
  put('run-the-loop/_templates/UNKNOWN.md', Buffer.from([255]));
  symlinkSync('absent', join(root, 'run-the-loop/_templates/broken.md'));
  const result = run();
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /Traceback/);
  for (const name of ['UNKNOWN.md', 'broken.md', 'README.md/.']) {
    assert.ok(result.stderr.includes(name), result.stderr);
  }
});

test('only the designated README constitution link is rebased once', (t) => {
  const { put, run } = fixture(t);
  loopFixture(put);
  const source = '[operating constitution](../_shared/CONSTITUTION.md)';
  const seed = 'run-the-loop/_templates/README.md';
  put('run-the-loop/_shared/CONSTITUTION.md', 'Shared instructions');
  put('run-the-loop/_templates/UNKNOWN.md', 'Other template');
  put(seed, source);
  const valid = run();
  assert.equal(valid.status, 0, valid.stderr);
  put(seed, source + '\n' + source);
  const duplicate = run();
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /broken installed link/);
  put(seed, source);
  put('run-the-loop/_templates/UNKNOWN.md', source);
  const other = run();
  assert.equal(other.status, 1);
  assert.match(other.stderr, /UNKNOWN\.md: broken installed link/);
});
