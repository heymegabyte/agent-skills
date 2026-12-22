import { randomUUID } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export class DeliveryOutputError extends Error {}

interface OutputFile {
  path: string;
  content: string;
}

function checkDirectory(path: string) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (info && !info.isDirectory()) throw new DeliveryOutputError('Expected an unlinked output directory');
}

function publish(files: OutputFile[], inputs: readonly string[]) {
  const protectedFiles = inputs.map(path => statSync(path, { bigint: true }));
  const staged = new Map<string, string>();
  for (const { path } of files) {
    const target = lstatSync(path, { bigint: true, throwIfNoEntry: false });
    if (!target) continue;
    if (!target.isFile()) throw new DeliveryOutputError('Output must be a regular file, not a link or directory');
    if (protectedFiles.some(input => input.dev === target.dev && input.ino === target.ino)) {
      throw new DeliveryOutputError('Output conflicts with an input file');
    }
  }

  // Stage every file before replacing any destination. The caller orders the ledger last.
  try {
    for (const { path, content } of files) {
      const parent = dirname(path);
      mkdirSync(parent, { recursive: true });
      const temporary = join(parent, '.delivery-' + randomUUID());
      const fd = openSync(temporary, 'wx', 0o600);
      staged.set(temporary, path);
      try {
        writeFileSync(fd, content);
      } finally {
        closeSync(fd);
      }
    }
    for (const [temporary, target] of staged) {
      renameSync(temporary, target);
      staged.delete(temporary);
    }
  } finally {
    for (const temporary of staged.keys()) rmSync(temporary, { force: true });
  }
}

export function writeDeliveryReport(output: string, content: string, inputs: readonly string[]) {
  const name = basename(output);
  if (!name || name === '.' || name === '..' || /[\\/]$/.test(output)) {
    throw new DeliveryOutputError('Expected a report filename');
  }
  const parent = realpathSync.native(dirname(output));
  publish([{ path: join(parent, name), content }], inputs);
}

export function writeDeliveryFiles(output: string, files: OutputFile[], inputs: readonly string[]) {
  if (!output.trim() || output === '-') throw new DeliveryOutputError('Expected a bundle directory');
  const names = new Set<string>();
  for (const { path } of files) {
    if (!/^(?:(?:proposal|design|tasks)\.md|specs\/[A-Za-z][A-Za-z0-9._:-]{2,127}\/spec\.md|delivery-trace\.json)$/.test(path)
      || names.has(path)) throw new DeliveryOutputError('Invalid or duplicate bundle destination');
    names.add(path);
  }
  checkDirectory(output);
  mkdirSync(output, { recursive: true });
  const root = realpathSync.native(output);
  const destinations = files.map(({ path, content }) => {
    const parts = path.split('/');
    let parent = root;
    for (const part of parts.slice(0, -1)) {
      parent = join(parent, part);
      checkDirectory(parent);
    }
    return { path: join(root, path), content };
  });
  publish(destinations, inputs);
}
