#!/usr/bin/env node
/** Local retention override for ~/.claude. Run without arguments to preview.
 * --apply permanently prunes whole history sessions older than 30 days or
 * beyond 100 MiB, and keeps the newest 20 entries in each backup directory.
 * Entries containing hard-linked files, symlinks or special files are skipped.
 * Stop concurrent writers before applying. Pruned snapshots cannot be rewound.
 */
import { lstatSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const root = join(homedir(), '.claude');
const limit = 100 * 1048576;
const format = bytes => (bytes / 1048576).toFixed(1) + ' MiB';

function directory(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw new Error('Refusing redirected or invalid directory: ' + path);
  return stat;
}

function inspect(path) {
  const stat = lstatSync(path);
  // Unlinking one name changes ctime for all remaining names of that inode.
  if (stat.isFile() && stat.nlink !== 1) return null;
  if (stat.isFile()) return { path, stat, bytes: stat.size, newest: stat.mtimeMs };
  if (!stat.isDirectory()) return null;
  const children = readdirSync(path).map(name => inspect(join(path, name)));
  // A partial tree must never become a deletion candidate.
  if (children.includes(null)) return null;
  let newest = children.length ? -Infinity : stat.mtimeMs;
  let bytes = 0;
  for (const child of children) {
    newest = Math.max(newest, child.newest);
    bytes += child.bytes;
  }
  return { path, stat, children, bytes, newest };
}

function plan(name, cutoff) {
  const path = join(root, name);
  const stat = directory(path);
  if (!stat) return null;
  const history = name === 'file-history';
  const reportOnly = name === 'cache' || name === 'paste-cache';
  const names = readdirSync(path);
  const entries = names.map(file => inspect(join(path, file))).filter(Boolean);
  const time = item => history ? item.newest : item.stat.mtimeMs;
  entries.sort((a, b) => time(b) - time(a) || a.path.localeCompare(b.path));
  let kept = 0;
  const remove = [];
  for (const [index, item] of entries.entries()) {
    const expired = history ? item.newest < cutoff || kept + item.bytes > limit : index >= 20;
    if (!reportOnly && expired) remove.push(item);
    else kept += item.bytes;
  }
  return { path, name, stat, kept, remove, reportOnly, skipped: names.length - entries.length };
}

function unchanged({ path, stat }) {
  const current = lstatSync(path);
  if (current.dev !== stat.dev || current.ino !== stat.ino || current.mode !== stat.mode ||
      (stat.isFile() && current.ctimeMs !== stat.ctimeMs)) throw new Error('Cleanup target changed: ' + path);
}

function prune(item, parents) {
  parents.forEach(unchanged);
  unchanged(item);
  if (!item.children) return unlinkSync(item.path);
  for (const child of item.children) prune(child, [...parents, item]);
  unchanged(item);
  rmdirSync(item.path);
}

function main(args) {
  if (args.length > 1 || (args.length && args[0] !== '--apply')) throw new Error('Usage: gc-claude-home.mjs [--apply]');
  const apply = args.length === 1;
  const stat = directory(root);
  if (!stat) return;
  const cutoff = Date.now() - 30 * 86400000;
  const plans = ['file-history', 'backups', '_agentskills-backups', 'cache', 'paste-cache']
    .map(name => plan(name, cutoff)).filter(Boolean);
  console.log(apply ? 'APPLYING local retention' : 'DRY-RUN (use --apply to prune)');
  let total = 0;
  for (const group of plans) {
    const { name, kept, remove, reportOnly, skipped } = group;
    if (apply) for (const item of remove) prune(item, [{ path: root, stat }, group]);
    const bytes = remove.reduce((sum, item) => sum + item.bytes, 0);
    total += bytes;
    console.log(name + ': ' + format(kept) + (reportOnly ? ' (informational)' :
      ' kept, ' + remove.length + ' entries ' + (apply ? 'removed' : 'removable') + ', ' + format(bytes)) + (skipped ? ', ' + skipped + ' skipped' : ''));
  }
  console.log('TOTAL logical size ' + (apply ? 'removed' : 'removable') + ': ' + format(total));
}

if (import.meta.main) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
