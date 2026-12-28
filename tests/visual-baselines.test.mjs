import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const doc = readFileSync(
  new URL('../07-quality-and-verification/visual-regression.md', import.meta.url),
  'utf8',
);
const snippets = [...doc.matchAll(/^```js\n([\s\S]*?)^```/gm)].map((match) => match[1]);
async function loadExample() {
  assert.equal(snippets.length, 3);
  return import('data:text/javascript,' + encodeURIComponent(snippets[0]));
}

test('projects isolate all six viewport sizes and verification cannot write missing snapshots', async () => {
  const { config } = await loadExample();
  assert.equal(config.updateSnapshots, 'none');
  const sizes = config.projects.map((p) => {
    const { width, height } = p.use.viewport;
    assert.equal(p.name, 'chromium-' + width + 'x' + height);
    return [width, height];
  });
  assert.deepEqual(sizes, [
    [375, 667],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1920, 1080],
  ]);
  assert.match(snippets[1], /defineConfig\(config\)/);
  assert.match(snippets[2], /verifyHome\(page, expect\)/);
});

function fixture(status, path) {
  const events = [];
  const page = {
    async goto(route) {
      assert.equal(route, '/');
      return status === null ? null : { status: () => status };
    },
    url: () => 'https://example.org' + path,
    getByRole: (role, options) => {
      assert.equal(role, 'heading');
      assert.deepEqual(options, { level: 1, name: 'Welcome', exact: true });
      return 'title';
    },
    async evaluate() {
      events.push('media');
    },
  };
  function expect(subject) {
    return {
      async toBeVisible() {
        assert.equal(subject, 'title');
        events.push('title');
      },
      async toHaveURL(url) {
        assert.equal(subject.url(), new URL(url, 'https://example.org').href);
      },
      async toHaveScreenshot(name, options) {
        assert.equal(subject, page);
        assert.equal(options.maxDiffPixels, 0);
        events.push([name, options.fullPage]);
      },
    };
  }
  return { page, events, expect };
}

test('wrong routes, missing responses and HTTP errors never reach the screenshot matcher', async () => {
  const { verifyHome } = await loadExample();
  for (const [status, path] of [
    [200, '/other'],
    [404, '/'],
    [null, '/'],
  ]) {
    const { page, expect, events } = fixture(status, path);
    await assert.rejects(verifyHome(page, expect));
    assert.deepEqual(events, []);
  }
});

test('content and media are ready before independent viewport and full-page comparisons', async () => {
  const { verifyHome } = await loadExample();
  const { page, expect, events } = fixture(200, '/');
  await verifyHome(page, expect);
  assert.deepEqual(events, [
    'title',
    'media',
    ['home-ready-view.png', false],
    ['home-ready-full.png', true],
  ]);
  events.length = 0;
  page.evaluate = async () => {
    throw Error('decode failed');
  };
  await assert.rejects(verifyHome(page, expect), /decode failed/);
  assert.deepEqual(events, ['title']);
});
