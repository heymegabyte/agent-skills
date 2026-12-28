// Blog corpora are TypeScript modules. Read only the exported data, never execute the module.
import { parse } from '@babel/parser';

function unwrap(node) {
  while (['TSAsExpression', 'TSSatisfiesExpression', 'TSTypeAssertion'].includes(node?.type)) {
    node = node.expression;
  }
  return node;
}

function literal(input) {
  const node = unwrap(input);
  switch (node?.type) {
    case 'NullLiteral':
      return null;
    case 'BooleanLiteral':
    case 'NumericLiteral':
    case 'StringLiteral':
      return node.value;
    case 'TemplateLiteral':
      if (node.expressions.length === 0) return node.quasis[0].value.cooked;
      break;
    case 'UnaryExpression':
      if (node.operator === '-' && node.argument.type === 'NumericLiteral')
        return -node.argument.value;
      break;
    case 'ArrayExpression':
      return node.elements.map(literal);
    case 'ObjectExpression': {
      const record = {};
      for (const field of node.properties) {
        if (field.type !== 'ObjectProperty' || field.computed || field.shorthand) {
          throw new Error('Expected literal blog post properties');
        }
        const key = field.key;
        if (!['Identifier', 'StringLiteral', 'NumericLiteral'].includes(key.type)) {
          throw new Error('Invalid blog post property');
        }
        const name = key.type === 'Identifier' ? key.name : String(key.value);
        if (name === '__proto__' || Object.hasOwn(record, name)) {
          throw new Error('Duplicate or unsupported blog post property: ' + name);
        }
        record[name] = literal(field.value);
      }
      return record;
    }
  }
  throw new Error('Expected a literal blogPosts initializer');
}

// JSON.stringify otherwise silently drops fields or substitutes null.
function checkData(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (
    Number.isFinite(value) &&
    !Object.is(value, -0) &&
    (!Number.isInteger(value) || Number.isSafeInteger(value))
  )
    return;
  if (Array.isArray(value)) {
    for (const item of value) checkData(item);
    return;
  }
  if (
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype &&
    !Object.hasOwn(value, '__proto__')
  ) {
    for (const item of Object.values(value)) checkData(item);
    return;
  }
  throw new Error('Unsupported blog data value');
}

const text = (value) => typeof value === 'string' && value.trim().length > 0;
const strings = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');
const kinds = ['lead', 'heading', 'paragraph', 'quote', 'callout'];

function validate(posts, fresh = false) {
  if (!Array.isArray(posts) || (fresh && !posts.length)) throw new Error('Expected blog posts');
  checkData(posts);
  const slugs = new Set();
  for (const post of posts) {
    if (!text(post?.slug) || !text(post.title)) throw new Error('Missing blog post slug or title');
    if (slugs.has(post.slug.trim())) throw new Error('Duplicate blog post slug: ' + post.slug);
    slugs.add(post.slug.trim());
    if (post.content !== undefined && !strings(post.content))
      throw new Error('Invalid content array');
    if (
      post.blocks !== undefined &&
      (!Array.isArray(post.blocks) ||
        !post.blocks.every(
          (block) =>
            text(block?.type) &&
            text(block.text) &&
            (!fresh || kinds.includes(block.type)) &&
            (block.level === undefined || Number.isInteger(block.level)),
        ))
    ) {
      throw new Error('Invalid blog blocks for ' + post.slug);
    }
    if (!post.blocks?.length && !post.content?.some(text))
      throw new Error('Empty post: ' + post.slug);
    if (
      fresh &&
      (!post.blocks?.length ||
        !text(post.date) ||
        typeof post.author !== 'string' ||
        !text(post.excerpt) ||
        !strings(post.keywords) ||
        !(post.hero === null || text(post.hero)))
    ) {
      throw new Error('Malformed imported post: ' + post.slug);
    }
  }
}

export function parsePosts(source) {
  const { program } = parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const matches = program.body
    .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.kind === 'const')
    .flatMap((node) => node.declaration.declarations)
    .filter((node) => node.id.type === 'Identifier' && node.id.name === 'blogPosts');
  const array = unwrap(matches[0]?.init);
  if (matches.length !== 1 || array?.type !== 'ArrayExpression') {
    throw new Error('Expected one exported const blogPosts array literal');
  }
  const posts = literal(array);
  validate(posts);
  const original = posts.map((post) => JSON.stringify(post));
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  return {
    posts,
    render(updatedPosts) {
      validate(updatedPosts);
      if (updatedPosts.length !== original.length) {
        const data = JSON.stringify(updatedPosts, null, 2).replaceAll('\n', newline);
        return source.slice(0, array.start) + data + source.slice(array.end);
      }
      // Splice changed records only. Offsets always refer to the original module.
      const parts = [];
      let cursor = 0;
      for (const [i, post] of updatedPosts.entries()) {
        if (JSON.stringify(post) === original[i]) continue;
        const { start, end } = unwrap(array.elements[i]);
        const line = source.slice(source.lastIndexOf('\n', start) + 1, start);
        const indent = /^[ \t]*$/.test(line) ? line : '  ';
        parts.push(
          source.slice(cursor, start),
          JSON.stringify(post, null, 2).replaceAll('\n', newline + indent),
        );
        cursor = end;
      }
      return parts.join('') + source.slice(cursor);
    },
  };
}

export function renderNew(posts) {
  validate(posts, true);
  return `// Generated by 15-site-generation/blog-import.mjs
export interface BlogBlock {
  type: 'lead' | 'heading' | 'paragraph' | 'quote' | 'callout';
  text: string;
  level?: number;
}
export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  keywords: string[];
  hero: string | null;
  blocks: BlogBlock[];
}

export const blogPosts: BlogPost[] = ${JSON.stringify(posts, null, 2)};
`;
}
