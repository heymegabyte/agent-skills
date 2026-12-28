"""Shared offline reader for agent profiles and their sibling aliases."""

from pathlib import Path

from skill_metadata import SkillLoader, yaml


def read_profile(path: Path) -> dict:
    """Read only a leading YAML mapping, preserving the original model string."""
    try:
        resolved = path.resolve(strict=True)
    except RuntimeError as error:
        raise ValueError("invalid profile link") from error
    if resolved.parent != path.parent.resolve() or resolved.suffix != ".md" or not resolved.is_file():
        raise ValueError("expected a sibling Markdown profile")
    with resolved.open(encoding="utf-8-sig") as source:
        if source.readline().rstrip() != "---":
            raise ValueError("missing opening frontmatter delimiter")
        header = []
        for line in source:
            if line.rstrip() == "---":
                break
            header.append(line)
        else:
            raise ValueError("missing closing frontmatter delimiter")
    try:
        fields = yaml.load("".join(header), Loader=SkillLoader)
    except (yaml.YAMLError, RecursionError, OverflowError) as error:
        raise ValueError("invalid agent YAML") from error
    if not isinstance(fields, dict):
        raise ValueError("expected a frontmatter mapping")
    return fields


if __name__ == "__main__":
    import json
    import sys

    # Project only metadata used by the validator and registration inventory.
    directory = Path("../agents")
    if directory.is_symlink() or not directory.is_dir():
        sys.exit(1)
    profiles = []
    for path in sorted(directory.iterdir()):
        if path.suffix != ".md" or path.name == "BACKGROUND-OUTPUT.md":
            continue
        try:
            fields = read_profile(path)
        except (ValueError, OSError):
            profiles.append([path.stem, None])
            continue
        data = {}
        for key in (
            "name",
            "description",
            "model",
            "context",
            "effort",
            "model_fallback",
            "fallback_model",
            "fallback_effort",
            "effort_fallback",
        ):
            value = fields.get(key)
            if isinstance(value, str):
                data[key] = value.strip()
        if "maxTurns" in fields:
            turns = fields["maxTurns"]
            data["maxTurns"] = turns if type(turns) in (int, str) else None
        authority_keys = ("permissionMode", "disallowedTools")
        for key in fields:
            if not isinstance(key, str) or key in authority_keys:
                continue
            normalized = key.strip().replace("-", "").replace("_", "").casefold()
            if normalized in ("permissionmode", "disallowedtools"):
                data["invalidAuthorityKey"] = True
        if "permissionMode" in fields:
            mode = fields["permissionMode"]
            data["permissionMode"] = mode if isinstance(mode, str) else None
        for key in ("tools", "disallowedTools"):
            if key not in fields:
                continue
            values = fields[key]
            if isinstance(values, str):
                values = values.split(",")
            if isinstance(values, list) and values and all(isinstance(v, str) and v.strip() for v in values):
                data[key] = [v.strip() for v in values]
            elif key == "tools":
                data["invalidTools"] = True
            else:
                data[key] = None
        servers = fields.get("mcpServers", [])
        data["references"], data["inline"] = [], []
        for entry in servers if isinstance(servers, list) else [servers]:
            if isinstance(entry, str) and entry.strip():
                data["references"].append(entry.strip())
            elif isinstance(entry, dict) and len(entry) == 1 and isinstance(next(iter(entry.values())), dict):
                name, config = next(iter(entry.items()))
                if (
                    isinstance(name, str)
                    and name.strip()
                    and any(isinstance(config.get(key), str) and config[key].strip() for key in ("command", "url"))
                ):
                    data["inline"].append(name.strip())
                else:
                    data["invalidServer"] = True
            else:
                data["invalidServer"] = True
        profiles.append([path.stem, data])
    print(json.dumps(profiles))
