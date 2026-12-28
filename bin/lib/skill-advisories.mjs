import { lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
const ignored = name => name.startsWith('.') || name === 'node_modules';

export function inventory({ support = false, rules = false } = {}) {
  const errors = [];
  const entries = new Set();
  const documents = new Map();
  const aliases = [];
  function read(dir) {
    try {
      return readdirSync(root + dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      errors.push('Cannot list ' + dir + ' (' + error.code + ')');
      return [];
    }
  }
  function walk(dir, required = false, rule = false) {
    const files = read(dir);
    if (required && !files.some(f => f.name === 'SKILL.md' && f.isFile())) {
      errors.push('Missing regular entry ' + dir + '/SKILL.md');
    }
    for (const item of files) {
      if (ignored(item.name)) continue;
      const file = dir + '/' + item.name;
      if (item.isSymbolicLink()) {
        errors.push('Unexpected symlink ' + file);
        continue;
      }
      if (item.isDirectory()) {
        walk(file, false, rule);
        continue;
      }
      if (!item.name.endsWith('.md')) continue;
      if (!item.isFile()) {
        errors.push('Expected regular file ' + file);
        continue;
      }
      if (!rule && item.name === 'SKILL.md') entries.add(file);
      else if (!rule && !support) continue;
      try {
        documents.set(file, new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(root + file)));
      } catch (error) {
        errors.push('Cannot read ' + file + ' (' + error.code + ')');
      }
    }
  }
  const top = read('');
  if (rules && !top.some(item => item.name === 'rules')) errors.push('Missing rules directory');
  for (const item of top) {
    const dir = item.name;
    if (ignored(dir)) continue;
    if (dir === 'skills') {
      if (!item.isDirectory()) {
        errors.push('Expected directory skills');
        continue;
      }
      for (const child of read(dir)) {
        if (ignored(child.name)) continue;
        const path = 'skills/' + child.name;
        if (child.isDirectory()) walk(path, true);
        else if (child.isSymbolicLink()) aliases.push(path);
      }
    } else if (dir === 'rules') {
      if (rules && item.isDirectory()) walk(dir, false, true);
      else if (rules) errors.push('Expected directory rules');
    } else if (item.isDirectory()) {
      if (/^\d\d-/.test(dir) || lstatSync(root + dir + '/SKILL.md', { throwIfNoEntry: false })) walk(dir, true);
    } else if (/^\d\d-/.test(dir)) errors.push('Expected directory ' + dir);
  }
  for (const alias of aliases) {
    const target = readlinkSync(root + alias);
    if (posix.isAbsolute(target) || !entries.has(posix.join('skills', target, 'SKILL.md'))) {
      errors.push('Unresolved skill alias ' + alias);
    }
  }
  if (!entries.size) errors.push('No skill sources found');
  return { documents, errors, skills: entries.size };
}

// Preserve line numbers while excluding fenced examples from prose checks.
export function prose(lines) {
  let fence;
  return lines.map(line => {
    if (fence) {
      if (fence.test(line)) fence = undefined;
      return '';
    }
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (!marker) return line;
    fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}[ \\t]*$');
    return '';
  });
}

export function report(scan, violations, success, title, format, meta = { kind: 'advisory' }) {
  const count = violations.length;
  const exit = scan.errors.length || (process.argv.includes('--ci') && count) ? 1 : 0;
  const { errors, skills, documents } = scan;
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({
      meta: { ...meta, skills, files: documents.size }, errors, violations, summary: { count, exit },
    }, null, 2));
  } else {
    for (const error of errors) console.error(error);
    if (count) {
      console.log(title + ' — ' + count + ' findings');
      for (const violation of violations) console.log(format(violation));
    } else if (!errors.length) console.log(success);
  }
  process.exitCode = exit;
}
