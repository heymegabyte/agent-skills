import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PNG } from 'pngjs';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const scripts = fileURLToPath(new URL('../15-site-generation/', import.meta.url));
const body =
  'In 2024, members said “Keep this.” at the event. ' +
  'Community members organized an exhibition. '.repeat(4);
const posts = ['one', 'two'].map((slug) => ({
  slug,
  title: 'Our event',
  author: 'Editor',
  date: '2024-01-01',
  excerpt: 'Original',
  keywords: [],
  hero: '/hero.jpg',
  custom: { verified: true },
  blocks: [
    { type: 'lead', text: body.trim() },
    { type: 'quote', text: 'An honest answer.', author: 'Speaker' },
  ],
}));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'post editing '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = join(cwd, 'src/data/blog-posts.ts');
  mkdirSync(join(cwd, 'src/data'), { recursive: true });
  writeFileSync(
    file,
    'export const blogPosts: BlogPost[] = ' + JSON.stringify(posts) + ';\n// preserve\n',
  );
  const current = () => readFileSync(file, 'utf8');
  const original = current();
  writeFileSync(
    join(cwd, 'codex'),
    `#!/usr/bin/env node
const fs = require('node:fs');
const args=process.argv.slice(2), after=key=>args[args.indexOf(key)+1];
if(process.env.OPENAI_API_KEY || args[0]!=='exec' || after('--sandbox')!=='read-only' ||
   !args.includes('forced_login_method="chatgpt"') || !args.includes('--ephemeral'))process.exit(3);
const schema=JSON.parse(fs.readFileSync(after('--output-schema')));
if(!schema.required.includes('blocks'))process.exit(4);
const input=JSON.parse(fs.readFileSync(0,'utf8'));
const post=input.post;
let result={excerpt:'A'.repeat(121),keywords:['events','community','news'],
 blocks:post.blocks?.map(({type,text})=>({type,text})) ?? [{type:'lead',text:post.text}]};
const mode=process.env.FAKE_MODE;
if(mode==='failure' && post.slug==='two')process.exit(2);
if(mode==='timeout'){setTimeout(()=>{},5000);}
if(mode==='stale')fs.writeFileSync(process.env.EDIT_FILE,'independent edit');
if(mode==='quote')result.blocks.at(-1).text='Altered quotation.';
if(mode==='inline')result.blocks[0].text=result.blocks[0].text.replace('Keep this.', 'Changed.');
if(mode==='internal')result.blocks[0].text=result.blocks[0].text.replace('members','[members](/people)');
if(mode==='link')result.blocks[0].text+=' [Visit](/missing)';
if(mode==='number')result.blocks[0].text=result.blocks[0].text.replace('2024','2029');
if(mode==='truncate')result.blocks[0].text=result.blocks[0].text.slice(0,8000);
if(mode==='schema')result.blocks=[];
if(mode==='bad')result=null;
if(mode==='good' && post.blocks)result.blocks[0].text=result.blocks[0].text.replace('exhibition','presentation');
fs.writeFileSync(after('--output-last-message'),JSON.stringify(result));
`,
    { mode: 0o700 },
  );
  const cli = (name, mode, ...args) =>
    run(process.execPath, [join(scripts, name + '.mjs'), ...args], {
      cwd,
      timeout: 12000,
      env: {
        ...process.env,
        PATH: cwd + ':' + process.env.PATH,
        FAKE_MODE: mode,
        EDIT_FILE: file,
        OPENAI_API_KEY: 'fixture-only',
      },
    });
  return {
    cwd,
    file,
    current,
    original,
    enhance: (mode, ...args) => cli('enhance-blog-posts', mode, ...args),
    importFeed: (url, mode, ...args) => cli('blog-import', mode, '--source', url, ...args),
  };
}

test('enhancement targets the caller project, keeps metadata and rejects incomplete batches', async (t) => {
  const { current, original, enhance } = fixture(t);
  for (const mode of ['schema', 'bad', 'number', 'link', 'quote', 'inline', 'failure']) {
    await assert.rejects(enhance(mode, '--concurrency=2'));
    assert.equal(current(), original);
  }
  for (const invalid of [
    '--limit=0',
    '--concurrency=0',
    '--limit=1x',
    '--only=unknown',
    '--unknown',
  ]) {
    await assert.rejects(enhance('good', invalid));
    assert.equal(current(), original);
  }
  await assert.rejects(enhance('timeout', '--timeout-ms=200'), (e) => !e.killed);
  assert.equal(current(), original);
  await enhance('good', '--only=one');
  const { parsePosts } = await import('../15-site-generation/_blog-data.mjs');
  const [first, second] = parsePosts(current()).posts;
  assert.deepEqual(second, posts[1]);
  assert.equal(first.hero, posts[0].hero);
  assert.deepEqual(first.custom, posts[0].custom);
  assert.match(first.blocks[0].text, /presentation/);
  assert.deepEqual(first.blocks[1], posts[0].blocks[1]);
  assert.ok(current().endsWith('// preserve\n'));
});

test('concurrent edit survives publication attempt', async (t) => {
  const { enhance, current } = fixture(t);
  await assert.rejects(enhance('stale', '--limit=1'));
  assert.equal(current(), 'independent edit');
});

test('RSS import retains long content, disambiguates titles and feeds enhancement', async (t) => {
  const { cwd, file, current, original, importFeed, enhance } = fixture(t);
  const long = body.repeat(48) + 'Last line.';
  const server = createServer((req, res) => {
    if (req.url === '/image.png')
      return res
        .writeHead(200, { 'Content-Type': 'image/png' })
        .end(PNG.sync.write({ width: 1, height: 1, data: Buffer.from([255, 0, 0, 255]) }));
    res.setHeader('Content-Type', 'application/rss+xml');
    res.end(
      '<rss version="2.0"><channel><title>News</title>' +
        ['a', 'b']
          .map(
            (id) =>
              '<item><title>Our event</title><link>https://example.com/' +
              id +
              '</link><pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate><description><![CDATA[<img src="http://127.0.0.1:' +
              server.address().port +
              '/image.png"><p>' +
              long +
              '</p>]]></description></item>',
          )
          .join('') +
        '</channel></rss>',
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/feed';
  await assert.rejects(importFeed(url, 'good'));
  assert.equal(current(), original);
  await assert.rejects(importFeed(url, 'truncate', '--replace'));
  assert.equal(current(), original);
  assert.ok(!existsSync(join(cwd, 'public/images/blog')));
  rmSync(file);
  await importFeed(url, 'good');
  assert.ok(existsSync(file));
  const { parsePosts } = await import('../15-site-generation/_blog-data.mjs');
  const imported = parsePosts(current()).posts;
  assert.equal(new Set(imported.map((p) => p.slug)).size, 2);
  assert.equal(imported[0].hero, imported[1].hero);
  assert.ok(existsSync(join(cwd, 'public', imported[0].hero)));
  assert.ok(imported.every((p) => p.blocks[0].text.endsWith('Last line.')));
  await enhance('good', '--limit=1');
  assert.match(parsePosts(current()).posts[0].blocks[0].text, /presentation/);
});

test('site-specific links require a supplied route and the right post', async (t) => {
  const { cwd, current, enhance } = fixture(t);
  await assert.rejects(enhance('internal'));
  writeFileSync(
    join(cwd, 'sections.json'),
    JSON.stringify([{ path: '/people', label: 'Members' }]),
  );
  await enhance('internal', '--sections', 'sections.json', '--only', 'two');
  const { parsePosts } = await import('../15-site-generation/_blog-data.mjs');
  const [one, two] = parsePosts(current()).posts;
  assert.deepEqual(one, posts[0]);
  assert.ok(two.blocks[0].text.includes('[members](/people)'));
});
