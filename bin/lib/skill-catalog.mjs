import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readdirSync, lstatSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';

const parser = fileURLToPath(new URL('./skill_metadata.py', import.meta.url));

function inspect(path) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (info?.isSymbolicLink()) throw new Error('Symlink in skill source ' + path);
  return info;
}

// A nested package can carry runnable helpers and implementation files as
// well as Markdown. Keep those assets out of the reference-document count.
function nestedAssets(root, dir, docs) {
  const assets = [];
  function visit(folder) {
    for (const name of readdirSync(join(root, folder)).sort()) {
      if (name.startsWith('.') || ['node_modules', '__pycache__'].includes(name) || /\.py[co]$/.test(name)) continue;
      const relative = folder + '/' + name;
      const entry = inspect(join(root, relative));
      if (entry?.isDirectory()) visit(relative);
      else if (!entry?.isFile()) throw new Error('Invalid skill asset ' + relative);
      else if (!docs.has(relative)) assets.push(relative);
    }
  }
  visit(dir);
  return assets;
}

export function discoverSkills(root) {
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter(entry => (entry.isDirectory() || entry.isSymbolicLink()) && /^\d\d-/.test(entry.name))
    .map(entry => entry.name);
  dirs.push('openclaw-integration', 'mcp-estate-control-plane', 'paperclip-operations', 'paperclip-stage-verdict');
  // Never traverse the compatibility links in skills/. Only a direct alias of
  // the correspondingly named root skill is a valid link in this directory.
  const nested = join(root, 'skills');
  if (inspect(nested)) {
    const aliases = new Map(dirs.map(dir => [dir.replace(/^\d\d-/, ''), '../' + dir]));
    for (const entry of readdirSync(nested, { withFileTypes: true })) {
      const name = entry.name;
      if (name.startsWith('.') || name === 'node_modules') continue;
      if (entry.isSymbolicLink()) {
        if (readlinkSync(join(nested, name)) !== aliases.get(name)) {
          throw new Error('Unexpected Symlink in skill source skills/' + name);
        }
        continue;
      }
      if (entry.isDirectory()) dirs.push('skills/' + name);
    }
  }
  const paths = dirs.sort().map(dir => dir + '/SKILL.md');
  for (const dir of dirs) {
    if (!inspect(join(root, dir))?.isDirectory() || !inspect(join(root, dir, 'SKILL.md'))?.isFile()) {
      throw new Error('Missing skill source ' + dir + '/SKILL.md');
    }
  }
  const entries = JSON.parse(execFileSync('python3', ['-B', parser, ...paths], {
    cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  }));
  const seen = new Set();
  const flat = new Set();
  return dirs.map((dir, index) => {
    const path = paths[index];
    const { name, description, license = '', compatibility, submodules = [], body } = entries[index];
    if (seen.has(name)) throw new Error('Duplicate skill name in ' + path);
    seen.add(name);
    const flatFile = (dir.startsWith('skills/') ? name : dir) + '.md';
    if (flat.has(flatFile)) throw new Error('Duplicate flat skill filename ' + flatFile);
    flat.add(flatFile);
    const referencePaths = submodules.map(file => {
      const ref = dir + '/' + file;
      if (!inspect(join(root, ref))?.isFile()) {
        throw new Error('Missing skill reference ' + ref);
      }
      return ref;
    });
    const resources = join(root, dir, 'references');
    const directory = inspect(resources);
    if (directory) {
      if (!directory.isDirectory()) throw new Error('Invalid references directory ' + resources);
      for (const file of readdirSync(resources).sort()) {
        if (!file.endsWith('.md')) continue;
        const ref = dir + '/references/' + file;
        if (!inspect(join(root, ref))?.isFile()) throw new Error('Invalid skill reference ' + ref);
        referencePaths.push(ref);
      }
    }
    const assetPaths = dir.startsWith('skills/') ? nestedAssets(root, dir, new Set([path, ...referencePaths])) : [];
    return { dir, path, name, flatFile, description, license, compatibility, referencePaths, assetPaths, body };
  });
}
