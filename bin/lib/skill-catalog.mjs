import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Release sources use single-line scalar fields and a block list of local Markdown files.
function scalar(block, key) {
  const value = block.match(new RegExp('^' + key + ':[ \\t]*(.*)$', 'm'))?.[1].trim() ?? '';
  if (value.startsWith('"')) return JSON.parse(value);
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  if (/^[>|]/.test(value)) throw new Error('Use a single line for ' + key);
  return value;
}

export function discoverSkills(root) {
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^\d\d-/.test(entry.name))
    .map(entry => entry.name);
  dirs.push('openclaw-integration', 'mcp-estate-control-plane', 'paperclip-stage-verdict');
  const seen = new Set();
  return dirs.sort().map(dir => {
    const path = dir + '/SKILL.md';
    const src = readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');
    const header = src.match(/^---\n([\s\S]*?)\n---\n/);
    if (!header) throw new Error('Missing frontmatter in ' + path);
    const block = header[1];
    const name = scalar(block, 'name');
    const description = scalar(block, 'description');
    if (name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || seen.has(name)) {
      throw new Error('Invalid or duplicate skill name in ' + path);
    }
    seen.add(name);
    if (!description || [...description].length > 1024) throw new Error('Invalid description in ' + path);
    const lines = block.split('\n');
    const start = lines.findIndex(line => line.startsWith('submodules:'));
    const referencePaths = [];
    if (start >= 0) {
      if (lines[start].trim() !== 'submodules:') throw new Error('Expected a block list in ' + path);
      for (const line of lines.slice(start + 1)) {
        if (!line.trim()) continue;
        if (!/^\s/.test(line)) break;
        const file = line.match(/^  - ([a-zA-Z0-9_.-]+\.md)$/)?.[1];
        if (!file) throw new Error('Invalid submodule in ' + path + ' ' + line);
        const ref = dir + '/' + file;
        if (referencePaths.includes(ref) || !statSync(join(root, ref), {throwIfNoEntry:false})?.isFile()) {
          throw new Error('Missing or duplicate skill reference ' + ref);
        }
        referencePaths.push(ref);
      }
    }
    const resources = join(root, dir, 'references');
    if (statSync(resources, {throwIfNoEntry: false})?.isDirectory()) {
      for (const entry of readdirSync(resources, {withFileTypes:true}).sort((a,b) => a.name.localeCompare(b.name))) {
        if (entry.isFile() && entry.name.endsWith('.md')) referencePaths.push(dir + '/references/' + entry.name);
      }
    }
    return { dir, path, name, description, license: scalar(block, 'license'), referencePaths, body: src.slice(header[0].length) };
  });
}
