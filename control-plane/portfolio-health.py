#!/usr/bin/env python3
"""Read-only, rebuildable fleet observer. GitHub/git remain authoritative."""

import argparse
import datetime as dt
import json
import os
import re
import stat
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UTC = dt.timezone.utc  # noqa: UP017 - support Python 3.9 observers
AI = Path.home() / "ai"
ACTIVE = {"running", "queued", "in_progress", "waiting", "pending", "requested"}
FAILURES = {"failure", "timed_out", "startup_failure"}
STATUSES = ACTIVE | FAILURES | {"success", "cancelled", "action_required", "neutral", "skipped", "completed", "stale"}


def command(argv):
    try:
        result = subprocess.run(argv, capture_output=True, text=True, timeout=20)
        return result.stdout.strip() if result.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired, UnicodeError):
        return None


def read_json(path):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError, RecursionError):
        return None


def local_receipts(logdir):
    """Use nonblocking descriptor reads so aliases and FIFOs cannot redirect or stall collection."""
    flags = os.O_RDONLY | os.O_NOFOLLOW
    limit = 200_000
    try:
        root = os.open(logdir, flags | os.O_DIRECTORY)
    except OSError:
        return
    try:
        for name in sorted(os.listdir(root)):
            try:
                turn = os.open(name, flags | os.O_DIRECTORY, dir_fd=root)
                try:
                    fd = os.open("run.json", flags | os.O_NONBLOCK, dir_fd=turn)
                finally:
                    os.close(turn)
                with os.fdopen(fd, "rb") as stream:
                    info = os.fstat(fd)
                    if not stat.S_ISREG(info.st_mode) or info.st_size > limit or info.st_nlink != 1:
                        continue
                    data = stream.read(limit + 1)
                if len(data) <= limit:
                    yield json.loads(data)
            except (OSError, ValueError, RecursionError):
                continue
    except OSError:
        return
    finally:
        os.close(root)


def workflow_id(repository, identifier):
    prefix = re.escape(repository.replace("/", "--"))
    match = re.fullmatch(prefix + r"-([0-9]+)-[0-9]+(?:-[0-9]+(?:-[0-9a-f]{32})?)?", identifier)
    return match[1] if match else None


def timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = dt.datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
        return parsed.astimezone(UTC) if parsed.tzinfo is not None else None
    except (ValueError, OverflowError):
        return None


def clean_run(raw, repository, github=False):
    if not isinstance(raw, dict) or (not github and raw.get("project") != repository):
        return None
    started = timestamp(raw.get("createdAt" if github else "startedAt"))
    if started is None:
        return None
    status = raw.get("status")
    if github and raw.get("conclusion") not in (None, ""):
        if status != "completed":
            return None
        status = raw["conclusion"]
        if not isinstance(status, str) or status in ACTIVE or status == "completed":
            return None
    if not isinstance(status, str) or status not in STATUSES:
        return None
    identifier = raw.get("databaseId" if github else "runId")
    if not isinstance(identifier, str) and not (github and type(identifier) is int):
        return None
    run_id = str(identifier)
    if not re.fullmatch(r"[1-9][0-9]{0,19}" if github else r"[A-Za-z0-9_.-]{1,200}", run_id):
        return None
    result = {
        "runId": run_id,
        "status": status,
        "startedAt": started.isoformat(),
        "source": "github" if github else "local-receipt",
    }
    url = raw.get("url" if github else "actionsUrl", "")
    expected = run_id if github else workflow_id(repository, run_id)
    if (
        expected
        and isinstance(url, str)
        and re.fullmatch(
            re.escape(f"https://github.com/{repository}/actions/runs/{expected}") + r"(?:/attempts/[1-9][0-9]*)?", url
        )
    ):
        result["url"] = url
    return result


def run_history(repository, logdir, local_only=False):
    runs = [item for raw in local_receipts(logdir) if (item := clean_run(raw, repository))]
    if not local_only:
        output = command(
            [
                "gh",
                "run",
                "list",
                "--repo",
                repository,
                "--workflow",
                "run-the-loop.yml",
                "--limit",
                "10",
                "--json",
                "databaseId,status,conclusion,createdAt,url",
            ]
        )
        try:
            observed = json.loads(output or "null")
        except (ValueError, RecursionError):
            observed = None
        if isinstance(observed, list):
            runs.extend(item for raw in observed if (item := clean_run(raw, repository, True)))
    # A single workflow may contain several turns. Match the complete fleet.py
    # ID, including older forms without a UUID or process suffix.
    github_ids = {r["runId"] for r in runs if r["source"] == "github"}
    distinct = {}
    for run in sorted(runs, key=lambda r: r["startedAt"], reverse=True):
        if run["source"] == "local-receipt" and workflow_id(repository, run["runId"]) in github_ids:
            continue
        distinct.setdefault((run["source"], run["runId"]), run)
        if len(distinct) == 10:
            break
    return list(distinct.values())


def project_health(project, logdir, local_only=False):
    repository = project["repository"]
    history = run_history(repository, logdir, local_only)
    streak = 0
    for run in history:
        if run["status"] in ACTIVE:
            continue
        if run["status"] not in FAILURES:
            break
        streak += 1
    result = {
        "repository": repository,
        "enabled": project.get("enabled") is True,
        "recentRuns": history,
        "failureStreak": streak,
        "lastSuccess": next((r["startedAt"] for r in history if r["status"] == "success"), None),
        "scheduleObservation": "not-observed",
        "historyWindow": "latest up to 10 observed runs; GitHub schedules are best-effort",
    }
    if history:
        result["lastRunAgeSeconds"] = max(
            0, int((dt.datetime.now(UTC) - timestamp(history[0]["startedAt"])).total_seconds())
        )
    # Project metadata is curated manifest data, not arbitrary run content.
    if isinstance(project.get("kind"), str) and project.get("kind") in {
        "website",
        "saas",
        "desktop",
        "platform",
        "catalog",
        "service-business",
        "website-generation",
        "cloud-control",
        "repository-catalog",
        "native-desktop",
    }:
        result["kind"] = project["kind"]
    if (
        isinstance(project.get("profile"), str)
        and re.fullmatch(r"[A-Za-z0-9_./-]{1,200}", project["profile"])
        and ".." not in project["profile"].split("/")
    ):
        result["profile"] = project["profile"]
    if isinstance(project.get("surfaces"), list):
        result["surfaces"] = [
            surface
            for surface in project["surfaces"][:12]
            if isinstance(surface, str) and re.fullmatch(r"[A-Za-z0-9_./ -]{1,100}", surface)
        ]
    if not local_only:
        output = command(["gh", "api", f"repos/{repository}/actions/workflows/run-the-loop.yml", "--jq", ".state"])
        if output in {"active", "disabled_manually", "disabled_inactivity", "disabled_fork"}:
            result["scheduleObservation"] = output
    return result


def collect(manifest_path=ROOT / "control-plane/fleet.json", ai=AI, local_only=False):
    manifest = read_json(manifest_path)
    if not isinstance(manifest, dict):
        raise ValueError("Unreadable fleet manifest")
    projects = manifest.get("projects", [])
    if not isinstance(projects, list):
        raise ValueError("Expected a fleet project list")
    count = manifest.get("runnerInstances")
    machine = manifest.get("machine")
    revision = command(["git", "-C", str(manifest_path.parent.parent), "rev-parse", "HEAD"])
    result = {
        "schema": 1,
        "derived": True,
        "observedAt": dt.datetime.now(UTC).isoformat(),
        "machine": machine if isinstance(machine, str) and re.fullmatch(r"[A-Za-z0-9_-]{1,80}", machine) else "unknown",
        "skillRevision": revision if revision and re.fullmatch("[0-9a-f]{40}", revision) else None,
        "projects": [
            project_health(p, ai / "logs", local_only)
            for p in projects
            if isinstance(p, dict)
            and isinstance(p.get("repository"), str)
            and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*/(?!\.{1,2}$)[A-Za-z0-9_.-]+", p["repository"])
        ],
        "runners": [],
        "gateway": "unknown",
        "deepseekSecretAvailable": command(["get-secret", "--exists", "DEEPSEEK_API_KEY"]) is not None,
    }
    for index in range(1, min(count if type(count) is int else 0, 20) + 1):
        unit = f"agent-runner-{index:02d}.service"
        state = command(["systemctl", "--user", "show", unit, "--property=ActiveState", "--value"])
        result["runners"].append(
            {
                "service": unit,
                "state": state
                if state in {"active", "inactive", "failed", "activating", "deactivating"}
                else "unknown",
            }
        )
    output = command(["openclaw", "health", "--json"])
    try:
        health = json.loads(output or "null")
        if isinstance(health, dict) and isinstance(health.get("ok"), bool):
            result["gateway"] = "healthy" if health["ok"] else "unhealthy"
    except (ValueError, RecursionError):
        pass
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Use the default JSON report format")
    parser.add_argument(
        "--local-only", action="store_true", help="Skip GitHub network requests; inspect local services/receipts only"
    )
    parser.add_argument("--output", type=Path, help="Explicit optional derived report destination")
    args = parser.parse_args()
    try:
        rendered = json.dumps(collect(local_only=args.local_only), indent=2) + "\n"
    except ValueError as error:
        parser.error(str(error))
    if args.output:
        args.output.write_text(rendered)
    else:
        print(rendered, end="")


if __name__ == "__main__":
    main()
