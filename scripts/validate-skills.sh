#!/bin/bash
set -euo pipefail

ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")/../bin/lib" && pwd)"
python3 -B - "$ROOT" "$LIB" <<'PY'
from pathlib import Path
import json
import re
import sys
from urllib.parse import unquote, urlsplit

sys.path.insert(0, sys.argv[2])
from skill_metadata import parse_skill

root = Path(sys.argv[1]).resolve()
failures = []

def fail(msg: str) -> None:
    failures.append(msg)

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
    if path.name == "SKILL.md":
        fields, text = parse_skill(relative, text, fail)
        for module in fields.get("submodules", []):
            if not (path.parent / module).is_file():
                fail(f"{relative}: missing skill reference {module}")
        generated = portable and fields.get("forged-from") == "openapi"
        if len(lines) > 500 and not generated:
            fail(f"{relative}: {len(lines)} lines (keep SKILL.md under 500)")

    elif lines and lines[0].rstrip() == "---" and not any(line.rstrip() == "---" for line in lines[1:]):
        fail(f"{relative}: missing closing frontmatter delimiter")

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
