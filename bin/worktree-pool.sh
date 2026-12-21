#!/usr/bin/env bash
# Local pool for cooperating clients. Never adopt an existing checkout by path.
set -euo pipefail
exec python3 -I - "$@" <<'PY'
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import uuid4
import json
import os
import re
import subprocess
import sys

BASE = Path(".claude")
SLOTS = BASE / "worktrees"
STATE = BASE / ".worktree-pool"
UPSTREAM = "refs/remotes/origin/main"
MARKER = "agent-skills-pool-id"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd)


def git_path(option, cwd=None):
    value = git("rev-parse", "--path-format=absolute", option, cwd=cwd)
    return Path(os.fsdecode(value.removesuffix(b"\n")))


def registrations():
    entries = {}
    for record in git("worktree", "list", "--porcelain", "-z").split(b"\0\0"):
        if not record:
            continue
        fields = dict(os.fsdecode(line).partition(" ")[::2] for line in record.split(b"\0"))
        entries[Path(fields["worktree"])] = fields
    require(entries, "Missing Git worktree registrations.")
    return entries


def positive(raw):
    require(re.fullmatch(r"[1-9][0-9]{0,15}", raw) and int(raw) <= 2**53 - 1,
            "The linked worktree budget and pool size must be positive safe integers.")
    return int(raw)


@contextmanager
def lock(path, message):
    try:
        path.mkdir()
    except FileExistsError:
        raise ValueError(message) from None
    try:
        yield
    finally:
        path.rmdir()


def unique_fields(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "Duplicate pool state field.")
    return result


def load():
    require(not STATE.is_symlink(), "Linked pool state is unsafe.")
    if not STATE.exists():
        return {}
    require(STATE.is_file(), "Invalid pool state file.")
    pool = json.loads(STATE.read_text(encoding="utf8"), object_pairs_hook=unique_fields)
    require(isinstance(pool, dict), "Invalid pool state.")
    for name, row in pool.items():
        require(re.fullmatch(r"pool-[1-9][0-9]*", name) and isinstance(row, dict)
                and row.get("path") == str(SLOTS / name)
                and row.get("status") in ("free", "in-use"), "Invalid pool entry.")
        if "id" in row:
            require(isinstance(row["id"], str) and re.fullmatch("[0-9a-f]{32}", row["id"]),
                    "Invalid registration identifier.")
    return pool


def save(pool):
    with NamedTemporaryFile(mode="w", encoding="utf8", dir=BASE, prefix=STATE.name + ".",
                            suffix=".pending", delete=False) as temp:
        try:
            json.dump(pool, temp, indent=2)
            temp.write("\n")
            temp.flush()
            os.fsync(temp.fileno())
            temp.close()
            os.replace(temp.name, STATE)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def admin_directory(path, common):
    require(not path.is_symlink() and path.is_dir() and not (path / ".git").is_symlink()
            and (path / ".git").is_file(), "Missing linked checkout.")
    admin = git_path("--git-dir", path)
    require(admin.parent == common / "worktrees" and not admin.is_symlink()
            and git_path("--git-common-dir", path) == common
            and git_path("--show-toplevel", path) == path
            and (admin / "gitdir").read_bytes().removesuffix(b"\n") == os.fsencode(path / ".git"),
            "Checkout registration mismatch.")
    return admin


def eligible(path, row, common):
    # Legacy records have no independent proof of ownership. Preserve for review.
    if "id" not in row:
        return False
    try:
        entries = registrations()
        record = entries.get(path, {})
        branch = "refs/heads/worktree-" + path.name + "-" + row["id"]
        if record.get("branch") != branch or "locked" in record or "prunable" in record:
            return False
        if any(path in other.parents for other in entries):
            return False
        admin = admin_directory(path, common)
        marker = admin / MARKER
        if marker.is_symlink() or not marker.is_file() or marker.read_bytes() != row["id"].encode():
            return False
        if any((admin / item).exists() for item in (
                "index.lock", "MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "BISECT_LOG",
                "rebase-merge", "rebase-apply", "sequencer")):
            return False
        if git("status", "--porcelain", "-z", "--untracked-files=all", "--ignored=matching",
               "--ignore-submodules=none", cwd=path):
            return False
        # Lowercase tags hide changes via assume-unchanged. S denotes skip-worktree.
        tags = git("ls-files", "-v", "-z", cwd=path).split(b"\0")
        if any(tag and not tag.startswith(b"H ") for tag in tags):
            return False
        return subprocess.run(["git", "merge-base", "--is-ancestor", "HEAD", UPSTREAM],
                              cwd=path).returncode == 0
    except (ValueError, OSError, subprocess.CalledProcessError):
        return False


def now():
    return datetime.now(timezone.utc).isoformat()


def initialize(root, common, pool, count, limit):
    SLOTS.mkdir(exist_ok=True)
    for index in range(1, count + 1):
        name = f"pool-{index}"
        path = root / SLOTS / name
        if name in pool:
            require(path.is_dir() and not path.is_symlink(), "Review stale pool registration.")
            continue
        require(not path.exists() and not path.is_symlink(), "Unmanaged pool path occupied.")
        with lock(common / "agent-worktree-allocation.lock", "Another allocator reserved repository worktree capacity."):
            require(len(registrations()) - 1 < limit, f"Repository worktree budget reached ({limit}).")
            require(sum(r["status"] == "free" for r in pool.values()) < 2, "Idle pool budget reached (2).")
            token = uuid4().hex
            branch = f"worktree-{name}-{token}"
            subprocess.run(["git", "worktree", "add", "--no-track", "-b", branch, path, UPSTREAM],
                           check=True, stdout=sys.stderr)
            admin = admin_directory(path, common)
            with (admin / MARKER).open("x", encoding="ascii") as marker:
                marker.write(token)
            pool[name] = dict(status="free", path=str(SLOTS / name), id=token, created=now())
            save(pool)


def main(args):
    action = args[0] if args else "status"
    arg = args[1] if len(args) > 1 else ""
    require(action in ("status", "init", "acquire", "release", "cleanup")
            and len(args) <= (1 if action in ("status", "cleanup") else 2),
            "Usage: worktree-pool.sh {init|acquire|release|status|cleanup} [arg]")
    require(not any(key in os.environ for key in ("GIT_DIR", "GIT_COMMON_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE")),
            "Run outside a Git hook with normal checkout discovery.")
    limit = positive(os.environ.get("AGENT_SKILLS_MAX_LINKED_WORKTREES", "12"))
    entries = registrations()
    root = next(iter(entries))
    require("bare" not in entries[root] and "\n" not in str(root), "A normal primary checkout is required.")
    common = git_path("--git-common-dir")
    caller = Path.cwd()
    os.chdir(root)
    require(git_path("--git-common-dir") == common, "Repository mismatch.")
    require(not BASE.is_symlink() and not SLOTS.is_symlink(), "Linked pool directories are unsafe.")
    if action == "status":
        print(f"Linked repository worktrees: {len(entries) - 1} / {limit}")
        for name, row in sorted(load().items()):
            suffix = " [unverified legacy record]" if "id" not in row else ""
            print(f"{name}: {row['status']} {row.get('label', '')}".rstrip() + suffix)
        return
    BASE.mkdir(exist_ok=True)
    with lock(BASE / ".worktree-pool.lock", "Pool state is locked by another operation."):
        pool = load()
        if action == "init":
            initialize(root, common, pool, positive(arg or "2"), limit)
            return
        free = sorted(name for name, row in pool.items() if row["status"] == "free")
        if action == "release":
            name = Path(arg).name
            row = pool.get(name, {})
            require(row.get("status") == "in-use", "A leased pool worktree is required.")
            path = root / SLOTS / name
            require(arg in (str(path), row["path"]), "The path does not identify the leased worktree.")
            require(eligible(path, row, common), f"Preserved {path} for ownership or local work review.")
            if len(free) >= 2:
                require(caller != path and path not in caller.parents, "Release from outside the retiring worktree.")
                git("worktree", "remove", path)
                del pool[name]
            else:
                row.update(status="free", released_at=now())
                row.pop("label", None)
                row.pop("acquired_at", None)
            save(pool)
            return
        for name in free:
            path = root / SLOTS / name
            if caller == path or path in caller.parents or not eligible(path, pool[name], common):
                print(f"[worktree-pool] Retained {path}", file=sys.stderr)
                continue
            if action == "acquire":
                git("merge", "--ff-only", UPSTREAM, cwd=path)
                require(eligible(path, pool[name], common), "Recheck failed after fast-forward.")
                pool[name].update(status="in-use", label=arg or f"agent-{os.getpid()}", acquired_at=now())
                save(pool)
                print(path)
                return
            git("worktree", "remove", path)
            del pool[name]
            save(pool)
        require(action != "acquire", "No idle, integrated worktree is available.")


try:
    main(sys.argv[1:])
except (ValueError, OSError, subprocess.CalledProcessError) as error:
    sys.exit(f"[worktree-pool] {error}")
PY
