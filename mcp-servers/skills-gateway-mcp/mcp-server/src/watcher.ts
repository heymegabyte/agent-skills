/**
 * watcher.ts — incremental re-indexing for the skills gateway.
 *
 * The gateway rebuilds its index at startup. Without a watcher, a skill edited
 * mid-session (or a skill added by `git pull`) stays invisible until the server
 * restarts. This module closes that gap with debounced `fs.watch` events folded
 * through {@link reindexPaths}: ordinary file edits re-read one file.
 * Unnamed notifications and structural changes request a full scan.
 *
 * Guarantees
 *  - Reports filesystem errors through `onError`. Callbacks must not throw.
 *  - Debounced, so a branch switch that rewrites 40 files costs one rebuild.
 *  - Falls back to non-recursive watches when the platform refuses recursive
 *    watching. Neither mode can recover events the OS never delivers.
 *  - `close()` is idempotent; a closed watcher never calls `onIndex` again.
 *
 * @module
 */
import fs, { lstatSync, readdirSync, type FSWatcher } from 'node:fs';
import { join, relative } from 'node:path';
import { reindexPaths, type IndexFile } from './index-builder.js';

/** Never indexed by the builder, so a change under these never needs a rebuild. */
const IGNORED_SEGMENTS = new Set(['node_modules', '.git', 'dist', '__pycache__', '.pytest_cache']);
export interface WatchEventInfo {
  mode: 'incremental' | 'full';
  changed: string[];
}

export interface WatchOptions {
  /** Plugin root — the same value passed to `buildIndex`. */
  root: string;
  /** Current index, read at flush time so the caller owns the state. */
  index: () => IndexFile;
  /** Called with the new index after a non-empty change set. */
  onIndex: (next: IndexFile, info: WatchEventInfo) => void;
  /** Quiet period before applying a burst of events. Default 200ms. */
  debounceMs?: number;
  /** Passed to `fs.watch`; default false so a watcher never holds the process open. */
  persistent?: boolean;
  onError?: (error: unknown) => void;
}

export interface IndexWatcher {
  /** Apply any pending changes now, synchronously. Returns true if an index was published. */
  flush: () => boolean;
  /** Currently queued relative paths (test/observability hook). */
  pending: () => string[];
  /** Stop watching. Idempotent. */
  close: () => void;
}

/** Normalize a notification before distinguishing files from directories. */
function visiblePath(rawPath: string | null | undefined): string | null {
  if (!rawPath) return null;
  const rel = String(rawPath).split('\\').join('/').replace(/^\.\//, '');
  if (!rel) return null;
  const segments = rel.split('/');
  if (segments.some((s) => !s || s.startsWith('.') || IGNORED_SEGMENTS.has(s))) return null;
  return rel;
}

/** Filter routine notifications without touching the filesystem. */
export function watchablePath(rawPath: string | null | undefined): string | null {
  const rel = visiblePath(rawPath);
  if (!rel) return null;
  const name = rel.slice(rel.lastIndexOf('/') + 1);
  if (!/\.md$/i.test(name) && name.includes('.')) return null;
  return rel;
}

/** Watch candidate package roots before their markers appear, plus empty subtrees. */
export function fallbackTargets(root: string, index: IndexFile): string[] {
  const trees = new Set(['rules', 'agents', 'commands', 'skills']);
  for (const entry of index.entries) trees.add(entry.path.split('/')[0]);
  const dirs = [root];
  function visit(parent: string): void {
    for (const child of readdirSync(parent, { withFileTypes: true })) {
      const name = child.name;
      if (!child.isDirectory() || name.startsWith('.') || IGNORED_SEGMENTS.has(name)) continue;
      const dir = join(parent, name);
      dirs.push(dir);
      if (parent !== root || trees.has(name) || /^\d\d-/.test(name)) visit(dir);
    }
  }
  visit(root);
  return dirs;
}

/**
 * Start watching a plugin root.
 *
 * The caller owns the index state: `index()` is read at flush time, and
 * `onIndex()` receives the replacement. That keeps this module free of any
 * ownership assumptions and makes it trivially testable.
 */
export function startIndexWatcher(options: WatchOptions): IndexWatcher {
  const debounceMs = options.debounceMs ?? 200;
  const persistent = options.persistent ?? false;
  const pendingPaths = new Set<string>();
  const watchers = new Map<string, FSWatcher>();
  let fallback = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  const clearTimer = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const flush = (): boolean => {
    clearTimer();
    if (closed || pendingPaths.size === 0) return false;
    const changed = [...pendingPaths];
    pendingPaths.clear();
    try {
      const result = reindexPaths(options.root, options.index(), changed);
      if (result.mode === 'noop') return false;
      if (fallback && result.mode === 'full') refresh(result.index);
      if (closed) return false;
      options.onIndex(result.index, { mode: result.mode, changed });
      return true;
    } catch (error) {
      options.onError?.(error);
      return false;
    }
  };

  const onEvent = (rawPath: string | null): void => {
    if (closed) return;
    // A root event has no file identity. The builder treats '.' as structural.
    const rel = rawPath === null ? '.' : watchablePath(rawPath);
    if (!rel) return;
    pendingPaths.add(rel);
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, debounceMs);
    // Never keep the event loop alive just for a pending debounce.
    timer.unref();
  };

  const release = (dir: string, watcher: FSWatcher): void => {
    watchers.delete(dir);
    try {
      watcher.close();
    } catch (error) {
      options.onError?.(error);
    }
  };

  const attach = (dir: string, recursive: boolean): boolean => {
    try {
      const watcher = fs.watch(dir, { recursive, persistent }, (event, filename) => {
        if (closed || watchers.get(dir) !== watcher) return;
        if (!filename) return onEvent(null);
        const path = join(relative(options.root, dir), filename);
        // An editor's temporary file is noise. A dotted directory may contain skills.
        if (event === 'rename' && filename.includes('.') && !watchablePath(path)) {
          const rel = visiblePath(path);
          if (!rel) return;
          try {
            if (lstatSync(join(dir, filename), { throwIfNoEntry: false })?.isDirectory() ||
                options.index().entries.some(entry => entry.path.startsWith(rel + '/'))) onEvent(null);
          } catch (error) {
            options.onError?.(error);
          }
          return;
        }
        onEvent(path);
      });
      watcher.on('error', (error) => {
        if (closed || watchers.get(dir) !== watcher) return;
        release(dir, watcher);
        options.onError?.(error);
        // An errored handle is unusable. Degrade once and rebuild coverage on flush.
        if (recursive) {
          fallback = true;
          onEvent(null);
        }
      });
      watchers.set(dir, watcher);
      return true;
    } catch (error) {
      options.onError?.(error);
      return false;
    }
  };

  const refresh = (index: IndexFile): void => {
    try {
      const targets = fallbackTargets(options.root, index);
      // Directory replacement can leave an old inode behind at the same path.
      for (const [dir, watcher] of watchers) {
        if (dir !== options.root) release(dir, watcher);
      }
      for (const dir of targets) {
        if (!closed && !watchers.has(dir)) attach(dir, false);
      }
    } catch (error) {
      options.onError?.(error);
    }
  };

  fallback = !attach(options.root, true);
  if (fallback) {
    try {
      refresh(options.index());
    } catch (error) {
      options.onError?.(error);
    }
  }

  return {
    flush,
    pending: () => [...pendingPaths],
    close: () => {
      if (closed) return;
      closed = true;
      clearTimer();
      pendingPaths.clear();
      for (const [dir, watcher] of watchers) release(dir, watcher);
    },
  };
}
