#!/usr/bin/env python3
"""Preview with --dry-run. By default write local callers. Only use --push for a separately authorized rollout."""

import argparse
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from fleet import AI, manifest

CALLER = ".github/workflows/run-the-loop.yml"
SHARED = "heymegabyte/agent-skills"


def render(repository, revision):
    return f"""name: Run the Loop

on:
  workflow_dispatch:
    inputs:
      runtime:
        description: Official native CLI route
        type: choice
        options: [codex, claude, deepseek]
        default: codex
      objective:
        description: Optional focus for this one loop
        type: string
        default: ''

permissions:
  contents: read

jobs:
  loop:
    uses: heymegabyte/agent-skills/.github/workflows/run-the-loop.yml@{revision}
    with:
      runtime: ${{{{ inputs.runtime || 'codex' }}}}
      project: {repository}
      shared-revision: '{revision}'
      runner-labels: '["self-hosted","linux","ubuntu","persistent","proxmox-vm","agent","codex"]'
      objective: ${{{{ inputs.objective || '' }}}}
"""


def targets():
    rows = manifest()["projects"]
    seen = set()
    enabled = []
    for row in rows:
        name = row["repository"]
        if not isinstance(name, str) or not re.fullmatch(r"heymegabyte/[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}", name):
            raise ValueError("Invalid fleet repository")
        if name.lower() in seen or name.lower() == SHARED or type(row.get("enabled")) is not bool:
            raise ValueError("Expected unique project identities and explicit boolean enablement")
        seen.add(name.lower())
        if row["enabled"]:
            enabled.append((name, AI / "repos" / name.split("/")[1]))
    if not enabled:
        raise ValueError("No enabled projects")
    return enabled


def run(local, *args):
    result = subprocess.run(
        args,
        cwd=local,
        stdin=subprocess.DEVNULL,
        capture_output=True,
        timeout=120,
        env={
            k: v
            for k, v in os.environ.items()
            if k
            not in {
                "GIT_DIR",
                "GIT_WORK_TREE",
                "GIT_INDEX_FILE",
                "GIT_COMMON_DIR",
                "GIT_OBJECT_DIRECTORY",
                "GIT_ALTERNATE_OBJECT_DIRECTORIES",
            }
        }
        | {"GIT_TERMINAL_PROMPT": "0", "GH_PROMPT_DISABLED": "1"}
        | ({"GIT_OPTIONAL_LOCKS": "0", "GIT_NO_LAZY_FETCH": "1"} if args[:2] == ("git", "status") else {}),
    )
    if result.returncode:
        raise RuntimeError(f"{local.name}: {args[0]} {args[1]} failed, inspect checkout and credentials")
    return result.stdout


def git(local, *args):
    return run(local, "git", *args).decode().rstrip("\n")


def origin(local, repository):
    allowed = {
        prefix + repository + suffix
        for prefix in ("https://github.com/", "git@github.com:", "ssh://git@github.com/")
        for suffix in ("", ".git")
    }
    for mode in ([], ["--push"]):
        if git(local, "remote", "get-url", *mode, "--all", "origin") not in allowed:
            raise ValueError(f"{repository}: unexpected origin")


def remote_head(local):
    line = git(local, "ls-remote", "--exit-code", "origin", "refs/heads/main")
    revision, ref = line.split("\t")
    if not re.fullmatch("[0-9a-f]{40}", revision) or ref != "refs/heads/main":
        raise ValueError("Invalid remote main response")
    return revision


def check_shared(revision):
    endpoint = f"repos/{SHARED}"
    for route, query, expected in [
        (f"commits/{revision}", ".sha", revision),
        (f"contents/{CALLER}?ref={revision}", ".type", "file"),
    ]:
        if (
            run(AI, "gh", "api", "--hostname", "github.com", f"{endpoint}/{route}", "--jq", query).decode().strip()
            != expected
        ):
            raise ValueError("Shared workflow revision was not confirmed")


def inspect_target(repository, local, push, revision):
    path = local / CALLER
    if not local.is_dir() or path.resolve() != path or (path.exists() and not path.is_file()):
        raise ValueError(f"{repository}: unavailable or redirected workflow path")
    for parent in (path.parent.parent, path.parent):
        if parent.exists() and not parent.is_dir():
            raise ValueError(f"{repository}: workflow parent is not a directory")
    if path.exists() and (path.stat().st_nlink != 1 or path.stat().st_size > 1024**2):
        raise ValueError(f"{repository}: unsafe caller file")
    if not push and not (local / ".git").exists():
        return None
    if git(local, "rev-parse", "--show-toplevel") != str(local) or git(local, "branch", "--show-current") != "main":
        raise ValueError(f"{repository}: expected its own main checkout")
    # Status can omit owner edits under assume-unchanged or skip-worktree.
    entry = run(local, "git", "ls-files", "-v", "-z", "--", CALLER)
    if entry not in (b"", b"H " + CALLER.encode() + b"\0"):
        raise ValueError(f"{repository}: hidden caller or unexpected index state, inspect git ls-files -v")
    replay = not push and path.is_file() and path.read_bytes() == render(repository, revision).encode()
    if not replay and git(
        local, "status", "--porcelain=v1", "--untracked-files=all", "--ignored=matching", "--", CALLER
    ):
        raise ValueError(f"{repository}: local caller changes")
    head = git(local, "rev-parse", "HEAD")
    if push:
        origin(local, repository)
        if git(local, "status", "--porcelain=v1", "--untracked-files=all") or remote_head(local) != head:
            raise ValueError(f"{repository}: expected clean checkout synchronized with origin/main")
    return head


def write_caller(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as folder:
        temporary = Path(folder) / path.name
        temporary.write_bytes(content)
        temporary.replace(path)


def publish(local, repository, revision, base, content):
    git(local, "add", "--", CALLER)
    git(local, "commit", "--only", "-m", f"ci(fleet): pin persistent loop to {revision[:12]}", "--", CALLER)
    head = git(local, "rev-parse", "HEAD")
    if (
        git(local, "rev-list", "--parents", "-1", head) != f"{head} {base}"
        or git(local, "diff", "--name-only", base, head) != CALLER
        or run(local, "git", "show", f"{head}:{CALLER}") != content
    ):
        raise ValueError(f"{repository}: unexpected commit, refusing publication")
    origin(local, repository)
    if remote_head(local) != base:
        raise ValueError(f"{repository}: remote changed during publication")
    git(local, "push", "--no-follow-tags", "--recurse-submodules=no", "origin", f"{head}:refs/heads/main")
    if remote_head(local) != head:
        raise ValueError(f"{repository}: published revision unverified")


def generate(revision, push, *, dry_run=False):
    if dry_run and push:
        raise ValueError("Cannot publish a preview")
    if not re.fullmatch("[0-9a-f]{40}", revision) or revision == "0" * 40:
        raise ValueError("revision must be an immutable 40-character git commit SHA")
    plans = [(name, local, inspect_target(name, local, push, revision)) for name, local in targets()]
    if push:
        check_shared(revision)
    preview = []
    for name, local, base in plans:
        if inspect_target(name, local, push, revision) != base:
            raise ValueError(f"{name}: checkout changed after preflight")
        content = render(name, revision).encode()
        path = local / CALLER
        exists = path.exists()
        matches = exists and path.read_bytes() == content
        if dry_run:
            action = "unchanged" if matches else ("would update" if exists else "would create")
            preview.append(f"{name}: {action}")
            continue
        if matches:
            print(f"{name}: already pinned")
            continue
        write_caller(path, content)
        if push:
            publish(local, name, revision, base, content)
        print(f"{name}: {revision}")
    if dry_run:
        print(f"Local preview for {revision} (remote state unchecked)")
        print(*preview, sep="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("revision")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--dry-run", action="store_true", help="Preview local caller changes without writing or publishing"
    )
    mode.add_argument("--push", action="store_true", help="Write, commit and push all enabled callers")
    args = parser.parse_args()
    try:
        generate(args.revision, args.push, dry_run=args.dry_run)
    except (KeyError, TypeError, ValueError, RuntimeError, OSError, subprocess.TimeoutExpired) as exc:
        print(
            str(exc)
            if isinstance(exc, (ValueError, RuntimeError))
            else "Caller generation failed. Inspect roster and checkout state.",
            file=sys.stderr,
        )
        sys.exit(1)
