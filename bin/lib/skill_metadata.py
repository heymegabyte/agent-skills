"""Shared release parser for the validator and catalog generators."""

import json
import re
import sys
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("Routing and skill validation require PyYAML. Install PyYAML>=6,<7 in your Python environment.")


class SkillLoader(getattr(yaml, "CSafeLoader", yaml.SafeLoader)):
    def construct_mapping(self, node, deep=False):
        seen = set()
        for key, _ in node.value:
            name = self.construct_object(key)
            if not isinstance(name, str) or name in seen:
                raise ValueError("expected unique string mapping keys")
            seen.add(name)
        return super().construct_mapping(node, deep)


def reject(message):
    raise ValueError(message)


def decode_header(relative, header, fail=reject):
    """Decode only the leading mapping and validate the fields consumed by the hook."""
    fields = yaml.load("\n".join(header) + "\n", Loader=SkillLoader)
    if not isinstance(fields, dict):
        raise ValueError(f"{relative}: expected a metadata mapping")
    for key in ("triggers", "paths", "dependsOn"):
        value = fields.get(key, [])
        if not isinstance(value, list) or not all(isinstance(item, str) and item.strip() for item in value):
            fail(f"{relative}: expected nonempty strings in {key}")
    for key in ("name", "description", "pack"):
        if key in fields and (not isinstance(fields[key], str) or not fields[key].strip()):
            fail(f"{relative}: expected nonempty {key} text")
    priority = fields.get("priority", 3)
    if type(priority) not in (int, str):
        fail(f"{relative}: expected a priority number or label")
    return fields


def check_fields(relative, header, expected, fail):
    try:
        fields = decode_header(relative, header, fail)
    except (yaml.YAMLError, ValueError, OverflowError, RecursionError) as error:
        fail(f"{relative}: invalid skill YAML ({error})")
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
    references = fields.get("submodules", [])
    if not isinstance(references, list) or not all(
        isinstance(file, str) and re.fullmatch(r"[a-zA-Z0-9_.-]+\.md", file) and file != "SKILL.md"
        for file in references
    ):
        fail(f"{relative}: expected a list of local Markdown submodules")
        fields.pop("submodules", None)
    elif len(set(references)) != len(references):
        fail(f"{relative}: duplicate submodule")
    return fields


def skill_slug(relative):
    parent = relative.parent.name
    if relative.parts[0] == ".devin":
        return None
    if len(relative.parts) == 2:
        return re.sub(r"^\d{2}-", "", parent)
    return parent


def parse_skill(relative, text, fail):
    lines = text.splitlines(keepends=True)
    if not lines or lines[0].rstrip() != "---":
        fail(f"{relative}: missing skill frontmatter")
        return {}, text
    for end, line in enumerate(lines[1:], 1):
        if line.rstrip() == "---":
            header = [part.rstrip("\r\n") for part in lines[1:end]]
            fields = check_fields(relative, header, skill_slug(relative), fail)
            return fields, "".join(lines[end + 1 :])
    fail(f"{relative}: missing closing frontmatter delimiter")
    return {}, text


def catalog(paths, *, triggers_only=False):
    result = []
    errors = []
    for path in paths:
        fields, body = parse_skill(path, path.read_text(encoding="utf-8"), errors.append)
        if not errors:
            if triggers_only:
                result.append(fields.get("triggers", []))
                continue
            # Custom YAML fields may contain non-JSON types. Only return projected fields.
            item = {
                k: fields[k] for k in ("name", "description", "license", "compatibility", "submodules") if k in fields
            }
            result.append(dict(item, body=body))
    if errors:
        sys.exit("\n".join(errors))
    json.dump(result, sys.stdout)


if __name__ == "__main__":
    only = sys.argv[1:2] == ["--triggers-only"]
    catalog(map(Path, sys.argv[2:] if only else sys.argv[1:]), triggers_only=only)
