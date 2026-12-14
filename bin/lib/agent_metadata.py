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
