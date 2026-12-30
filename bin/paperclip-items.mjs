// Both issue registration and the reverse audit use the same checklist grammar.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const name = /^[a-z0-9][a-z0-9_.-]*$/i;
const marker = /^\[openspec:([a-z0-9][a-z0-9_.-]*):([a-z0-9][a-z0-9_.-]*)#(\d+(?:\.\d+)*|t-[a-f0-9]{20})\]$/i;

export function prose(text) {
  let fence = '';
  return text.split(/\r?\n/).filter(line => {
    const match = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (match && match[1].startsWith(fence) && !match[2].trim()) fence = '';
      return false;
    }
    if (!match) return true;
    fence = match[1];
    return false;
  }).join('\n').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
}

export function checklist(tasks, repo, change) {
  if (!name.test(repo) || !name.test(change)) throw new Error('Invalid repository or change');
  const items = new Map();
  const boxes = /^[ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+\[([xX ])\][ \t]+(\S.*)$/gm;
  for (const [, checked, label] of prose(tasks).matchAll(boxes)) {
    // Legacy lists have unnumbered tasks. Never use a line number or checkbox state as an ID.
    const normalized = label.trim().replace(/[ \t]+/g, ' ');
    const numbered = /^(\d+(?:\.\d+)*)[.)]? +\S/.exec(normalized);
    const id = numbered?.[1] ?? 't-' + createHash('sha256').update(normalized).digest('hex').slice(0, 20);
    const ref = `[openspec:${repo}:${change}#${id}]`;
    if (items.has(ref)) throw new Error('Ambiguous OpenSpec item ID');
    items.set(ref, checked !== ' ');
  }
  if (!items.size) throw new Error('tasks.md must contain at least one actionable task checkbox');
  return items;
}

export function readTasks(root, change, historical = false) {
  if (!name.test(change)) throw new Error('Invalid change');
  const changes = join(realpathSync(root), 'openspec', 'changes');
  let folder = join(changes, change);
  const archive = join(changes, 'archive');
  if (historical && existsSync(archive)) {
    if (realpathSync(archive) !== archive) throw new Error('Unsafe archive path');
    const archived = readdirSync(archive).filter(dir =>
      /^\d{4}-\d{2}-\d{2}-/.test(dir) && dir.slice(11) === change);
    if (archived.length > 1 || (archived.length && existsSync(folder))) throw new Error('Ambiguous archive');
    if (archived.length) folder = join(archive, archived[0]);
  }
  const filename = join(folder, 'tasks.md');
  if (realpathSync(filename) !== filename || !statSync(filename).isFile()) throw new Error('Unsafe checklist path');
  return readFileSync(filename, 'utf8');
}

// Each project maps repository slugs to explicitly trusted local checkouts.
export function validateDescription(description, repositories, historical = false) {
  if (typeof description !== 'string' && description !== null) return { error: 'invalid-description' };
  const refs = prose(description ?? '').split('\n').filter(line => /^\s*\[openspec:/i.test(line));
  if (!refs.length) return { error: 'missing' };
  const known = new Map();
  for (const ref of refs) {
    const match = marker.exec(ref.trimEnd());
    if (!match) return { error: 'malformed' };
    const [, repo, change] = match;
    if (!repositories || !Object.hasOwn(repositories, repo)) return { error: 'unmapped-repository' };
    const key = repo + ':' + change;
    if (!known.has(key)) {
      try {
        const tasks = readTasks(repositories[repo], change, historical);
        known.set(key, checklist(tasks, repo, change));
      } catch {
        return { error: 'unverified-checklist' };
      }
    }
    if (!known.get(key).has(ref.trimEnd())) return { error: 'unresolved-item' };
  }
  return { count: new Set(refs.map(ref => ref.trimEnd())).size };
}
