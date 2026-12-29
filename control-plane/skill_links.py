"""Install missing links from the release catalog and preserve owner overrides."""

import importlib.util
import json
import re
from pathlib import Path

spec = importlib.util.spec_from_file_location("skills_doctor", Path(__file__).with_name("skills-doctor.py"))
doctor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(doctor)


def release_sources(root):
    """Use exactly the reviewed directories. Legacy checkouts only have root skills."""
    manifest = root / ".claude-plugin" / "plugin.json"
    if manifest.parent.is_symlink() or manifest.is_symlink():
        raise ValueError("linked skill manifest")
    if not manifest.exists():
        for file in sorted(root.glob("*/SKILL.md")):
            if file.parent.name in ("template", "spec"):
                continue
            try:
                if root not in file.parent.resolve().parents or root not in file.resolve().parents:
                    continue
                doctor.metadata(file)
            except (OSError, ValueError, RuntimeError):
                continue
            yield file.parent
        return
    with doctor.open_regular(manifest) as stream:
        data = stream.read(doctor.MAX_REGISTRY_BYTES + 1)
    if len(data) > doctor.MAX_REGISTRY_BYTES:
        raise ValueError("oversized skill manifest")
    catalog = json.loads(data, object_pairs_hook=doctor.unique_mapping)
    paths = catalog.get("skills") if isinstance(catalog, dict) else None
    if not isinstance(paths, list) or not paths:
        raise ValueError("missing release skill list")
    names, folders = set(), set()
    for path in paths:
        if not isinstance(path, str) or not re.fullmatch(r"\./(?:skills/)?[a-z0-9]+(?:-[a-z0-9]+)*", path):
            raise ValueError("invalid release skill path")
        folder = root / path
        file = folder / "SKILL.md"
        if (folder.name in ("spec", "template") or folder.parent.is_symlink()
                or folder.is_symlink() or file.is_symlink() or not file.is_file()):
            raise ValueError("expected a canonical release skill")
        name, _ = doctor.metadata(file)
        if name in names or folder.name in folders:
            raise ValueError("duplicate skill name or installation directory")
        folders.add(folder.name)
        names.add(name)
        yield folder


def synchronize(root, home):
    root = root.resolve(strict=True)
    home = home.resolve()
    targets = [
        home / folder
        for folder in (
            ".codex/skills",
            ".agents/skills",
            ".claude/skills",
            ".config/opencode/skills",
            ".openclaw/skills",
        )
    ]
    targets.extend(doctor.profiles(home).values())
    for target in targets:
        if home not in target.resolve().parents:
            raise ValueError("skill destination outside home")
    # Validate the entire release before creating any directory or link.
    sources = list(release_sources(root))
    added = 0
    for target in targets:
        target.mkdir(parents=True, exist_ok=True)
        for source in sources:
            link = target / source.name
            try:
                link.symlink_to(source, target_is_directory=True)
            except FileExistsError:
                continue
            added += 1
        for name in ("spec", "template"):
            link = target / name
            if link.is_symlink() and link.readlink() == root / name:
                link.unlink()
    return {"skills": len(sources), "linksAdded": added, "ownerOverridesPreserved": True}
