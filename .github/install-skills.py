"""Install the composite action's catalog without depending on the caller's checkout."""

import json
import os
import re
import shutil
import tempfile
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1]
CONFIGS = {"codex": "AGENTS.md", "cursor": ".cursorrules", "copilot": ".github/copilot-instructions.md"}
POLICIES = (
    "operational-prompt-hydration.md",
    "shared-product.md",
    "ceo-maturity.md",
    "paperclip-theme-tools-product-review.md",
)
SHARED = (
    "agents",
    "templates",
    "scripts",
    "bin",
    "skills",
    "rules",
    "_packs",
    "_kernel",
    "reference",
    "policies",
    "output-styles",
    "CONVENTIONS.md",
    "_router.md",
    "SKILL_PROFILES.md",
    "llms.txt",
    "platforms.json",
)


def destination(workspace, value):
    relative = Path(value)
    if (
        not relative.parts
        or relative.is_absolute()
        or not value.strip()
        or any(part.lower() in ("..", ".git") for part in relative.parts)
        or not value.isprintable()
    ):
        raise ValueError("Expected a workspace-relative destination")
    path = workspace
    for part in relative.parts:
        if path.exists() and not path.is_dir():
            raise ValueError("Destination parent is not a directory")
        path /= part
        if path.is_symlink():
            raise ValueError("Refusing a linked destination")
    return path


def ignored(directory, names):
    return {
        name
        for name in names
        if name in {".git", "__pycache__", "node_modules"}
        or name.startswith((".env", ".dev.vars"))
        or name.endswith((".pyc", ".pyo"))
    }


def stage_catalog(stage, roots):
    for name in roots:
        source = SOURCE / name
        if source.is_symlink():
            raise ValueError("Unexpected linked source root")
        if name == "policies":
            if not source.is_dir() or any(
                (source / policy).is_symlink() or not (source / policy).is_file()
                for policy in POLICIES
            ):
                raise ValueError("Missing or linked policy")
            (stage / name).mkdir()
            for policy in POLICIES:
                shutil.copy2(source / policy, stage / name / policy)
        elif source.is_dir():
            shutil.copytree(source, stage / name, symlinks=True, ignore=ignored)
        else:
            shutil.copy2(source, stage / name)
    for entry in stage.rglob("*"):
        if entry.is_symlink():
            if Path(os.readlink(entry)).is_absolute() or stage not in entry.resolve(strict=True).parents:
                raise ValueError("Unresolved or external catalog alias")


def matches(stage, target):
    """Avoid following destination aliases while comparing repeat installs."""
    if not target.is_dir() or target.is_symlink():
        return False
    if {p.name for p in stage.iterdir()} != {p.name for p in target.iterdir()}:
        return False
    for source in stage.iterdir():
        other = target / source.name
        if source.is_symlink():
            if not other.is_symlink() or os.readlink(source) != os.readlink(other):
                return False
        elif other.is_symlink():
            return False
        elif source.is_dir():
            if not matches(source, other):
                return False
        elif not other.is_file() or source.read_bytes() != other.read_bytes():
            return False
    return True


def main():
    workspace = Path(os.environ["GITHUB_WORKSPACE"]).resolve(strict=True)
    tool = os.environ["INSTALL_TOOL"]
    if tool not in (*CONFIGS, "all", "claude"):
        raise ValueError("Unsupported tool")
    target = destination(workspace, os.environ["INSTALL_TARGET"])
    configs = []
    for key, name in CONFIGS.items():
        if tool not in (key, "all"):
            continue
        path = destination(workspace, name)
        if target == path or target in path.parents or path in target.parents:
            raise ValueError("Target conflicts with a tool instruction path")
        if path.exists() and not path.is_file():
            raise ValueError("Expected a regular instruction file")
        if not path.exists():
            configs.append(((SOURCE / name).read_bytes(), path))

    manifest = json.loads((SOURCE / ".claude-plugin/plugin.json").read_text())
    if not all(isinstance(value, str) and re.fullmatch(r"\./(?:skills/)?[a-z0-9]+(?:-[a-z0-9]+)*", value)
               for value in manifest["skills"]):
        raise ValueError("Invalid manifest skill path")
    skills = [Path(value) for value in manifest["skills"]]
    if not skills or len(set(skills)) != len(skills):
        raise ValueError("Expected distinct manifest skills")
    for skill in skills:
        entry = SOURCE / skill / "SKILL.md"
        if any((SOURCE / parent).is_symlink() for parent in skill.parents) or entry.parent.is_symlink() or entry.is_symlink() or not entry.is_file():
            raise ValueError("Missing or invalid manifest skill")
    # SHARED already stages skills/ once, including its checked compatibility aliases.
    roots = [skill for skill in skills if len(skill.parts) == 1] + list(SHARED)
    if tool in ("all", "claude"):
        roots.append(".claude-plugin")
    if target == SOURCE or any(SOURCE / root in (target, *target.parents) for root in roots):
        raise ValueError("Destination overlaps a catalog source")
    if target.exists() and not target.is_dir():
        raise ValueError("Expected a directory for the catalog")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        stage = Path(tmp) / "catalog"
        stage.mkdir()
        stage_catalog(stage, roots)
        if target.is_dir() and any(target.iterdir()):
            if not matches(stage, target):
                raise ValueError("Destination already contains different files")
        else:
            stage.rename(target)
    for content, path in configs:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as output:
            output.write(content)
    print(f"Installed {len(skills)} root skills for {tool}.")


if __name__ == "__main__":
    main()
