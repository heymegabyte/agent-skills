#!/usr/bin/env bash
# Preview old unregistered versions of disabled Claude plugins. Use --apply to remove.
# Requires Python 3.11+ on macOS or Linux. Run while plugin updates are idle.
set -euo pipefail

if (($# > 1)) || { (($# == 1)) && [[ $1 != --dry-run && $1 != --apply ]]; }; then
  printf 'Usage: %s [--dry-run|--apply]\n' "${0##*/}" >&2
  exit 2
fi

exec python3 -I - "$(dirname "$0")/with-subscription-cli.sh" "$@" <<'PY'
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import time
from contextlib import ExitStack, contextmanager

apply = sys.argv[2:] == ["--apply"]
home = os.environ.get("HOME", "")
if not os.path.isabs(home) or os.path.realpath(home) == "/" or os.environ.get("CLAUDE_CONFIG_DIR"):
    sys.exit("Expected the default Claude configuration under an absolute user home")
if sys.version_info < (3, 11) or (apply and not shutil.rmtree.avoids_symlink_attacks):
    sys.exit("Safe directory removal requires Python 3.11+ with descriptor support")

flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
cache = os.path.join(home, ".claude", "plugins", "cache")
cutoff = time.time() - 7 * 86400
component = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9._+-]*")


@contextmanager
def directory(parent, name):
    fd = os.open(name, flags, dir_fd=parent)
    try:
        yield fd
    finally:
        os.close(fd)


@contextmanager
def optional_path(parent, *parts):
    with ExitStack() as stack:
        try:
            for part in parts:
                parent = stack.enter_context(directory(parent, part))
        except FileNotFoundError:
            parent = None
        yield parent


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Ambiguous JSON object")
    return result


def read_json(parent, name):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
    with os.fdopen(fd, "rb") as stream:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise ValueError("Expected a regular file")
        return json.load(stream, object_pairs_hook=unique)


def inventory(plugins):
    response = subprocess.run(
        [sys.argv[1], "claude", "plugin", "list", "--json"],
        capture_output=True, check=True, timeout=30,
    )
    rows = json.loads(response.stdout, object_pairs_hook=unique)
    registry = read_json(plugins, "installed_plugins.json")
    if not isinstance(rows, list) or registry["version"] != 2 or not isinstance(registry["plugins"], dict):
        raise ValueError("Unsupported plugin inventory")
    registered = set()
    protected = set()
    disabled = set()
    enabled = set()

    def protect(row):
        path = row["installPath"]
        if not isinstance(path, str) or not os.path.isabs(path):
            raise ValueError("Invalid installation")
        protected.add(os.path.realpath(path))
        return path

    for key, installs in registry["plugins"].items():
        if not isinstance(installs, list):
            raise ValueError("Invalid registrations")
        for row in installs:
            registered.add((key, protect(row)))
    for row in rows:
        key, path = row["id"], protect(row)
        if not isinstance(key, str) or type(row["enabled"]) is not bool:
            raise ValueError("Invalid plugin state")
        if row["enabled"] or row.get("errors"):
            enabled.add(key)
            continue
        plugin, sep, market = key.partition("@")
        if not sep or not component.fullmatch(plugin) or not component.fullmatch(market):
            continue
        if (key, path) in registered and os.path.dirname(path) == os.path.join(cache, market, plugin):
            disabled.add(key)
    return disabled - enabled, protected


def candidate(parent, version, plugin):
    if not component.fullmatch(version):
        return
    info = os.stat(version, dir_fd=parent, follow_symlinks=False)
    if not stat.S_ISDIR(info.st_mode) or info.st_mtime >= cutoff:
        return
    try:
        with directory(parent, version) as root, directory(root, ".claude-plugin") as meta:
            if not os.path.samestat(info, os.fstat(root)):
                raise ValueError("Cache changed")
            manifest = read_json(meta, "plugin.json")
    except FileNotFoundError:
        return
    if isinstance(manifest, dict) and manifest.get("name") == plugin and manifest.get("version") == version:
        return info


def clean(plugins, root):
    disabled, protected = inventory(plugins)
    count = deleted = 0
    for key in sorted(disabled):
        plugin, market = key.split("@")
        with optional_path(root, market, plugin) as parent:
            if parent is None:
                continue
            for version in sorted(os.listdir(parent)):
                label = os.path.join(market, plugin, version)
                path = os.path.realpath(os.path.join(cache, label))
                if any(os.path.commonpath([path, target]) in (path, target) for target in protected):
                    continue
                info = candidate(parent, version, plugin)
                if info is None:
                    continue
                count += 1
                if not apply:
                    print("WOULD DELETE", json.dumps(label))
                    continue
                if inventory(plugins) != (disabled, protected):
                    raise ValueError("Plugin inventory changed")
                current = candidate(parent, version, plugin)
                if current is None or not os.path.samestat(info, current):
                    raise ValueError("Candidate changed")
                shutil.rmtree(version, dir_fd=parent)
                deleted += 1
                print("DELETED", json.dumps(label))
    return count, deleted


try:
    count = deleted = 0
    with directory(None, home) as user, optional_path(user, ".claude", "plugins") as plugins:
        if plugins is not None:
            with optional_path(plugins, "cache") as root:
                if root is not None:
                    count, deleted = clean(plugins, root)
except (OSError, subprocess.SubprocessError, ValueError, TypeError, KeyError, RecursionError):
    sys.exit("Plugin cleanup incomplete. Check the default cache, CLI inventory and installed plugin registry.")
print(f"Candidates: {count} | Deleted: {deleted}")
PY
