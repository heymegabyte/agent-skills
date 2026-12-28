#!/usr/bin/env python3
"""Refresh shared skills and search without discarding owner edits."""

from fleet import AI, HOME, ROOT, atomic_json, command, index, now
from skill_links import synchronize


def refresh(report):
    stage = "branch"

    def git(action, *options, timeout=60):
        nonlocal stage
        stage = action
        return command(["git", action, *options], ROOT, timeout=timeout)

    def dirty():
        return git("status", "--porcelain", "--untracked-files=normal", "--ignore-submodules=none")

    try:
        branch = git("branch", "--show-current")
        if not branch:
            report.update(status="deferred", reason="Detached checkout")
            return
        if dirty():
            # Keep the existing local views current without changing the checkout.
            report.update(status="deferred", reason="Owner edits present")
        else:
            before = git("rev-parse", "--verify", "HEAD")
            tracking = "refs/remotes/origin/" + branch
            git("fetch", "--no-tags", "origin", f"refs/heads/{branch}:{tracking}", timeout=120)
            tip = git("rev-parse", "--verify", tracking + "^{commit}")
            if git("branch", "--show-current") != branch or git("rev-parse", "--verify", "HEAD") != before or dirty():
                report.update(status="deferred", reason="Checkout changed during fetch")
                return
            git("merge", "--ff-only", "--no-overwrite-ignore", "--no-autostash", tip)
            revision = git("rev-parse", "--verify", "HEAD")
            if revision != tip:
                report.update(status="deferred", revision=revision, reason="Local revision differs from fetched tip")
            else:
                report.update(status="synchronized", revision=revision)
        stage = "links"
        report["skills"] = synchronize(ROOT, HOME)
        stage = "index"
        index()
    except Exception:
        # Git stderr, local paths and exception messages can contain private data.
        report.update(status="failure", reason=f"Skill refresh failed at {stage}")


def main():
    report = {"at": now()}
    refresh(report)
    try:
        atomic_json(AI / "state/skills-sync.json", report)
    except Exception:
        print("failure")
        return 1
    print(report["status"])
    return 1 if report["status"] == "failure" else 0


if __name__ == "__main__":
    raise SystemExit(main())
