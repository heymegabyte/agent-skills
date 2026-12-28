import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
const source = new URL('../bin/estate-blog-publish.ts', import.meta.url);
test('the retired publisher contains no repository writer or synthetic release generator', () => {
  const text = readFileSync(source, 'utf8');
  assert.equal(
    /fs\.(rmSync|writeFileSync|mkdirSync)|authorized_autonomous|rev_pub_|status: "approved",/.test(text),
    false,
  );
});
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, symlinkSync, copyFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as blog from '../bin/estate-blog-publish.ts';
import { classifyCeoPrompt, executeCeoCommandRouter } from '../bin/estate-ceo-command-router.ts';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'editorial-'));
  const saved = process.env.ESTATE_REPOS_ROOT;
  process.env.ESTATE_REPOS_ROOT = root;
  t.after(() => {
    if (saved === undefined) delete process.env.ESTATE_REPOS_ROOT;
    else process.env.ESTATE_REPOS_ROOT = saved;
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}
test('isolated CLI refuses before optional workspace imports, including via symlink', (t) => {
  const root = sandbox(t);
  const path = join(root, 'adapter.mts');
  copyFileSync(source, path);
  const alias = join(root, 'alias.mts');
  symlinkSync(path, alias);
  const dir = join(root, 'theme.tools/packages/blog/dist');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'site.js'), 'throw Error("loaded renderer")');
  const before = readdirSync(root, { recursive: true });
  for (const file of [path, alias]) {
    const run = spawnSync(process.execPath, [file, '--all', '--force'], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 78, run.stderr);
    assert.match(run.stderr, /disabled/);
    assert.equal(run.stdout, '');
  }
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', 'await import("./adapter.mts")'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  assert.deepEqual(readdirSync(root, { recursive: true }), before);
});
test('metadata is descriptive and bounded to a physical project', (t) => {
  const root = sandbox(t);
  const meta = blog.inferRepoMetadata('constructor');
  assert.deepEqual(meta.dependencies, []);
  assert.deepEqual(meta.scripts, []);
  for (const input of ['../x', 'a/b', '..', '']) assert.throws(() => blog.inferRepoMetadata(input));
  const project = join(root, 'demo');
  mkdirSync(project);
  symlinkSync(project, join(root, 'link'));
  assert.throws(() => blog.inferRepoMetadata('link'));
  const file = join(project, 'package.json');
  writeFileSync(file, '{');
  assert.throws(() => blog.inferRepoMetadata('demo'));
  writeFileSync(file, JSON.stringify({ dependencies: { one: '1' }, scripts: { test: 'check' } }));
  assert.deepEqual(blog.inferRepoMetadata('demo').dependencies, ['one']);
  mkdirSync(join(root, 'other'));
  symlinkSync(file, join(root, 'other/package.json'));
  assert.throws(() => blog.inferRepoMetadata('other'));
  for (const arg of [undefined, '2026-04-12'])
    assert.throws(() => blog.buildCanonicalPostDocument(meta, arg), /cannot authorize/);
});
const scope = { repository: 'demo', host: 'demo.example', slug: 'sample', issueId: 'issue', revisionId: 'rev' };
const meta = { repo: scope.repository, domain: scope.host };
const date = '2026-04-12';
const article = {
  schemaVersion: 1,
  status: 'published',
  publishedRevisionId: 'rev',
  slug: 'sample',
  title: 'Sample',
  description: 'Example',
  keyphrase: 'sample',
  date,
  dateModified: date,
  author: 'Test author',
  tags: [],
  desk: 'Engineering',
  platforms: [],
  difficulty: 'advanced',
  format: 'reference',
  heroImage: { src: '/sample.png', alt: 'Chart' },
  evidence: { kind: 'researched', date, environment: 'Local', summary: 'Sample', limitations: 'Fixture' },
  figures: [],
  widgets: [],
  faq: [],
  body: 'Two words',
  workflowLedger: { stage6VisualPlan: { totalVisualPlacements: 0 }, stage8ReleaseGateAndReview: { checksPassed: 2 } },
};
const sha = (text) => createHash('sha256').update(text).digest('hex');
function fixture(doc = {}, plate = {}) {
  const documentJson = JSON.stringify({ ...article, ...doc });
  const plateJson = JSON.stringify({
    slug: 'sample',
    revisionId: 'rev',
    title: 'Sample',
    value: [{ type: 'p', children: [{ text: 'Two words' }] }],
    blockCount: 1,
    ...plate,
  });
  const decision = { ...scope, approvalId: 'approval', documentSha256: sha(documentJson) };
  return {
    scope: () => scope,
    approval: () => ({ ...decision, status: 'approved' }),
    receipt: () => ({ ...decision, status: 'published', plateSha256: sha(plateJson) }),
    revision: () => ({ documentJson, plateJson }),
  };
}
test('owner-bound synchronous reader returns the exact document, ledger and Plate revision', () => {
  const reader = blog.createPublishedBlogReader(fixture());
  assert.equal(reader.inferRepoMetadata, blog.inferRepoMetadata);
  assert.equal(reader.CURATED_TOPICS, blog.CURATED_TOPICS);
  const result = reader.buildCanonicalPostDocument(meta);
  assert.deepEqual(result.document, article);
  assert.equal(result.substantiveWords, 2);
  assert.equal(result.plateValue[0].children[0].text, 'Two words');
  assert.deepEqual(
    blog.buildEditorialWorkflowLedger({ meta, slug: 'sample', source: fixture() }),
    article.workflowLedger,
  );
  assert.throws(() => blog.buildBibliographySources(meta, 'sample', fixture()));
});
test('missing or unrelated release evidence prevents revision reads', () => {
  for (const step of ['approval', 'receipt'])
    for (const field of [...Object.keys(scope), 'approvalId', 'status', 'documentSha256']) {
      const input = fixture();
      const original = input[step]();
      let reads = 0;
      input[step] = () => ({ ...original, [field]: 'wrong' });
      input.revision = () => {
        reads++;
        throw Error('unexpected read');
      };
      assert.throws(() => blog.buildCanonicalPostDocument(meta, input));
      assert.equal(reads, 0);
    }
  for (const key of ['domain', 'repo'])
    assert.throws(() => blog.buildCanonicalPostDocument({ ...meta, [key]: 'wrong' }, fixture()));
});
test('content changes, incorrect history and malformed release artifacts are rejected', () => {
  for (const key of ['documentJson', 'plateJson']) {
    const input = fixture(),
      revision = input.revision();
    input.revision = () => ({ ...revision, [key]: revision[key] + ' ' });
    assert.throws(() => blog.buildCanonicalPostDocument(meta, input), /digest/);
  }
  for (const change of [
    { publishedRevisionId: 'other' },
    { previousPublishedRevisionId: 'rev' },
    { date: '2026-02-30' },
    { dateModified: '2025-01-01' },
    { status: 'draft' },
    { workflowLedger: {} },
    { widgets: [{}] },
    { bibliography: [{}] },
    { format: ['reference'] },
  ]) {
    assert.throws(() => blog.buildCanonicalPostDocument(meta, fixture(change)));
  }
  for (const change of [
    { blockCount: 2 },
    { value: [null] },
    { value: [{}] },
    { value: [{ children: [{ text: 4 }] }] },
    { revisionId: 'other' },
    { slug: 'other' },
  ])
    assert.throws(() => blog.buildCanonicalPostDocument(meta, fixture({}, change)));
});
test('prose counts skip tilde, longer and unclosed fences', () => {
  const body = 'Two naïve Wörter\r\n~~~~js\r\nrobust\r\n~~~\r\nstill code\r\n~~~~\r\n```\nseamless';
  assert.equal(blog.computeSubstantiveWords(body), 3);
  assert.deepEqual(blog.auditAntiSlopVocabulary(body), []);
});
test('editorial requests remain with the native project workflow', async () => {
  for (const prompt of [
    'Publish an article on every blog',
    'Release a PlateJS article with theme.tools',
    'Schedule an editorial post',
  ]) {
    assert.equal(classifyCeoPrompt(prompt), 'blog_publishing');
    const receipt = await executeCeoCommandRouter({ prompt });
    assert.equal(receipt.ok, false);
    assert.equal(receipt.auditLogPath, '');
    assert.deepEqual(receipt.specialistTurns, []);
  }
});
