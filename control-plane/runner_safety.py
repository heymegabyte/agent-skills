"""Inspect runner hook references without printing environment values."""

import argparse
import json
import os
import re
import shlex
import tempfile
from pathlib import Path

HOOKS = {"ACTIONS_RUNNER_HOOK_JOB_STARTED", "ACTIONS_RUNNER_HOOK_JOB_COMPLETED"}


def read_regular(path):
    info = path.lstat()
    if not path.is_file() or path.is_symlink() or info.st_nlink != 1 or info.st_size > 1024 * 1024:
        raise ValueError("unsafe hook input")
    return path.read_bytes().decode("utf-8")


def hook_issue(raw):
    try:
        words = shlex.split(raw)
        if len(words) != 1 or not Path(words[0]).is_absolute():
            raise ValueError("invalid hook")
        text = read_regular(Path(words[0]))
    except (OSError, ValueError):
        return "unverified-hook"
    if "GITHUB_ENV" in text and re.search(r"\binfisical\s+export\b", text):
        return "bulk-secret-export-to-actions-environment"
    return None


def replace_env(path, original, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(content.encode())
            stream.flush()
            os.fsync(stream.fileno())
            if read_regular(path) != original:
                raise ValueError("environment changed")
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def audit(ai, repair=False):
    findings = []
    root = ai / "runners"
    if root.is_symlink() or (root.exists() and not root.is_dir()):
        return {"ok": False, "findings": [{"issue": "unsafe-runner-root"}]}
    try:
        workers = sorted(p for p in root.iterdir() if p.name.startswith("worker-"))
    except FileNotFoundError:
        workers = []
    except OSError:
        return {"ok": False, "findings": [{"issue": "unreadable-runner-root"}]}
    for directory in workers:
        envfile = directory / ".env"
        try:
            if directory.is_symlink() or not directory.is_dir():
                raise ValueError("unsafe directory")
            if not envfile.exists() and not envfile.is_symlink():
                continue
            original = read_regular(envfile)
        except (OSError, ValueError):
            findings.append({"runner": directory.name, "issue": "unsafe-environment", "removed": False})
            continue
        keep = []
        for line in original.splitlines(keepends=True):
            key, separator, raw = line.partition("=")
            key = key.strip()
            issue = hook_issue(raw.strip()) if separator and key in HOOKS else None
            remove = repair and issue == "bulk-secret-export-to-actions-environment"
            if issue:
                findings.append(
                    {
                        "runner": directory.name,
                        "environmentKey": key,
                        "issue": issue,
                        "removed": remove,
                        "restartRequired": remove,
                    }
                )
            if not remove:
                keep.append(line)
        content = "".join(keep)
        if repair and content != original:
            replace_env(envfile, original, content)
    return {
        "ok": all(row["removed"] for row in findings),
        "findings": findings,
        "scope": "Known bulk Infisical export hooks and unreadable references only",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument(
        "--repair", action="store_true", help="Remove known leaking hook references; restart idle runners afterward"
    )
    parser.add_argument("--ai", type=Path, default=Path.home() / "ai")
    args = parser.parse_args()
    report = audit(args.ai, args.repair)
    print(json.dumps(report, indent=2))
    raise SystemExit(0 if report["ok"] else 1)
