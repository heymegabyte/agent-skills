"""Generate a local first-parent Git retrospective without modifying tracked files."""

import argparse
import json
import subprocess
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path


def git(*args):
    return subprocess.check_output(["git", "--no-replace-objects", *args])


def label(raw):
    # Escape controls and keep arbitrary filenames inside a Markdown code span.
    escaped = json.dumps(raw.decode("utf-8", "surrogateescape"))[1:-1].replace("`", r"\u0060")
    return f"`{escaped}`"


def report(days, now):
    if git("rev-parse", "--is-shallow-repository").strip() != b"false":
        raise ValueError("A full checkout is required for the history window")
    head = git("rev-parse", "--verify", "HEAD^{commit}").strip().decode("ascii")
    start = now - timedelta(days=days)
    data = git(
        "log",
        "--first-parent",
        "--diff-merges=first-parent",
        "--root",
        "--no-renames",
        "--no-color",
        "--no-show-signature",
        "--no-relative",
        "--ignore-submodules=none",
        "--no-ext-diff",
        "--no-textconv",
        "--since-as-filter=" + start.isoformat(),
        "--until=" + now.isoformat(),
        "--format=%x00%H",
        "--raw",
        "--numstat",
        "-z",
        head,
        "--",
    )
    commits, files, created, deleted = [], set(), set(), set()
    packs = defaultdict(set)
    counts = defaultdict(lambda: [0, 0, 0, 0])
    modules = set()
    entries = iter(data.split(b"\0"))
    for entry in entries:
        if not entry:
            revision = next(entries, None)
            if revision is None:
                break
            modules.clear()
            commits.append(revision.decode("ascii"))
        elif entry.startswith((b":", b"\n:")):
            path = next(entries)
            if b"160000" in entry.lstrip(b"\n:").split()[:2]:
                modules.add(path)
            if entry.endswith(b"A"):
                created.add(path)
            elif entry.endswith(b"D"):
                deleted.add(path)
        else:
            plus, minus, path = entry.split(b"\t", 2)
            files.add(path)
            pack = path.split(b"/", 1)[0] if b"/" in path else b"."
            packs[pack].add(revision)
            for bucket in (counts[pack], counts[None]):
                if path in modules:
                    bucket[3] += 1
                elif plus == b"-":
                    bucket[2] += 1
                else:
                    bucket[0] += int(plus)
                    bucket[1] += int(minus)

    def delta(key):
        added, removed, binary, submodules = counts[key]
        return f"+{added} / -{removed} lines, {binary} binary changes, {submodules} submodule changes"

    lines = [
        f"# Arc retrospective — {now.date()}",
        "",
        f"First-parent changes from {start.isoformat()} through {now.isoformat()} at `{head}`.",
        "",
        "## Summary",
        "",
        f"{len(commits)} commits across {len(files)} files, {delta(None)}.",
        "",
        "## By Pack",
        "",
    ]
    lines.extend(f"- {label(k)} — {len(packs[k])} commits, {delta(k)}" for k in sorted(packs))
    for heading, paths in [("Files Created", created), ("Files Deleted", deleted), ("Files Changed", files)]:
        lines.extend(["", "## " + heading, ""])
        lines.extend("- " + label(path) for path in sorted(paths))
    lines.extend(["", "## Commits", ""])
    lines.extend(f"- `{rev}`" for rev in commits)
    return "\n".join(lines).rstrip() + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--since", type=int, default=7, metavar="DAYS")
    parser.add_argument("--out", type=Path)
    options = parser.parse_args()
    if options.since < 1:
        parser.error("--since must be a positive number of days")
    now = datetime.now(timezone.utc).replace(microsecond=0)  # noqa: UP017 - Python 3.9 and 3.10
    try:
        text = report(options.since, now)
        target = options.out
        if target is None:
            directory = Path("retrospectives")
            if directory.is_symlink():
                raise ValueError("Refusing a linked report directory")
            directory.mkdir(exist_ok=True)
            target = directory / f"arc-{now.date()}-auto.md"
        with target.expanduser().open("x", encoding="utf-8") as stream:
            stream.write(text)
        print(target)
    except (ValueError, OverflowError, OSError, subprocess.CalledProcessError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
