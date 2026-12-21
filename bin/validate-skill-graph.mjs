#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// This release graph covers numbered categories and rules. Portable aliases are not pack members.
const projection = String.raw`
import json, re, runpy, sys
from pathlib import Path
parse = runpy.run_path("bin/skill-router.py")["parse_frontmatter"]
from pack_contract import pack_members

def scan():
    entries = []
    for folder in sorted(Path().iterdir()):
        if re.match(r"^[0-9]{2}-", folder.name) and folder.is_dir():
            if folder.is_symlink():
                raise ValueError(f"{folder}: expected a local category")
            entries.append((folder.name, folder / "SKILL.md"))
    for path in sorted(Path("rules").iterdir()):
        if path.suffix == ".md":
            entries.append(("rules/" + path.stem, path))
    nodes = []
    for key, path in entries:
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"{path}: expected a regular source")
        fields, _ = parse(path.read_text(encoding="utf-8"), path)
        nodes.append(dict(id=key, description=bool(fields.get("description")),
                          dependsOn=fields.get("dependsOn", []), pack=fields.get("pack")))
    packs = {name: sorted(ids) for name, ids in pack_members().items()}
    helpers = {}
    for members in packs.values():
        for member in members:
            if member.startswith("bin/"):
                helpers[member] = sum(Path(member + ext).is_file() for ext in ("", ".mjs", ".js", ".ts", ".py", ".sh"))
    return dict(nodes=nodes, packs=packs, helpers=helpers)

try:
    print(json.dumps(scan()))
except (ValueError, OSError) as error:
    sys.exit(str(error))
`;

const scan = spawnSync('python3', ['-B', '-c', projection], {
  cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
});
const errors = [];
const warnings = [];
const nodes = new Map();
const packs = new Map();
if (scan.status !== 0) {
  errors.push({ code: 'invalid-input', message: scan.error?.message || scan.stderr.trim() || 'Graph discovery failed' });
} else {
  const data = JSON.parse(scan.stdout);
  for (const node of data.nodes) nodes.set(node.id, node);
  for (const [name, members] of Object.entries(data.packs)) {
    packs.set(name, new Set(members));
    for (const member of members) {
      const count = member.startsWith('bin/') ? data.helpers[member] : Number(nodes.has(member));
      if (count !== 1) {
        errors.push({ code: count > 1 ? 'ambiguous-pack-member' : 'unknown-pack-member', pack: name + '.yml', member });
      }
    }
  }
}

const packed = new Set([...packs.values()].flatMap(members => [...members]));
for (const node of nodes.values()) {
  for (const dependency of node.dependsOn) {
    if (!nodes.has(dependency)) errors.push({ code: 'missing-dependency', skill: node.id, dependency });
  }
  if (!node.description) warnings.push({ code: 'missing-description', skill: node.id });
  if (node.pack ? !packs.get(node.pack)?.has(node.id) : !packed.has(node.id)) {
    errors.push({ code: 'orphan-skill', skill: node.id, declaredPack: node.pack });
  }
}

// Iterative depth-first search keeps deep chains off the call stack.
const visited = new Set();
for (const id of nodes.keys()) {
  if (visited.has(id)) continue;
  const active = new Map([[id, 0]]);
  const stack = [{ id, next: 0 }];
  while (stack.length) {
    const frame = stack.at(-1);
    const dependencies = nodes.get(frame.id).dependsOn;
    if (frame.next === dependencies.length) {
      active.delete(frame.id);
      visited.add(frame.id);
      stack.pop();
      continue;
    }
    const dependency = dependencies[frame.next++];
    if (!nodes.has(dependency) || visited.has(dependency)) continue;
    if (active.has(dependency)) {
      const chain = stack.slice(active.get(dependency)).map(item => item.id);
      errors.push({ code: 'dependency-cycle', chain: [...chain, dependency] });
    } else {
      active.set(dependency, stack.length);
      stack.push({ id: dependency, next: 0 });
    }
  }
}

const report = { status: errors.length ? 'fail' : 'pass', nodes: nodes.size, errors, warnings };
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const warningCounts = Object.fromEntries([...new Set(warnings.map((item) => item.code))].sort().map((code) => [code, warnings.filter((item) => item.code === code).length]));
  console.log(`${errors.length ? '✗' : '✓'} skill graph: ${nodes.size} nodes, ${errors.length} errors, ${warnings.length} warnings`);
  for (const item of errors) console.error(`  ${item.code}: ${JSON.stringify(item)}`);
  for (const [code, count] of Object.entries(warningCounts)) console.log(`  warning ${code}: ${count}`);
}
process.exitCode = errors.length ? 1 : 0;
