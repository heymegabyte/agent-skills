import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const bin = resolve(import.meta.dirname, '..');

// Load only the adjacent router, even when --root points to a fixture catalog.
// Keep Python objects from arbitrary custom YAML fields out of the JSON projection.
const scan = String.raw`
import json, os, re, runpy, sys
from pathlib import Path

root = Path(sys.argv[2]).resolve(strict=True)
os.environ["AGENT_SKILLS_ROOT"] = str(root)
router = runpy.run_path(sys.argv[1])
routed = sys.argv[3] in ("triggers", "priority")
folders = sorted(root.iterdir())
if routed:
    folders = [d for d in folders if not d.name.startswith(".") and d.name not in ("skills", "node_modules")]
files = [d / "SKILL.md" for d in folders
         if d.is_dir() and (d / "SKILL.md").is_file()]
portable = set()
if routed:
    canonical = [(path, "skill", path.parent.name) for path in files]
    portable = {path for path, _, _ in router["portable_entries"](canonical)}
    files.extend(sorted(portable))
rules = root / "rules"
if sys.argv[3] == "priority":
    if not rules.is_dir() or rules.is_symlink():
        raise ValueError("Expected a local rules directory")
    for folder in folders:
        path = folder / "SKILL.md"
        if folder.is_dir() and (path.is_symlink() or (path.exists() and not path.is_file())):
            raise ValueError(f"Expected a regular skill file: {folder.name}/SKILL.md")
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
    if routed:
        if path in portable and fields.get("name") != path.parent.name:
            raise ValueError(f"{file}: portable skill name must match its directory")
        if sys.argv[3] == "priority":
            item = dict(file=file)
            if "priority" in fields:
                value = fields["priority"]
                item.update(raw=str(value), valid=type(value) is int and value >= 1)
            entries.append(item)
        else:
            entries.append(dict(file=file, triggers=fields.get("triggers")))
        continue
    if body == text and sys.argv[3] != "authoring":
        entries.append(dict(file=file, skipped=True))
        continue
    if sys.argv[3] == "authoring":
        legacy = fields.get("depends_on", [])
        if not isinstance(legacy, list) or not all(isinstance(v, str) and v.strip() for v in legacy):
            entries.append(dict(file=file, invalid=True))
        else:
            heading = next((line[2:].strip() for line in body.splitlines() if line.startswith("# ")), "")
            entries.append(dict(file=file, description=fields.get("description"), heading=heading,
                                dependencies=fields.get("dependsOn", legacy)))
        continue
    always = router["_parse_priority"](fields.get("priority", 3)) == 1 or "*" in fields.get("paths", [])
    tagged = bool(re.search(r"\[(?:MUST|SHOULD|COULD)\]", text, re.IGNORECASE))
    entries.append(dict(file=file, body=body, triggers=fields.get("triggers"), always=always,
                        name=fields.get("name"), hasMoscowTag=tagged))
if sys.argv[3] == "authoring":
    matrix = root / "evals" / "router-routing-cases.json"
    if matrix.is_symlink() or matrix.parent.is_symlink():
        raise ValueError("Expected a local routing fixture")
    if matrix.exists():
        if not matrix.is_file():
            raise ValueError("Expected a routing fixture file")
        # Only run the installed validator. The selected catalog contributes data.
        validate = runpy.run_path(str(Path(sys.argv[1]).with_name("eval-skill-router.py")))["load_cases"]
        def identifier(entry):
            path = Path(entry["file"])
            return path.with_suffix("").as_posix() if path.parent.name == "rules" else path.parent.name
        cases = validate(matrix, {identifier(entry) for entry in entries})
        targets = {key for case in cases for field in ("required", "required_trigger_matches")
                   for key in case.get(field, [])}
        for entry in entries:
            entry["sharedRouting"] = identifier(entry) in targets
json.dump(entries, sys.stdout)
`;

export function scanCatalog(root, { authoring = false, triggersOnly = false, priorityOnly = false } = {}) {
  if (!root.trim()) throw new Error('Expected a catalog directory');
  const mode = priorityOnly ? 'priority' : triggersOnly ? 'triggers' : authoring ? 'authoring' : 'default';
  const result = spawnSync('python3', [
    '-B', '-c', scan, join(bin, 'skill-router.py'), resolve(root), mode,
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
