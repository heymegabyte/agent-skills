import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chmodSync,
  linkSync,
  lstatSync,
  readdirSync,
  symlinkSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'review-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(path, content) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  put('_research.json', '{"business":{"name":"Example"}}');
  put(
    'dist/team/p.png',
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGBcKujzgAAAABJRU5ErkJggg==',
      'base64',
    ),
  );
  function execute(mode, expected, ...args) {
    const path = fileURLToPath(
      new URL('../15-site-generation/validate-' + mode + '.mjs', import.meta.url),
    );
    const result = spawnSync(process.execPath, [path, root, ...args], {
      encoding: 'utf8',
      env: {},
    });
    assert.equal(result.status, expected, result.stderr + result.stdout);
    assert.doesNotMatch(result.stderr, /TypeError|SyntaxError|node:internal/);
    return result;
  }
  const run = (...args) => execute(...args).stdout;
  const inventory = (mode) => JSON.parse(run(mode, 0, '--inventory')).candidates;
  const save = (records) => put('_image_reviews.json', JSON.stringify({ version: 1, records }));
  return { put, run, execute, inventory, save, root };
}
const relevance = 'image-relevance',
  photo = 'photo-authenticity';
const review = ({ id }) => ({
  id,
  reviewer: 'fixture',
  score: 9,
  semantic_match: true,
  reason: 'Matches the subject',
  source: 'asset-register/42',
  authentic: true,
  approved: true,
});

for (const mode of [relevance, photo]) {
  test(mode + ' never treats an unavailable review as a pass', (t) => {
    const { put, run } = fixture(t);
    put('dist/team/index.html', '<img src="p.png" alt="Team">');
    run(mode, 2);
  });
  test(mode + ' binds evidence to current page and bytes', (t) => {
    const { put, run, inventory, save } = fixture(t);
    const page = 'dist/team/index.html';
    put(
      page,
      '<!-- <img src="bad"> --><template><img src="bad"></template><img alt="Team" src = "p.png?v=2">',
    );
    const items = inventory(mode);
    assert.equal(items.length, 1);
    assert.equal(items[0].alt, 'Team');
    save(items.map(review));
    run(mode, 0);
    save(items.map((x) => ({ ...review(x), score: '9', source: null })));
    run(mode, 2);
    save(items.map((x) => ({ ...review(x), semantic_match: false, approved: false })));
    run(mode, 1);
    save(items.map(review));
    put('dist/team/p.png', 'different');
    run(mode, 2);
    save(inventory(mode).map(review));
    put(page, '<img alt="Staff" src="p.png?v=2">');
    run(mode, 2);
    save(inventory(mode).map(review));
    run(mode, 0);
    put('_research.json', '{"business":{"name":"Changed"}}');
    run(mode, 2);
  });
}
test('responsive candidates, reused assets and evidence gaps are accounted for', (t) => {
  const { put, inventory, run, save, root } = fixture(t);
  put(
    'dist/team/index.html',
    '<picture><source srcset="p.png 1x, p.png?v=2 2x"><img srcset="p.png?v=3 1x" alt=""></picture>',
  );
  put('dist/index.html', '<img src="/team/p.png" alt="Team">');
  const refs = inventory(relevance);
  assert.equal(refs.length, 4);
  assert.equal(new Set(refs.map((x) => x.id)).size, 4);
  save(refs.map(review));
  run(relevance, 0);
  save(refs.map((x) => ({ ...review(x), score: 7 })));
  run(relevance, 1);
  save(refs.map(review));
  put('dist/index.html', '<img src="missing.png" alt="">');
  run(relevance, 1);
  put('dist/index.html', '<img src="https://example.org/remote.png" alt="">');
  run(relevance, 2);
  assert.ok(!existsSync(join(root, 'dist/_image_reviews.json')));
});
test('authenticity requires review beyond the old sampling cap', (t) => {
  const { put, inventory, run, save, root } = fixture(t);
  put('dist/team/index.html', '<img src="p.png" alt="Staff">'.repeat(31));
  const refs = inventory(photo);
  assert.equal(refs.length, 31);
  save(refs.slice(0, 30).map(review));
  run(photo, 2);
  assert.equal(JSON.parse(readFileSync(join(root, '_photo_authenticity_report.json'))).ok, false);
  save(refs.map(review));
  run(photo, 0);
});

test('reject invalid or ambiguous records and missing active sources', (t) => {
  const { put, inventory, run, save } = fixture(t);
  put('dist/index.html', '<img src="team/p.png" alt="Team">');
  const [ref] = inventory(relevance);
  save([review(ref), review(ref)]);
  run(relevance, 2);
  put('_image_reviews.json', '{');
  run(relevance, 2);
  put('dist/index.html', '<img data-src="team/p.png" alt="Team">');
  run(relevance, 1);
  put('dist/index.html', '<img src="/team/p.png">');
  run(relevance, 1);
});

test('no matching photo routes have an explicit inapplicable status', (t) => {
  const { put, run } = fixture(t);
  run(relevance, 2);
  put('dist/index.html', '<img src="/team/p.png" alt="Home">');
  assert.match(run(photo, 0), /not applicable/);
});

const reportName = '_photo_authenticity_report.json';

test('photo reports replace public files without changing hard-linked snapshots', (t) => {
  const { put, run, root } = fixture(t);
  put('dist/index.html', '<main>Home</main>');
  put(reportName, 'old report');
  const report = join(root, reportName);
  const snapshot = join(root, 'snapshot');
  chmodSync(report, 0o644);
  linkSync(report, snapshot);
  const before = readdirSync(root).sort();
  run(photo, 0, '--inventory');
  assert.equal(readFileSync(report, 'utf8'), 'old report');
  run(photo, 0);
  assert.equal(readFileSync(snapshot, 'utf8'), 'old report');
  if (process.platform !== 'win32') assert.equal(lstatSync(report).mode & 0o077, 0);
  assert.equal(JSON.parse(readFileSync(report, 'utf8')).status, 'not applicable');
  assert.deepEqual(readdirSync(root).sort(), before);
});

test(
  'photo reports preserve symbolic links and their targets',
  { skip: process.platform === 'win32' },
  (t) => {
    const { put, run, root } = fixture(t);
    put('dist/index.html', '<main>Home</main>');
    put('original', 'keep');
    const report = join(root, reportName);
    symlinkSync('original', report);
    assert.match(run(photo, 2), /incomplete/);
    assert.ok(lstatSync(report).isSymbolicLink());
    assert.equal(readFileSync(report, 'utf8'), 'keep');
  },
);

test('photo report errors preserve rejected decisions and directory contents', (t) => {
  const { put, run, root, save, inventory, execute } = fixture(t);
  put('dist/team/index.html', '<img src="p.png" alt="Team">');
  put(reportName + '/keep', 'original');
  const [item] = inventory(photo);
  save([review(item)]);
  assert.match(run(photo, 2), /incomplete/);
  save([{ ...review(item), approved: false }]);
  assert.match(run(photo, 1), /failed/);
  put('dist/team/index.html', '<img src="missing.png" alt="">'.repeat(35));
  const result = execute(photo, 1);
  assert.match(result.stdout, /failed/);
  assert.match(result.stderr, /Cannot publish/);
  assert.equal(readFileSync(join(root, reportName, 'keep'), 'utf8'), 'original');
});
