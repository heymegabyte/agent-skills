#!/usr/bin/env node
// Run from the project root. Optional --sections accepts a JSON array of {path, label}.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parsePosts } from './_blog-data.mjs';
import { options, readCorpus, editPosts, publish } from './_blog-editor.mjs';

function sections(file) {
  if (!file) return [];
  const values = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(values)) throw new Error('Expected an array of site sections');
  return values.map(({ path, label }) => {
    if (
      typeof path !== 'string' ||
      !/^\/(?!\/)[\p{L}\p{N}_./-]*$/u.test(path) ||
      new URL(path, 'https://example.org').pathname !== path ||
      typeof label !== 'string' ||
      !label.trim()
    )
      throw new Error('Invalid section route or label');
    return { path, label };
  });
}

async function main() {
  const args = options({
    file: { type: 'string', default: 'src/data/blog-posts.ts' },
    sections: { type: 'string' },
    only: { type: 'string' },
    limit: { type: 'string' },
  });
  const target = resolve(args.file);
  const original = readCorpus(target);
  if (original === null) throw new Error('Blog data file not found');
  const { posts, render } = parsePosts(original);
  const targets = posts
    .filter((post) => args.only === undefined || post.slug === args.only)
    .slice(0, args.limit);
  if (!targets.length) throw new Error('No matching posts');
  const catalog = [
    ...sections(args.sections),
    ...posts.map(({ slug, title }) => ({
      path: '/blog/' + encodeURIComponent(slug),
      label: title,
    })),
  ];
  const input = targets.map(({ slug, title, date, blocks, content }) => ({
    slug,
    title,
    date,
    blocks: blocks?.length
      ? blocks
      : content.map((text, i) => ({ type: i === 0 ? 'lead' : 'paragraph', text })),
  }));
  const edits = await editPosts(input, catalog, args);
  const updates = new Map(targets.map((post, i) => [post.slug, edits[i]]));
  const output = render(
    posts.map((post) => (updates.has(post.slug) ? { ...post, ...updates.get(post.slug) } : post)),
  );
  parsePosts(output);
  if (output !== original) await publish(target, original, output);
  console.log('Enhanced ' + targets.length + ' posts in ' + target);
}
main().catch((error) => {
  console.error('[blog-enhance]', error.message);
  process.exitCode = 1;
});
