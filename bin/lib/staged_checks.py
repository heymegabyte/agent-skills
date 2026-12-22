"""Read the index, not the working copies. Never install tools or restage edits."""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path


def git(*args):
    return subprocess.check_output(["git", "--no-replace-objects", *args], stderr=subprocess.DEVNULL)


def snapshot():
    return git(
        "diff",
        "--cached",
        "--raw",
        "-z",
        "--no-abbrev",
        "--no-renames",
        "--no-ext-diff",
        "--no-relative",
        "--ignore-submodules=none",
        "--",
    )


def entries(raw):
    fields = raw.split(b"\0")
    if fields.pop() or len(fields) % 2:
        raise ValueError("invalid Git output")
    for i in range(0, len(fields), 2):
        header, name = fields[i : i + 2]
        _, mode, _, oid, status = header.split()
        if status not in (b"A", b"D", b"M", b"T"):
            raise ValueError("unresolved index")
        if mode not in (b"100644", b"100755"):
            continue
        if any(part in (b"", b".", b"..", b".git") for part in name.split(b"/")):
            raise ValueError("ambiguous path")
        yield Path(os.fsdecode(name)), oid.decode("ascii")


def lint_command(path):
    filename = str(path.absolute())
    if path.suffix in {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"}:
        local = Path("node_modules/.bin/eslint")
        return [
            str(local.absolute()) if local.is_file() else "eslint",
            "--stdin",
            "--stdin-filename",
            filename,
            "--max-warnings",
            "0",
        ]
    if path.suffix == ".py":
        return ["ruff", "check", "--no-fix", "--no-cache", "--stdin-filename", filename, "-"]
    if path.suffix in {".sh", ".bash"}:
        return ["shellcheck", "-"]
    if path.suffix in {".yaml", ".yml"}:
        return ["yamllint", "-d", "relaxed", "-"]
    return None


def lint(files):
    failed = False
    checked = 0
    for path, oid in files:
        command = lint_command(path)
        if not command:
            continue
        result = subprocess.run(command, input=git("cat-file", "blob", oid), timeout=120)
        checked += 1
        if result.returncode:
            print(f"Lint failed for {str(path)!a}", file=sys.stderr)
            if result.returncode != 1:
                return 2, "Lint tool failed."
            failed = True
    return int(failed), f"Linted {checked} staged files."


def unique_fields(pairs):
    record = {}
    for key, value in pairs:
        if key in record:
            raise ValueError("duplicate report field")
        record[key] = value
    return record


def scan(files):
    if not files:
        return 0, "No changed regular files to scan."
    with tempfile.TemporaryDirectory(prefix="staged-files-") as directory:
        for path, oid in files:
            target = Path(directory) / path
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as stream:
                stream.write(git("cat-file", "blob", oid))
        result = subprocess.run(
            ["detect-secrets", "scan", "--all-files", "--no-verify", "."],
            cwd=directory,
            capture_output=True,
            check=True,
            timeout=180,
        )
        report = json.loads(result.stdout, object_pairs_hook=unique_fields)
        findings = report.get("results") if isinstance(report, dict) else None
        if not isinstance(findings, dict):
            raise ValueError("invalid results")
        total = 0
        for rows in findings.values():
            if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
                raise ValueError("invalid findings")
            total += len(rows)
    if total:
        return 1, f"Review {total} potential secrets in staged files."
    return 0, f"No findings reported for {len(files)} staged files submitted to detect-secrets."


def main():
    if sys.argv[1:] not in (["lint"], ["scan"]):
        return 2
    try:
        os.chdir(git("rev-parse", "--show-toplevel").removesuffix(b"\n"))
        raw = snapshot()
        files = list(entries(raw))
        status, message = lint(files) if sys.argv[1] == "lint" else scan(files)
        if snapshot() != raw:
            raise ValueError("index changed")
        print(message, file=sys.stderr if status else sys.stdout)
        return status
    except (OSError, ValueError, subprocess.SubprocessError):
        print("Staged check incomplete. Check the index, installed tools and their output.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
