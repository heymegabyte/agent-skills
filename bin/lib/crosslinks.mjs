import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../..');
const entries = directory => readdirSync(join(root, directory), { withFileTypes: true })
  .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

// Build lookups from the filesystem once. Never use user-authored slugs as paths.
// Paths and identifiers stay slash-delimited on all hosts, including Windows.
export function catalog() {
  const files = [];
  const rules = new Map();
  const index = new Map();
  const dirs = entries('').filter(entry => entry.isDirectory()).map(entry => entry.name);
  function register(name, id) {
    if (!index.has(name)) index.set(name, id);
  }
  function document(file, slug) {
    register(file, file);
    register(file.slice(0, -3), file);
    register(slug, file);
    register(slug + '.md', file);
  }

  function collect(group, prefix = '') {
    for (const entry of entries(group + '/' + prefix)) {
      const name = prefix + entry.name;
      if (entry.isDirectory()) collect(group, name + '/');
      if (!entry.isFile() || !name.endsWith('.md')) continue;
      const file = group + '/' + name;
      const slug = name.slice(0, -3);
      files.push(file);
      document(file, slug);
      if (group === 'rules') rules.set(file, slug);
    }
  }
  for (const group of ['rules', 'commands']) if (dirs.includes(group)) collect(group);
  for (const dir of dirs) register(dir, dir);
  for (const dir of dirs) {
    if (!/^\d+-/.test(dir)) continue;
    register(dir.replace(/^\d+-/, ''), dir);
    for (const child of entries(dir)) {
      if (!child.isFile() || !child.name.endsWith('.md')) continue;
      const file = dir + '/' + child.name;
      document(file, child.name.slice(0, -3));
      if (child.name === 'SKILL.md') files.push(file);
    }
  }
  if (dirs.includes('skills')) {
    for (const entry of entries('skills')) {
      if (!entry.isDirectory()) continue;
      const path = 'skills/' + entry.name;
      register(entry.name, path);
      register(path, path);
      if (entries(path).some(child => child.isFile() && child.name === 'SKILL.md')) {
        register(path + '/SKILL.md', path);
        register(path + '/SKILL', path);
      }
    }
  }
  if (!files.length) throw new Error('No Markdown sources to audit');
  return { files: files.sort(), rules, resolve: slug => index.get(slug) };
}

function slugOf(raw) {
  const text = raw.split(/[|#]/, 1)[0].trim();
  return text.replace(/^`+|`+$/g, '').trim();
}

// Index equal-length backtick runs from the right so unmatched openers
// cannot trigger repeated scans of the remainder of the paragraph.
function codeEndings(text) {
  const runs = [...text.matchAll(/`+/g)];
  const next = new Map();
  const pairs = new Map();
  for (let i = runs.length - 1; i >= 0; i--) {
    const { index, 0: run } = runs[i];
    const end = next.get(run.length);
    if (end !== undefined) pairs.set(index, end);
    next.set(run.length, index + run.length);
  }
  return pairs;
}

function* prose(lines, firstLine) {
  const text = lines.join('\n');
  const endings = codeEndings(text);
  const link = /\[\[([^\[\]\n]+)\]\]/y;
  let line = firstLine;
  for (let i = 0; i < text.length;) {
    let end = i + 1;
    if (text[i] === '\\' && /[\\`[<]/.test(text[i + 1])) {
      end++;
    } else if (endings.has(i)) {
      end = endings.get(i);
    } else if (text.startsWith('<!--', i)) {
      const close = text.indexOf('-->', i + 4);
      if (close < 0) return true;
      end = close + 3;
    } else if (text.startsWith('[[', i)) {
      link.lastIndex = i;
      const match = link.exec(text);
      if (match) {
        const slug = slugOf(match[1]);
        if (slug) yield { line, slug };
        end = link.lastIndex;
      }
    }
    while (i < end) if (text[i++] === '\n') line++;
  }
}

// A line-oriented wiki dialect. Ignore top-level fences, code spans,
// comments and escaped openers. Heading-only links are local to this file.
export function* links(file) {
  yield* linksInText(readFileSync(join(root, file), 'utf8'));
}

export function* linksInText(text) {
  const lines = text.split(/\r\n?|\n/);
  let fence;
  let paragraph = [];
  let comment = false;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (comment) {
      const end = line.indexOf('-->');
      if (end < 0) continue;
      line = '    ' + line.slice(end + 3);
      comment = false;
    }
    if (fence) {
      const close = /^ {0,3}(`+|~+)[ \t]*$/.exec(line)?.[1];
      if (close?.[0] === fence[0] && close.length >= fence.length) fence = undefined;
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && (open[1][0] === '~' || !open[2].includes('`'))) fence = open[1];
    if (fence || !line.trim()) {
      if (paragraph.length) {
        // A comment may span paragraph breaks and contain fence examples.
        comment = yield* prose(paragraph, i - paragraph.length + 1);
        if (comment) fence = undefined;
      }
      paragraph = [];
    } else paragraph.push(line);
  }
  if (paragraph.length) yield* prose(paragraph, lines.length - paragraph.length + 1);
}
