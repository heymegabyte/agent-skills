#!/usr/bin/env node
// Preview by default. Review selected content before using --apply with a managed instance.
import { closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const MiB = 1024 * 1024;

function options() {
  const string = { type: 'string', multiple: true };
  const { values } = parseArgs({ options: {
    root: string, namespace: string, instance: string, apply: { type: 'boolean', multiple: true },
  } });
  if (Object.values(values).some(items => items.length !== 1)) throw new Error();
  const [root = '.'] = values.root ?? [];
  const [instance = 'agent-skills'] = values.instance ?? [];
  const [namespace = 'default'] = values.namespace ?? [];
  if (!root.trim() || instance.length > 64 || !/^[a-z0-9_]+(?:-[a-z0-9_]+)*$/.test(instance)
      || !/^[a-z0-9](?:[a-z0-9-]{0,26}[a-z0-9])?$/.test(namespace)) throw new Error();
  return { root: resolve(root), instance, namespace, apply: !!values.apply };
}

function snapshot(path, remaining) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > Math.min(10 * MiB, remaining)) throw new Error();
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (!n) throw new Error();
      offset += n;
    }
    const after = fstatSync(fd);
    if (after.size !== stat.size || after.mtimeMs !== stat.mtimeMs) throw new Error();
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return new Blob([bytes], { type: 'text/markdown' });
  } finally {
    closeSync(fd);
  }
}

function prepare(root) {
  if (!lstatSync(root).isDirectory()) throw new Error();
  const paths = [];
  function walk(dir) {
    for (const name of readdirSync(join(root, dir))) {
      const rel = join(dir, name);
      const stat = lstatSync(join(root, rel));
      if (stat.isSymbolicLink()) throw new Error();
      if (stat.isDirectory()) walk(rel);
      else if (/\.md$/i.test(name)) paths.push(rel);
    }
  }
  for (const name of readdirSync(root)) {
    if (name === 'rules' || name === 'commands') {
      if (!lstatSync(join(root, name)).isDirectory()) throw new Error();
      walk(name);
    } else if (['CLAUDE.md', 'CONVENTIONS.md', 'README.md'].includes(name)) {
      paths.push(name);
    } else if (/^\d{2}-/.test(name)) {
      const stat = lstatSync(join(root, name));
      if (stat.isSymbolicLink()) throw new Error();
      if (stat.isDirectory()) paths.push(join(name, 'SKILL.md'));
    }
  }
  if (!paths.length) throw new Error();
  const keys = new Set();
  let remaining = 64 * MiB;
  return paths.sort().map(path => {
    const key = path.replaceAll(sep, '__');
    if (keys.has(key) || [...key].length > 128 || /[\p{Cc}"\\]/u.test(key)) throw new Error();
    keys.add(key);
    const file = snapshot(join(root, path), remaining);
    remaining -= file.size;
    return { path, key, file };
  });
}

async function upload(endpoint, token, namespace, { file, key }) {
  const body = new FormData();
  body.append('file', file, key);
  const res = await fetch(endpoint, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token }, body,
    redirect: 'error', signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error();
  }
  const { success, result, errors } = await res.json();
  if (success !== true || (errors !== undefined && (!Array.isArray(errors) || errors.length))
      || result?.key !== key || typeof result.id !== 'string' || !result.id.trim()
      || (result.namespace != null && result.namespace !== namespace)
      || result.error || result.next_action === 'DELETE'
      || (result.source_id != null && result.source_id !== 'builtin')
      || !['queued', 'running', 'completed'].includes(result.status)) throw new Error();
}

async function main() {
  const { root, instance, namespace, apply } = options();
  const items = prepare(root);
  if (!apply) {
    console.log(JSON.stringify({ mode: 'dry-run', instance, namespace,
      count: items.length, files: items.map(item => item.path) }, null, 2));
    return;
  }
  const account = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN;
  if (!/^[a-f0-9]{32}$/i.test(account ?? '') || !token?.trim()) {
    console.error('Expected a Cloudflare account ID and token for --apply.');
    process.exitCode = 1;
    return;
  }
  const endpoint = 'https://api.cloudflare.com/client/v4/accounts/' + account
    + '/ai-search/namespaces/' + namespace + '/instances/' + instance + '/items';
  let uploaded = 0;
  for (const item of items) {
    try {
      await upload(endpoint, token, namespace, item);
      uploaded++;
    } catch {
      console.error('Upload unconfirmed for ' + JSON.stringify(item.path) + ', confirmed=' + uploaded
        + '. Check built-in storage before retrying.');
      process.exitCode = 1;
      return;
    }
  }
  console.log(JSON.stringify({ mode: 'apply', instance, namespace, uploaded }, null, 2));
}

if (import.meta.main) {
  main().catch(() => {
    console.error('Check --root, --instance, --namespace and Markdown inputs for invalid files, links, size or key conflicts.');
    process.exitCode = 1;
  });
}
