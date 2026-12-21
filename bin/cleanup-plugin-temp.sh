#!/usr/bin/env bash
# Remove stale plugin staging directories. Preview with --dry-run.
# Requires Python 3.9+ with descriptor-based tree removal (macOS or Linux).
set -euo pipefail

if (($# > 1)) || { (($# == 1)) && [[ $1 != --dry-run ]]; }; then
  printf 'Usage: %s [--dry-run]\n' "${0##*/}" >&2
  exit 2
fi

exec python3 -I - "$@" <<'PY'
import json
import os
import shutil
import stat
import sys
import time

preview = sys.argv[1:] == ["--dry-run"]
home = os.environ.get("HOME", "")
if not os.path.isabs(home) or os.path.realpath(home) == "/":
    sys.exit("Expected an absolute user home")
if not preview and not shutil.rmtree.avoids_symlink_attacks:
    sys.exit("Safe directory removal unavailable")

flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
cutoff = time.time() - 7 * 86400
candidates = deleted = 0


def scan(prefix=""):
    global candidates, deleted
    for name in sorted(os.listdir(".")):
        info = os.lstat(name)
        if not stat.S_ISDIR(info.st_mode):
            continue
        temporary = name.startswith("temp_git_") or (
            name.startswith("temp_subdir_") and name.endswith(".clone")
        )
        if temporary:
            if info.st_mtime >= cutoff:
                continue
            candidates += 1
            label = json.dumps(prefix + name)
            if preview:
                print("WOULD DELETE", label)
                continue
            current = os.lstat(name)
            if not os.path.samestat(info, current) or current.st_mtime >= cutoff:
                sys.exit("Candidate changed during cleanup")
            shutil.rmtree(name)
            deleted += 1
            print("DELETED", label)
        elif not prefix:
            # Pin the parent across descent instead of following a mutable path.
            parent = os.open(".", flags)
            try:
                enter(name)
                scan(name + "/")
            finally:
                os.fchdir(parent)
                os.close(parent)


def enter(name):
    directory = os.open(name, flags)
    try:
        os.fchdir(directory)
    finally:
        os.close(directory)


try:
    os.chdir(home)
    try:
        for part in (".claude", "plugins", "cache"):
            enter(part)
    except FileNotFoundError:
        pass
    else:
        scan()
except OSError as error:
    sys.exit(f"Plugin cleanup incomplete: {error}")
print(f"Candidates: {candidates} | Deleted: {deleted}")
PY
