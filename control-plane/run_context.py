"""Bounded local context and report contracts; git/files/GitHub remain canonical."""

import heapq
import json
import os
import re
import stat
from contextlib import contextmanager
from urllib.parse import urlsplit

CONTROL_ENV = {
    "GITHUB_ENV",
    "GITHUB_PATH",
    "GITHUB_OUTPUT",
    "GITHUB_STEP_SUMMARY",
    "GITHUB_STATE",
    "GITHUB_TOKEN",
    "GH_TOKEN",
    "ACTIONS_RUNTIME_TOKEN",
    "ACTIONS_ID_TOKEN_REQUEST_TOKEN",
    "ACTIONS_ID_TOKEN_REQUEST_URL",
    "ACTIONS_RESULTS_URL",
    "ACTIONS_CACHE_URL",
    "ACTIONS_RUNTIME_URL",
}


def child_environment(env):
    return {k: v for k, v in env.items() if k not in CONTROL_ENV}


def validate_report(data):
    if not isinstance(data, dict):
        raise ValueError("Completion report must be an object")
    result = {}
    if "completionState" in data:
        state = data["completionState"]
        if state not in ("in_progress", "complete"):
            raise ValueError("Invalid completion report state")
        result["completionState"] = state
    for key in ("majorActions", "warnings", "nextActions"):
        items = data.get(key, [])
        if (
            not isinstance(items, list)
            or len(items) > 100
            or any(not isinstance(x, str) or len(x) > 4000 for x in items)
        ):
            raise ValueError("Invalid completion report field: " + key)
        result[key] = items
    tests = data.get("tests", [])
    if not isinstance(tests, list) or len(tests) > 100:
        raise ValueError("Invalid tests list")
    result["tests"] = []
    for test in tests:
        if not isinstance(test, dict) or any(
            not isinstance(test.get(k, ""), str) or len(test.get(k, "")) > 4000
            for k in ("command", "status", "evidence")
        ):
            raise ValueError("Invalid test evidence")
        check = {key: test.get(key, "") for key in ("command", "status", "evidence")}
        for key in ("exit_code", "expected_exit_code"):
            if key in test:
                value = test[key]
                if type(value) is not int or abs(value) > 2**53 - 1:
                    raise ValueError("Invalid test exit evidence")
                check[key] = value
        if "expected_exit_code" in check and "exit_code" not in check:
            raise ValueError("Expected exit code requires an observed exit code")
        result["tests"].append(check)
    deployment = data.get("deployment", {})
    if not isinstance(deployment, dict) or any(
        deployment.get(k) is not None and (not isinstance(deployment.get(k), str) or len(deployment[k]) > 4000)
        for k in ("status", "url")
    ):
        raise ValueError("Invalid deployment evidence")
    url = deployment.get("url") or ""
    if url:
        try:
            if re.search(r'[\s\x00-\x1f\x7f<>"{}|^\x60\\]|%(?![A-Fa-f0-9]{2})', url):
                raise ValueError
            parts = urlsplit(url)
            if (
                parts.scheme not in ("http", "https")
                or not parts.hostname
                or parts.username is not None
                or parts.port == 0
                or parts.netloc.endswith(":")
                or "%" in parts.netloc
                or (parts.netloc.startswith("[") and not re.fullmatch(r"\[[^\]]+\](?::[0-9]+)?", parts.netloc))
            ):
                raise ValueError
        except ValueError:
            raise ValueError("Invalid deployment URL") from None
    result["deployment"] = {k: deployment.get(k) or "" for k in ("status", "url")}
    return result


def rtk_handoff(receipts):
    if not isinstance(receipts, list):
        return []
    fields = (
        "bash_tool_events",
        "observed_completed_bash_payloads",
        "confirmed_eligible_commands",
        "missing_receipts",
        "raw_bytes_observed",
        "presented_bytes_observed",
    )
    observations = []
    for receipt in receipts:
        adapter = receipt.get("adapterObservations") if isinstance(receipt, dict) else None
        if not isinstance(adapter, dict):
            continue
        counters = {
            key: adapter[key] for key in fields if type(adapter.get(key)) is int and 0 <= adapter[key] <= 2**53 - 1
        }
        if counters:
            observations.append(counters)
        if len(observations) == 8:
            break
    return observations


def repository_parts(repository):
    parts = repository.split("/")
    if len(parts) != 2 or any(not re.fullmatch(r"[A-Za-z0-9_.-]+", part) or part in (".", "..") for part in parts):
        raise ValueError("Invalid repository identity")
    return parts


@contextmanager
def directory(name, parent=None):
    fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    try:
        yield fd
    finally:
        os.close(fd)


def unique_fields(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("Duplicate run field")
    return obj


def invalid_number(_):
    raise ValueError("Invalid run number")


def receipt_row(logs, name, repository, expected):
    with directory(name, logs) as run:
        fd = os.open("run.json", os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=run)
        with os.fdopen(fd, "rb") as stream:
            info = os.fstat(fd)
            if (
                not os.path.samestat(info, expected)
                or info.st_ctime_ns != expected.st_ctime_ns
                or info.st_mtime_ns != expected.st_mtime_ns
                or info.st_size != expected.st_size
            ):
                return None
            raw = stream.read(info.st_size + 1)
            after = os.fstat(fd)
            if (
                len(raw) != info.st_size
                or after.st_size != info.st_size
                or after.st_ctime_ns != info.st_ctime_ns
                or after.st_mtime_ns != info.st_mtime_ns
                or not os.path.samestat(after, os.stat("run.json", dir_fd=run, follow_symlinks=False))
            ):
                return None
    data = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_fields, parse_constant=invalid_number)
    if not isinstance(data, dict) or data.get("project") != repository:
        return None
    row = {
        key: data[key][:500] if isinstance(data.get(key), str) else None
        for key in ("runId", "status", "resultCommit", "failureCategory", "endedAt", "actionsUrl")
    }
    observations = rtk_handoff(data.get("rtkReceipts"))
    if observations:
        row["rtkObservations"] = observations
    return row


def recent_receipts(ai, repository, limit=3, *, active=None):
    if limit <= 0:
        return []
    prefix = "--".join(repository_parts(repository)) + "-"

    # Sort metadata first. A long-lived runner need not decode its entire history.
    pending = []
    rows = []
    try:
        with directory(ai / "logs") as logs:
            for name in os.listdir(logs):
                if name == active or not name.startswith(prefix):
                    continue
                try:
                    with directory(name, logs) as run:
                        info = os.stat("run.json", dir_fd=run, follow_symlinks=False)
                except OSError:
                    continue
                if stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and 0 < info.st_size <= 200000:
                    pending.append((-info.st_mtime_ns, name, info))
            heapq.heapify(pending)
            while pending and len(rows) < limit:
                _, name, info = heapq.heappop(pending)
                try:
                    row = receipt_row(logs, name, repository, info)
                except (OSError, ValueError, RecursionError):
                    continue
                if row is not None and (active is None or row["runId"] != active):
                    rows.append(row)
    except OSError:
        return []
    return rows


def retained_worktrees(ai, repository, work):
    owner, repo = repository_parts(repository)
    folder = ai / "worktrees" / repo
    # Match fleet-generated run IDs, including legacy names without a UUID.
    prefix = re.escape(owner + "--" + repo + "-")
    identity = re.compile(prefix + r"(?:local-)?[0-9]+-[0-9]+-[0-9]+(?:-[0-9a-f]{32})?(?:-verified)?")

    def candidates(fd):
        for name in os.listdir(fd):
            if name.removesuffix("-verified") == work.name.removesuffix("-verified") or not identity.fullmatch(name):
                continue
            try:
                info = os.stat(name, dir_fd=fd, follow_symlinks=False)
            except OSError:
                continue
            if stat.S_ISDIR(info.st_mode):
                yield -info.st_mtime_ns, name

    try:
        with directory(ai / "worktrees") as trees, directory(repo, trees) as fd:
            return [str(folder / name) for _, name in heapq.nsmallest(4, candidates(fd))]
    except OSError:
        return []


def packet(ai, project, root, work, base):
    repository = project["repository"]
    previous = recent_receipts(ai, repository, active=work.name)
    retained = retained_worktrees(ai, repository, work)
    return {
        "repository": repository,
        "baseCommit": base,
        "kind": project.get("kind", "repository"),
        "surfaces": [str(x)[:300] for x in project.get("surfaces", [])[:8]],
        "verificationHints": [str(x)[:500] for x in project.get("verificationHints", [])[:6]],
        "skillsPolicy": str(root / "control-plane/RUNTIME.md"),
        "priorRuns": previous,
        "retainedWorktrees": retained,
        "authority": "Hints only. Verify current files/git state before acting.",
        "memoryPolicy": "Read repo-local AGENTS.md/CLAUDE.md and the smallest relevant skill; do not read whole ledgers or other project transcripts.",
    }


def context_routing_guidance(root):
    """Project the context routing section of the canonical compact policy."""
    source = root / "policies/operational-prompt-hydration.md"
    try:
        for line in source.read_text(encoding="utf-8").splitlines():
            if line.startswith("> "):
                for beginning in ("Use exact source and tests for implementation facts", "Use qualified RTK filtering"):
                    _, marker, guidance = line.partition(beginning)
                    if marker:
                        return marker + guidance
                break
    except (OSError, UnicodeError):
        pass
    return f"Read the context routing and recovery guidance in {source}."


def category(error):
    t = str(error).lower()
    if re.search(r"\blease\b", t):
        return "lease-timeout"
    if "deadline" in t or "timeout" in t:
        return "timeout"
    if "completion" in t or "evidence" in t:
        return "completion-evidence"
    if "uncommitted" in t:
        return "uncommitted-work"
    if "ancestor" in t or "lineage" in t:
        return "commit-lineage"
    if "push" in t or "non-fast-forward" in t:
        return "publication-conflict"
    if "credential" in t or "authentication" in t:
        return "authentication"
    return "execution"
