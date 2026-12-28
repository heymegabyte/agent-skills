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

# Resolve links in the flat namespace created by bin/sync-run-the-loop.mjs.
def loop_documents(loop):
    manifest = loop / "manifest.json"
    if not manifest.exists():
        if loop.exists():
            fail("run-the-loop/manifest.json: missing loop manifest")
        return {}
    try:
        layout = json.loads(manifest.read_text())
        if (not isinstance(layout, dict) or type(layout.get("version")) is not int
                or layout["version"] != 1 or layout.get("targetDir") != ".claude/run-the-loop"
                or layout.get("templatesDir") != "_templates" or layout.get("sharedDir") != "_shared"):
            raise ValueError("unexpected loop layout")
        documents = {}
        seen = set()
        for kind in ("shared", "templates", "projectOwned"):
            names = layout.get(kind)
            if not isinstance(names, list) or not names:
                raise ValueError(f"missing {kind} list")
            for name in names:
                if (not isinstance(name, str) or not re.fullmatch(r"[\w.-]+\.md", name, re.ASCII)
                        or name.lower() in seen):
                    raise ValueError(f"invalid or duplicate {kind} name")
                seen.add(name.lower())
                if kind == "projectOwned":
                    continue
                source = loop / layout[kind + "Dir"] / name
                if source.is_symlink() or not source.is_file():
                    fail(f"{source.relative_to(root)}: expected regular loop document")
                else:
                    documents[name] = source
        return documents
    except (OSError, ValueError, RecursionError) as error:
        fail(f"run-the-loop/manifest.json: {error}")
        return {}

installed = loop_documents(root / "run-the-loop")

documents = set(root.rglob("*.md")).union(aliases)
llms = root / "llms.txt"
if llms.exists():
    documents.add(llms)
routers = {root / "_router.md", root / "SKILL_PROFILES.md"}
for path in sorted(documents | routers):
    relative = path.relative_to(root)
    if "node_modules" in relative.parts:
        continue
    portable = relative.parts[0] == "skills"
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        fail(f"{relative}: unreadable document ({error})")
        continue
    if installed.get(path.name) == path and not text.strip():
        fail(f"{relative}: empty loop document")
    if path in routers:
        for prefix, slug in re.findall(r"(\d{2})/([A-Za-z0-9-]+)", text):
            if slug not in actual_refs.get(prefix, set()):
                fail(f"{relative}: missing reference {prefix}/{slug}")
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
    if relative.as_posix() == "run-the-loop/_templates/README.md":
        # Only this exact link is rewritten once by sync-run-the-loop.mjs.
        text = text.replace("[operating constitution](../_shared/CONSTITUTION.md)",
                            "[operating constitution](./CONSTITUTION.md)", 1)
    for line in prose(text):
        for match in link.finditer(line):
            ref = match.group(1) or match.group(2)
            try:
                url = urlsplit(ref)
                if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
                    continue
                name = unquote(url.path, errors="strict")
                if "\0" in name:
                    raise ValueError("null byte")
                if installed.get(path.name) == path:
                    sibling = Path(name)
                    if sibling.parent != Path(".") or sibling.name not in installed or name.endswith(("/", "/.")):
                        fail(f"{relative}: broken installed link -> {ref}")
                    continue
                # Legacy root docs contain extensionless placeholder destinations.
                if path != llms and not portable and "/" not in name and "." not in name:
                    continue
                target = (path.parent / name).resolve()
            except (OSError, ValueError, RuntimeError):
                fail(f"{relative}: invalid link -> {ref}")
                continue
            if not target.is_relative_to(root):
                continue
            if not target.exists():
                fail(f"{relative}: broken relative link -> {ref}")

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
