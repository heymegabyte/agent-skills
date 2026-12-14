import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const parser = fileURLToPath(new URL('./skill_metadata.py', import.meta.url));

export function discoverSkills(root) {
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^\d\d-/.test(entry.name))
    .map(entry => entry.name);
  dirs.push('openclaw-integration', 'mcp-estate-control-plane', 'paperclip-operations', 'paperclip-stage-verdict');
  const paths = dirs.sort().map(dir => dir + '/SKILL.md');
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
      if (!statSync(join(root, ref), { throwIfNoEntry: false })?.isFile()) {
        throw new Error('Missing skill reference ' + ref);
      }
      return ref;
    });
    const resources = join(root, dir, 'references');
    if (statSync(resources, {throwIfNoEntry: false})?.isDirectory()) {
      for (const entry of readdirSync(resources, {withFileTypes:true}).sort((a,b) => a.name.localeCompare(b.name))) {
        if (entry.isFile() && entry.name.endsWith('.md')) referencePaths.push(dir + '/references/' + entry.name);
      }
    }
    return { dir, path, name, description, license, compatibility, referencePaths, body };
  });
}
