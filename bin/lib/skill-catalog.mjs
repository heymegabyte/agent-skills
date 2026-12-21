import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

const parser = fileURLToPath(new URL('./skill_metadata.py', import.meta.url));

function inspect(path) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (info?.isSymbolicLink()) throw new Error('Symlink in skill source ' + path);
  return info;
}

export function discoverSkills(root) {
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter(entry => (entry.isDirectory() || entry.isSymbolicLink()) && /^\d\d-/.test(entry.name))
    .map(entry => entry.name);
  dirs.push('openclaw-integration', 'mcp-estate-control-plane', 'paperclip-operations', 'paperclip-stage-verdict');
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
  return dirs.map((dir, index) => {
    const path = paths[index];
    const { name, description, license = '', compatibility, submodules = [], body } = entries[index];
    if (seen.has(name)) throw new Error('Duplicate skill name in ' + path);
    seen.add(name);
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
    return { dir, path, name, description, license, compatibility, referencePaths, body };
  });
}
