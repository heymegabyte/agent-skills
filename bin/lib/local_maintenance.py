"""Inspect configuration locally and rotate the private hook log."""

import fcntl
import os
import stat
import sys
import tempfile
from pathlib import Path

SERVICES = (
    ("D1", "d1_databases", "d1/platform/pricing/"),
    ("KV", "kv_namespaces", "kv/platform/pricing/"),
    ("R2", "r2_buckets", "r2/pricing/"),
)


def bindings():
    try:
        import tomllib
    except ImportError:
        import tomli as tomllib

    config = Path("wrangler.toml")
    if config.is_symlink() or not config.is_file():
        raise ValueError("expected a regular wrangler.toml")
    with config.open("rb") as stream:
        document = tomllib.load(stream)
    environments = document.get("env", {})
    if not isinstance(environments, dict):
        raise ValueError("invalid environment table")
    counts = []
    for label, key, pricing in SERVICES:
        total = 0
        for scope in [document, *environments.values()]:
            if not isinstance(scope, dict):
                raise ValueError("invalid environment")
            rows = scope.get(key, [])
            if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
                raise ValueError("invalid binding type")
            total += len(rows)
        counts.append(f"{label}: {total} — https://developers.cloudflare.com/{pricing}")
    print("Binding declarations across all environments. Repeated resources count separately.")
    print(*counts, sep="\n")
    print("No usage or cost estimate. Check account usage and plan before budgeting.")
    print("Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/")


def regular(info):
    return stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and info.st_uid == os.getuid()


def rotate():
    log = Path.home() / ".claude/hooks/.hook-execution.log"
    backup = log.with_suffix(".log.1")
    try:
        prior = log.lstat()
    except FileNotFoundError:
        return
    if not regular(prior):
        raise ValueError("unsafe log")
    with os.fdopen(os.open(log, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as reader:
        fcntl.flock(reader, fcntl.LOCK_EX | fcntl.LOCK_NB)
        info = os.fstat(reader.fileno())
        if not regular(info) or not os.path.samestat(prior, info):
            raise ValueError("log changed")
        if info.st_size <= 1048576:
            return
        try:
            if not regular(backup.lstat()):
                raise ValueError("unsafe backup")
        except FileNotFoundError:
            pass
        # Create both replacements on the same filesystem before changing either path.
        with tempfile.TemporaryDirectory(dir=log.parent) as directory:
            fresh = Path(directory) / "empty"
            saved = Path(directory) / "saved"
            fresh.touch(mode=0o600)
            os.link(log, saved, follow_symlinks=False)
            if not os.path.samestat(info, saved.lstat()) or not os.path.samestat(info, log.lstat()):
                raise ValueError("log changed")
            os.fchmod(reader.fileno(), 0o600)
            os.replace(saved, backup)
            os.replace(fresh, log)
    print("Rotated hook log above 1 MiB.")


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["bindings"]:
            bindings()
        elif sys.argv[1:] == ["rotate"]:
            rotate()
        else:
            sys.exit(2)
    except ImportError:
        sys.exit("Use Python 3.11+ or install tomli in your Python environment.")
    except (ValueError, OSError):
        sys.exit("Local operation failed. Check input format, regular files and permissions.")
