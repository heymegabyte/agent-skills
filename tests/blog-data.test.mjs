import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePosts, renderNew } from '../15-site-generation/_blog-data.mjs';

const post = {
  slug: 'first',
  title: 'First post',
  date: '2026-12-14',
  author: '',
  hero: '/images/blog/a.png',
  excerpt: 'News',
  keywords: ['story'],
  blocks: [
    { type: 'lead', text: 'Quotes “and” brackets [ ]' },
    { type: 'heading', text: 'Heading', level: 2 },
  ],
};
const legacy =
  "{slug:'second', title:'Second', content:['old'], images:[], meta:{tags:[true,null,-3],},}";
const corpus = (array) => 'export const blogPosts: BlogPost[] = ' + array + ';';

test('new imports round-trip the original TypeScript shape and nullable hero', () => {
  const data = [post, { ...post, slug: 'another', hero: null }];
  const source = renderNew(data);
  assert.match(source, /export interface BlogPost/);
  assert.match(source, /level\?: number/);
  assert.match(source, /hero: string \| null/);
  const parsed = parsePosts(source);
  assert.deepEqual(parsed.posts, data);
  assert.equal(parsed.render(parsed.posts), source);
});

test('edit preserves surrounding TS, imported fields and unknown legacy metadata', () => {
  const prefix = '// 🗞 export const blogPosts: BlogPost[] = [fake]\r\nexport const blogPosts = (';
  const suffix = ' as const) satisfies readonly BlogPost[];\r\nexport const other = "[]";\r\n';
  const source = prefix + '[' + JSON.stringify(post) + ', /* ] */' + legacy + ',]' + suffix;
  const { posts, render } = parsePosts(source);
  assert.deepEqual(posts[1].meta, { tags: [true, null, -3] });
  assert.equal(render(posts), source);
  posts[1].blocks = [{ type: 'lead', text: 'new' }];
  const edited = render(posts);
  assert.ok(edited.startsWith(prefix));
  assert.ok(edited.endsWith(suffix));
  const updated = parsePosts(edited).posts;
  assert.deepEqual(updated[0], post);
  assert.deepEqual(updated[1], posts[1]);
  assert.deepEqual(updated[1].content, ['old']);
});

test('reject nonliteral or ambiguous corpus without evaluating input', () => {
  const values = [
    '[] .concat([])',
    '[,]',
    '[...items]',
    '[{...item}]',
    '[{slug}]',
    '[{[key]:1}]',
    '[{get x(){return 1}}]',
    '[{slug:"a", "slug":"b"}]',
    '[{"__proto__":{}}]',
    '[{a:1e999}]',
    '[{x:`a${1}`}]',
    '[{x:()=>0}]',
    '[{x:(globalThis.blogDataProbe = true)}]',
  ];
  for (const value of values) assert.throws(() => parsePosts(corpus(value)), value);
  assert.equal(globalThis.blogDataProbe, undefined);
  assert.throws(() => parsePosts('// ' + corpus('[]')));
  assert.throws(() => parsePosts('const blogPosts = [];'));
  assert.throws(() => parsePosts(corpus('[]') + corpus('[]')));
  assert.throws(() => parsePosts(corpus('[' + legacy + ',' + legacy + ']')), /duplicate/i);
});

test('invalid updates and invalid new imports cannot produce lossy output', () => {
  const { render } = parsePosts(corpus('[' + legacy + ']'));
  for (const value of [undefined, NaN, Infinity, 1n, new Date(), () => {}, [,]]) {
    assert.throws(() => render([{ ...post, metadata: value }]));
  }
  assert.throws(() => render([post, post]), /duplicate/i);
  assert.throws(() => renderNew([]));
  assert.throws(() => renderNew([{ ...post, hero: 123 }]));
  assert.throws(() =>
    renderNew([{ ...post, blocks: [{ type: 'heading', text: 'title', level: '2' }] }]),
  );
  assert.throws(() => parsePosts(corpus("[{title:'Title',slug:'x',content:[{}]}]")));
});

test('a targeted edit leaves unselected posts and array-level comments byte-identical', () => {
  const source = corpus('[\n  ' + legacy + ', // keep this\n  ' + JSON.stringify(post) + ',\n]');
  const { posts, render } = parsePosts(source);
  posts[1].excerpt = 'Latest';
  const edited = render(posts);
  assert.ok(edited.includes(legacy + ', // keep this\n  '));
  assert.deepEqual(parsePosts(edited).posts, posts);
  assert.ok(edited.endsWith(',\n];'));
});
