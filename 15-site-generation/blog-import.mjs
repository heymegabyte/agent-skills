#!/usr/bin/env node
// Run from the target project. See build-prompts.md for replacement and cleanup semantics.
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { readFeed } from './_blog-feeds.mjs';
import { prepareImages } from './_blog-images.mjs';
import { parsePosts, renderNew } from './_blog-data.mjs';
import { options, readCorpus, editPosts, publish } from './_blog-editor.mjs';

function assignSlugs(posts) {
  const links = new Set();
  const names = posts.map(({ title, link }) => {
    if (links.has(link)) throw new Error('Duplicate feed link');
    links.add(link);
    return title
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 80)
      .replace(/^-|-$/g, '');
  });
  const counts = new Map();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return posts.map((post, i) => {
    const base = names[i];
    const suffix = createHash('sha256').update(post.link).digest('hex').slice(0, 12);
    const slug =
      base && counts.get(base) === 1 ? base : (base.slice(0, 67) || 'post') + '-' + suffix;
    return { ...post, slug };
  });
}

async function main() {
  const args = options({
    source: { type: 'string' },
    out: { type: 'string', default: 'src/data/blog-posts.ts' },
    'images-dir': { type: 'string', default: 'public/images/blog' },
    replace: { type: 'boolean' },
    'delete-orphans': { type: 'boolean' },
  });
  const source = args.source ?? process.env.SOURCE_URL;
  if (!source || !args.out || !args['images-dir'])
    throw new Error('Specify --source URL, --out FILE and --images-dir DIR');
  const target = resolve(args.out);
  const original = readCorpus(target);
  if (original !== null && !args.replace)
    throw new Error('Existing blog preserved. Inspect source coverage before --replace.');
  const existing = original === null ? null : parsePosts(original);
  const raw = assignSlugs(await readFeed(source));
  if (!raw.length || new Set(raw.map((post) => post.slug)).size !== raw.length)
    throw new Error('Empty feed or slug collision');
  const images = await prepareImages(raw, resolve(args['images-dir']));
  for (const match of images.nearMatches)
    console.warn('Review similar images', JSON.stringify(match));
  const input = raw.map(({ slug, title, author, pubDate, text }) => ({
    slug,
    title,
    author,
    date: pubDate.slice(0, 10),
    text,
  }));
  const edits = await editPosts(input, [], args);
  const posts = input.map(({ slug, title, author, date }, i) => ({
    slug,
    title,
    author,
    date,
    hero: images.heroes[i],
    ...edits[i],
  }));
  const output = existing ? existing.render(posts) : renderNew(posts);
  parsePosts(output);
  const oldHeroes = args['delete-orphans'] ? existing?.posts.map((p) => p.hero) : undefined;
  await publish(target, original, output, images, oldHeroes);
  console.log('Imported ' + posts.length + ' posts into ' + target);
}
main().catch((error) => {
  console.error('[blog-import]', error.message);
  process.exitCode = 1;
});
