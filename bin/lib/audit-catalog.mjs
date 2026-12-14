import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const bin = resolve(import.meta.dirname, '..');

// Load only the adjacent router, even when --root points to a fixture catalog.
// Keep Python objects from arbitrary custom YAML fields out of the JSON projection.
const scan = String.raw`
import json, re, runpy, sys
from pathlib import Path

router = runpy.run_path(sys.argv[1])
root = Path(sys.argv[2]).resolve(strict=True)
files = [d / "SKILL.md" for d in sorted(root.iterdir())
         if d.is_dir() and (d / "SKILL.md").is_file()]
rules = root / "rules"
if rules.exists():
    files.extend(p for p in sorted(rules.iterdir()) if p.suffix == ".md")
entries = []
for path in files:
    file = path.relative_to(root).as_posix()
    resolved = path.resolve(strict=True)
    if root not in resolved.parents or not resolved.is_file():
        raise ValueError(f"Expected local catalog file: {file}")
    text = resolved.read_text(encoding="utf-8")
    try:
        fields, body = router["parse_frontmatter"](text, file)
    except ValueError:
        entries.append(dict(file=file, invalid=True))
        continue
    if body == text:
        entries.append(dict(file=file, skipped=True))
        continue
    if sys.argv[3] == "authoring":
        legacy = fields.get("depends_on", [])
        if not isinstance(legacy, list) or not all(isinstance(v, str) and v.strip() for v in legacy):
            entries.append(dict(file=file, invalid=True))
        else:
            entries.append(dict(file=file, description=fields.get("description"),
                                dependencies=fields.get("dependsOn", legacy)))
        continue
    always = router["_parse_priority"](fields.get("priority", 3)) == 1 or "*" in fields.get("paths", [])
    tagged = bool(re.search(r"\[(?:MUST|SHOULD|COULD)\]", text, re.IGNORECASE))
    entries.append(dict(file=file, body=body, triggers=fields.get("triggers"), always=always,
                        name=fields.get("name"), hasMoscowTag=tagged))
json.dump(entries, sys.stdout)
`;

export function scanCatalog(root, { authoring = false } = {}) {
  if (!root.trim()) throw new Error('Expected a catalog directory');
  const result = spawnSync('python3', [
    '-B', '-c', scan, join(bin, 'skill-router.py'), resolve(root), authoring ? 'authoring' : 'default',
  ], { cwd: bin, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 30000 });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(result.stderr.trim().split('\n').at(-1) || 'Catalog scan failed');
  }
  const entries = JSON.parse(result.stdout);
  if (!entries.length) throw new Error('No rules or skills found');
  return entries;
}

// Discovery skips quotes. The metadata audit ends the summary window at the first quote.
export function hasIntroduction(body, { stopAtQuote = false } = {}) {
  let title = false;
  let fence;
  let comment = false;
  for (let line of body.split(/\r?\n/)) {
    if (fence) {
      if (fence.test(line)) fence = undefined;
      continue;
    }
    if (!comment) {
      const opener = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
      if (opener) {
        fence = new RegExp(`^ {0,3}${opener[0]}{${opener.length},}\\s*$`);
        continue;
      }
    }
    let visible = '';
    while (line) {
      const mark = comment ? '-->' : '<!--';
      const index = line.indexOf(mark);
      if (!comment) visible += index < 0 ? line : line.slice(0, index);
      if (index < 0) break;
      comment = !comment;
      line = line.slice(index + mark.length);
    }
    if (stopAtQuote && title && /^ {0,3}>/.test(visible)) return false;
    if (/^(?: {4}| {0,3}[>\t])/.test(visible)) continue;
    const heading = /^ {0,3}(#{1,6})(?:\s|$)/.exec(visible);
    if (heading) {
      if (title) return false;
      title = heading[1] === '#';
    } else if (title && /\p{L}/u.test(visible)) {
      return true;
    }
  }
  return false;
}
