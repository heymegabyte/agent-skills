"""Install missing links from top-level shared skills and preserve owner overrides."""

import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("skills_doctor", Path(__file__).with_name("skills-doctor.py"))
doctor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(doctor)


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
    sources = []
    for file in sorted(root.glob("*/SKILL.md")):
        if file.parent.name in ("template", "spec"):
            continue
        try:
            if root not in file.parent.resolve().parents or root not in file.resolve().parents:
                continue
            doctor.metadata(file)
        except (OSError, ValueError, RuntimeError):
            continue
        sources.append(file.parent)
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
