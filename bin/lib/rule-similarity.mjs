import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

// Read the adjacent checkout using the same metadata and pack parsers as routing and validation.
const scan = String.raw`
import sys
if sys.path and not sys.path[0]:
    sys.path.pop(0)
import json, runpy
from pathlib import Path
router = runpy.run_path("bin/skill-router.py")
from pack_contract import pack_members

for directory, suffix in (("rules", ".md"), ("_packs", ".yml")):
    folder = Path(directory)
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError(f"Expected local directory: {directory}")
    for entry in folder.glob("*" + suffix):
        if entry.is_symlink() or not entry.is_file():
            raise ValueError(f"Expected local file: {entry}")
rules = {}
priorities = {}
for path in sorted(Path("rules").glob("*.md")):
    if path.name == "CHANGELOG.md":
        continue  # The core pack ships history alongside policy.
    fields, body = router["parse_frontmatter"](path.read_text(encoding="utf-8"), str(path))
    rules[path.stem] = body
    priorities[path.stem] = router["_parse_priority"](fields.get("priority", 0))
if not rules:
    raise ValueError("No rules found")
packs = {}
for name, members in pack_members().items():
    slugs = sorted(m[6:] for m in members if m.startswith("rules/"))
    if "CHANGELOG" in slugs and Path("rules/CHANGELOG.md").is_file():
        slugs.remove("CHANGELOG")
    for slug in slugs:
        if slug not in rules:
            raise ValueError(f"{name}: missing rule {slug}")
    packs[name] = slugs
print(json.dumps([rules, packs, priorities], ensure_ascii=False))
`;

function trigrams(body) {
  const chars = [...body.trim().replace(/\s+/gu, ' ').toLowerCase().normalize('NFC')];
  const grams = new Set();
  for (let i = 2; i < chars.length; i++) grams.add(chars[i - 2] + chars[i - 1] + chars[i]);
  return grams;
}

export function similarity(a, b) {
  if (a.size > b.size) return similarity(b, a);
  if (!a.size) return 0;
  let common = 0;
  for (const gram of a) if (b.has(gram)) common++;
  return common / (a.size + b.size - common);
}

export function report(render, { select = false, impact = false } = {}) {
  try {
    const options = { json: { type: 'boolean' } };
    if (select) options.rule = { type: 'string', multiple: true };
    const { values } = parseArgs({ options });
    const target = values.rule?.[0];
    if (values.rule && (values.rule.length !== 1 || !/^[a-zA-Z0-9_-]+$/.test(target)))
      throw new Error('Expected one --rule slug');
    const result = spawnSync('python3', ['-E', '-B', '-X', 'utf8', '-c', scan], {
      cwd: resolve(import.meta.dirname, '../..'),
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 32 * 1024 * 1024,
    });
    if (result.error) throw result.error;
    if (result.status !== 0)
      throw new Error(result.stderr.trim().split('\n').at(-1) || 'Catalog scan failed');
    const [bodies, members, priorities] = JSON.parse(result.stdout);
    const rules = new Map(
      Object.keys(bodies)
        .sort()
        .map((slug) => [
          slug,
          {
            slug,
            owners: new Set(),
            ...(impact
              ? { body: bodies[slug], priority: priorities[slug] }
              : { grams: trigrams(bodies[slug]) }),
          },
        ]),
    );
    if (target && !rules.has(target)) throw new Error('Unknown rule: ' + target);
    const packs = Object.keys(members)
      .sort()
      .map((name) => {
        const entries = members[name].map((slug) => rules.get(slug));
        for (const rule of entries) rule.owners.add(name);
        return { name, entries };
      });
    render({ rules: [...rules.values()], packs, target, json: values.json });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
