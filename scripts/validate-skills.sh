#!/bin/bash
set -euo pipefail

ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

python3 - "$ROOT" <<'PY'
from pathlib import Path
import json
import re
import sys
from urllib.parse import unquote, urlsplit

try:
    import yaml
except ImportError:
    sys.exit("Skill validation requires PyYAML. Install PyYAML>=6,<7 in your Python environment.")

root = Path(sys.argv[1]).resolve()
failures = []

def fail(msg: str) -> None:
    failures.append(msg)

class SkillLoader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        seen = set()
        for key, _ in node.value:
            name = self.construct_object(key)
            if not isinstance(name, str) or name in seen:
                raise ValueError("expected unique string mapping keys")
            seen.add(name)
        return super().construct_mapping(node, deep)

def check_fields(relative, header, expected):
    try:
        fields = yaml.load("\n".join(header) + "\n", Loader=SkillLoader)
    except (yaml.YAMLError, ValueError, OverflowError, RecursionError) as error:
        fail(f"{relative}: invalid skill YAML ({error})")
        return {}
    if not isinstance(fields, dict):
        fail(f"{relative}: expected a skill metadata mapping")
        return {}
    name = fields.get("name")
    if not isinstance(name, str) or len(name) > 64 or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name):
        fail(f"{relative}: invalid skill name")
    elif expected is not None and name != expected:
        fail(f"{relative}: skill name must match {expected}")
    for field, limit in (("description", 1024), ("compatibility", 500), ("license", None)):
        if field != "description" and field not in fields:
            continue
        value = fields.get(field)
        if not isinstance(value, str) or not value.strip() or (limit and len(value) > limit):
            fail(f"{relative}: expected nonempty {field} text" + (f" up to {limit} characters" if limit else ""))
    metadata = fields.get("metadata", {})
    if not isinstance(metadata, dict) or not all(isinstance(v, str) for v in metadata.values()):
        fail(f"{relative}: metadata must map strings to strings")
    return fields

def skill_slug(relative):
    parent = relative.parent.name
    if relative.parts[0] == ".devin":
        return None
    if len(relative.parts) == 2:
        return re.sub(r"^\d{2}-", "", parent)
    return parent

skill_dirs = sorted(root.glob("[0-9][0-9]-*"))
actual_refs = {}
for skill in skill_dirs:
    prefix = skill.name[:2]
    actual_refs[prefix] = {p.stem for p in skill.glob("*.md") if p.name != "SKILL.md"}

# rglob does not descend through directory aliases. Check their entry points
# explicitly and scan the canonical Markdown once at its source.
aliases = []
for skill in sorted((root / "skills").glob("*")):
    if skill.name.startswith(".") or skill.name == "node_modules":
        continue
    if skill.is_dir() or skill.is_symlink():
        entry = skill / "SKILL.md"
        if not entry.is_file():
            fail(f"{entry.relative_to(root)}: missing skill entry")

        elif skill.is_symlink():
            if entry.resolve().is_relative_to(root):
                aliases.append(entry)
            else:
                fail(f"{entry.relative_to(root)}: skill alias outside repository")

def prose(text):
    # Preserve a placeholder for code-formatted link labels, e.g. [`slug`](...).
    fence = None
    for line in text.splitlines():
        if fence:
            if re.fullmatch(r" {0,3}" + fence + r"[ \t]*", line):
                fence = None
            continue
        marker = re.match(r" {0,3}(`{3,}|~{3,})", line)
        if marker:
            run = marker.group(1)
            fence = run[0] + "{%d,}" % len(run)
            continue
        yield re.sub(r"(`+).*?\1", "_", line)

# Inline Markdown links/images, including angle destinations and optional titles.
link = re.compile(r'''\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)''')

# The loop installer places shared files beside project-owned files.
loop = root / "run-the-loop"
manifest = loop / "manifest.json"
layout = json.loads(manifest.read_text()) if manifest.is_file() else {}

for path in sorted(set(root.rglob("*.md")).union(aliases)):
    relative = path.relative_to(root)
    if "node_modules" in relative.parts:
        continue
    portable = relative.parts[0] == "skills"
    text = path.read_text()
    lines = text.splitlines()
    header = []
    fields = {}
    if lines and lines[0].rstrip() == "---":
        for line in lines[1:]:
            if line.rstrip() == "---":
                if path.name == "SKILL.md":
                    fields = check_fields(relative, header, skill_slug(relative))
                break
            header.append(line)
        else:
            fail(f"{relative}: missing closing frontmatter delimiter")
    elif path.name == "SKILL.md":
        fail(f"{relative}: missing skill frontmatter")

    if path.name == "SKILL.md":
        generated = portable and fields.get("forged-from") == "openapi"
        if len(lines) > 500 and not generated:
            fail(f"{relative}: {len(lines)} lines (keep SKILL.md under 500)")

    if path in aliases:
        continue
    for line in prose(text):
        for match in link.finditer(line):
            ref = match.group(1) or match.group(2)
            url = urlsplit(ref)
            if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
                continue
            name = unquote(url.path)
            # Legacy root docs contain extensionless placeholder destinations.
            if not portable and "/" not in name and "." not in name:
                continue
            # The repository-map template illustrates ADRs supplied by the adopter.
            if relative == Path("templates/repo-map.md") and name.startswith("docs/adr/"):
                continue
            target = (path.parent / name).resolve()
            if layout and path.parent == loop / layout["templatesDir"]:
                if target.parent == path.parent and target.name in layout["projectOwned"]:
                    continue
                if target.parent == path.parent and target.name in layout["shared"]:
                    target = loop / layout["sharedDir"] / target.name
            try:
                target.relative_to(root)
            except ValueError:
                continue
            if not target.exists():
                fail(f"{relative}: broken relative link -> {ref}")

for file_name in ("_router.md", "SKILL_PROFILES.md"):
    text = (root / file_name).read_text()
    for prefix, slug in re.findall(r"(\d{2})/([A-Za-z0-9-]+)", text):
        if slug not in actual_refs.get(prefix, set()):
            fail(f"{file_name}: missing reference {prefix}/{slug}")

llms = root / "llms.txt"
if llms.exists():
    text = llms.read_text()
    for match in re.finditer(r"\[[^\]]+\]\(([^)#]+)\)", text):
        ref = match.group(1)
        if ref.startswith(("http://", "https://", "/")):
            continue
        target = (llms.parent / ref).resolve()
        try:
            target.relative_to(root)
        except ValueError:
            continue
        if not target.exists():
            fail(f"llms.txt: broken link -> {ref}")

if failures:
    print("Skill validation failed:", file=sys.stderr)
    for item in failures:
        print(f"- {item}", file=sys.stderr)
    sys.exit(1)

print("Skill validation passed.")
PY

# A release archive has no Git metadata. Only an explicit content-only check
# may omit the separate Git-bound instruction projection verification.
if [[ ${2:-} == --archive-content ]]; then
  exit 0
fi

SOURCE_REVISION=$(git -C "$ROOT" rev-parse HEAD)
node --experimental-strip-types "$ROOT/bin/gen-harness-manifests.mjs" \
  --check-publish-instructions \
  --source-root "$ROOT" \
  --expected-revision "$SOURCE_REVISION"
