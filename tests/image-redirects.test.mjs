import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'blog aliases '));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'site');
  const images = join(root, 'public/images/blog');
  mkdirSync(images, { recursive: true });
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=Local', '-c', 'user.email=test@example.org', ...args], {
      cwd: root,
      env: { PATH: process.env.PATH, HOME: base, GIT_CONFIG_NOSYSTEM: '1' },
    });
  git('init', '-q');
  const save = () => {
    git('add', '-A');
    git('commit', '-qm', 'snapshot');
  };
  const put = (name, data) => {
    const file = join(images, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
  };
  const tool = join(base, 'catalog/15-site-generation/build-image-redirects.mjs');
  mkdirSync(dirname(tool), { recursive: true });
  copyFileSync('15-site-generation/build-image-redirects.mjs', tool);
  const run = (...args) =>
    spawnSync(process.execPath, [tool, ...args], { cwd: root, encoding: 'utf8' });
  const read = () => {
    const data = JSON.parse(readFileSync(join(root, 'public/_image-redirects.json'), 'utf8'));
    assert.ok(
      readFileSync(join(root, 'src/data/image-redirects.ts'), 'utf8').includes(
        JSON.stringify(data, null, 2),
      ),
    );
    return data;
  };
  return { root, images, put, save, git, run, read };
}

test('map pending and committed renames from the consumer, including encoded paths', (t) => {
  const { root, images, put, save, run, read } = fixture(t);
  put('old #1.jpg', 'photo');
  save();
  put('news/café?.avif', 'photo');
  rmSync(join(images, 'old #1.jpg'));
  const expected = { '/images/blog/old%20%231.jpg': '/images/blog/news/caf%C3%A9%3F.avif' };
  let result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(read(), expected);
  save();
  result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(read(), expected);
});

test('use the latest removed bytes, deterministic twins and no live aliases', (t) => {
  const { images, put, save, run, read } = fixture(t);
  put('a.png', 'first');
  put('copy.png', 'first');
  save();
  rmSync(join(images, 'a.png'));
  save();
  put('a.png', 'second');
  put('z.png', 'second');
  put('b.png', 'second');
  save();
  assert.equal(run().status, 0);
  assert.deepEqual(read(), {});
  rmSync(join(images, 'a.png'));
  save();
  assert.equal(run().status, 0);
  assert.deepEqual(read(), { '/images/blog/a.png': '/images/blog/b.png' });
});

test('report unmatched deletions and omit non-images', (t) => {
  const { images, put, save, run, read } = fixture(t);
  put('a.webp', 'removed');
  put('notes.txt', 'other');
  put('keep.png', 'other');
  save();
  renameSync(join(images, 'a.webp'), join(images, 'notes.txt'));
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Unmapped.*1/);
  assert.ok(result.stdout.includes('/images/blog/a.webp'));
  assert.deepEqual(read(), {});
});

test('refuse an incomplete history without replacing existing output', (t) => {
  const { root, put, save, run } = fixture(t);
  put('a.jpg', 'first');
  save();
  put('b.jpg', 'second');
  save();
  const dir = join(dirname(root), 'shallow');
  execFileSync('git', ['clone', '-q', '--depth=1', '--no-local', root, dir]);
  const file = join(dir, 'public/_image-redirects.json');
  writeFileSync(file, 'previous');
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /shallow/i);
  assert.equal(readFileSync(file, 'utf8'), 'previous');
});

test('preserve a staged rename and a first-parent merge deletion', (t) => {
  const { images, put, save, git, run, read } = fixture(t);
  put('a.jpg', 'photo');
  save();
  const branch = git('branch', '--show-current').toString().trim();
  git('checkout', '-qb', 'rename');
  git('mv', 'public/images/blog/a.jpg', 'public/images/blog/b.jpg');
  assert.equal(run().status, 0);
  assert.deepEqual(read(), { '/images/blog/a.jpg': '/images/blog/b.jpg' });
  save();
  git('checkout', '-q', branch);
  put('new.jpg', 'new');
  save();
  git('merge', '--no-ff', '-qm', 'merge', 'rename');
  assert.equal(run().status, 0);
  assert.deepEqual(read(), { '/images/blog/a.jpg': '/images/blog/b.jpg' });
  assert.equal(readFileSync(join(images, 'b.jpg'), 'utf8'), 'photo');
});

test('leave an existing TypeScript map alone when the JSON destination is a directory', (t) => {
  const { root, put, save, run } = fixture(t);
  put('one.jpg', 'abc');
  save();
  mkdirSync(join(root, 'public/_image-redirects.json'));
  mkdirSync(join(root, 'src/data'), { recursive: true });
  const file = join(root, 'src/data/image-redirects.ts');
  writeFileSync(file, 'prior version');
  assert.equal(run().status, 1);
  assert.equal(readFileSync(file, 'utf8'), 'prior version');
});
