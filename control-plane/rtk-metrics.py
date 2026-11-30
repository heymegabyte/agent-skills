#!/usr/bin/env python3
"""Export sanitized estimates for one completed run's private RTK history."""

import argparse
from collections import Counter
import hashlib
import json
import os
import platform
import re
import shutil
import stat
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = {
    "total_commands": "tracked_commands",
    "total_input": "estimated_input_tokens",
    "total_output": "estimated_output_tokens",
    "total_saved": "estimated_tokens_saved",
    "total_time_ms": "tracked_time_ms",
    "oversized_excluded": "oversized_excluded",
}


def label(value):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_./:@-]{0,127}", value):
        raise argparse.ArgumentTypeError("expected a short, non-secret identifier")
    return value


def require_private(path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("history must be a private regular file owned by the current user")


def version_of(binary):
    version = subprocess.check_output([binary, "--version"], text=True, timeout=5).strip()
    if not re.fullmatch(r"rtk [0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError("unexpected RTK version banner")
    return version.removeprefix("rtk ")


def collect(binary, database):
    require_private(database)
    env = dict(os.environ, RTK_DB_PATH=str(database.absolute()))
    result = subprocess.run(
        [binary, "gain", "--all", "--format", "json"],
        env=env, capture_output=True, check=True, timeout=10,
    )
    report = json.loads(result.stdout)
    summary = report.get("summary") if isinstance(report, dict) else None
    if not isinstance(summary, dict):
        raise ValueError("unsupported RTK gain summary")
    counters = {}
    for source, target in FIELDS.items():
        value = summary.get(source)
        if type(value) is not int or value < 0:
            raise ValueError(f"invalid RTK counter {source}")
        counters[target] = value
    return counters


CLASSES = ("filtered", "unchanged", "exact", "unqualified", "raw", "disabled", "degraded")


def counters_from(value, keys):
    if not isinstance(value, dict):
        return None
    values = [value.get(key) for key in keys]
    if any(type(number) is not int or number < 0 for number in values):
        return None
    return values


def collect_events(path):
    require_private(path)
    classes = Counter()
    uncovered_bytes = Counter()
    uncovered_commands = Counter()
    usage = Counter()
    seen = set()
    sessions = set()
    raw_bytes = presented_bytes = duration = observations = missing = steps = incomplete_steps = 0
    with path.open("rb") as stream:
        for line in iter(lambda: stream.readline(1024 * 1024 + 1), b""):
            if len(line) > 1024 * 1024:
                raise ValueError("event exceeds size bound")
            event = json.loads(line)
            if event.get("type") not in ("tool_use", "step_finish"):
                continue
            part = event.get("part", {})
            key = (part.get("sessionID"), part.get("id"))
            if not all(isinstance(item, str) and item for item in key):
                raise ValueError("event lacks stable identity")
            sessions.add(key[0])
            if len(sessions) != 1:
                raise ValueError("expected one completed run")
            if key in seen:
                continue
            if len(seen) >= 100_000:
                raise ValueError("event count exceeds bound")
            seen.add(key)
            if event["type"] == "step_finish":
                tokens = part.get("tokens", {})
                fields = ("input", "output", "reasoning", "total")
                base = counters_from(tokens, fields)
                cache = counters_from(tokens.get("cache"), ("read", "write")) if base else None
                if base is None or cache is None:
                    incomplete_steps += 1
                    continue
                usage.update(dict(zip(fields + ("cache_read", "cache_write"), base + cache)))
                steps += 1
                continue
            if part.get("tool") != "bash":
                continue
            observations += 1
            receipt = part.get("state", {}).get("metadata", {}).get("emdashRtk")
            values = counters_from(receipt, ("rawBytes", "presentedBytes", "presentationMs"))
            classification = receipt.get("classification") if values is not None else None
            if classification not in CLASSES or values[1] > values[0]:
                missing += 1
                continue
            classes[classification] += 1
            if classification == "unqualified":
                family = receipt.get("commandFamily")
                family = family if family in DISCOVERY_FAMILIES else "other"
                uncovered_bytes[family] += values[0]
                uncovered_commands[family] += 1
            raw_bytes += values[0]
            presented_bytes += values[1]
            duration += values[2]
    eligible_observed = classes["filtered"] + classes["unchanged"]
    return ({
        "bash_tool_events": observations,
        "missing_receipts": missing,
        "classifications": {name: classes[name] for name in CLASSES},
        "confirmed_eligible_commands": eligible_observed,
        "unqualified_by_raw_bytes": [
            {"family": family, "raw_bytes": size, "commands": uncovered_commands[family]}
            for family, size in uncovered_bytes.most_common()
        ],
        "raw_bytes_observed": raw_bytes,
        "presented_bytes_observed": presented_bytes,
        "presentation_ms_observed": duration,
    }, {"observed_steps": steps, "steps_missing_usage": incomplete_steps, **usage} if steps else None)


DISCOVERY_FAMILIES = ("wrangler", "nx", "storybook", "openspec", "mise", "git", "gh",
                      "pnpm", "npm", "tsc", "eslint", "vitest", "jest", "playwright")


def collect_discovery(binary):
    probe = subprocess.run(
        [binary, "discover", "--all", "--since", "7", "--format", "json"],
        capture_output=True, check=True, timeout=25,
    )
    report = json.loads(probe.stdout)
    fields = ("sessions_scanned", "total_commands", "already_rtk", "already_rtk_estimated",
              "parse_errors", "rtk_disabled_count")
    counters = counters_from(report, fields)
    if counters is None:
        raise ValueError("unsupported Claude discovery summary")
    families = Counter()
    for row in report.get("unsupported", []):
        counts = counters_from(row, ("count",))
        base = row.get("base_command") if counts is not None else None
        if not isinstance(base, str):
            raise ValueError("unsupported Claude discovery command family")
        prefix = base.split()
        family = prefix[0] if prefix and prefix[0] in DISCOVERY_FAMILIES else "other"
        families[family] += counts[0]
    return {
        "scope": "local-claude-history-all-projects",
        "lookback_days": 7,
        "upstream_counts": dict(zip(fields, counters)),
        "unsupported_families_by_frequency": [
            {"family": family, "observed_commands": count}
            for family, count in families.most_common()
        ],
        "uncovered_output_bytes": None,
        "eligible_shell_commands": None,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk", default="rtk")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--database", type=Path)
    source.add_argument("--opencode-events", type=Path)
    source.add_argument("--claude-discover", action="store_true")
    for field in ("run", "profile", "harness", "model-route", "project"):
        parser.add_argument(f"--{field}", required=True, type=label)
    args = parser.parse_args()
    binary = shutil.which(args.rtk)
    if not binary:
        parser.exit(1, "RTK executable unavailable\n")
    try:
        version = version_of(binary)
        counters = collect(binary, args.database) if args.database else None
        adapter, usage = collect_events(args.opencode_events) if args.opencode_events else (None, None)
        discovery = collect_discovery(binary) if args.claude_discover else None
    except (OSError, ValueError, TypeError, AttributeError, subprocess.SubprocessError):
        parser.exit(1, "RTK metrics unavailable for the supplied private history\n")
    source_name = "rtk-gain-isolated-history" if args.database else "opencode-tool-events"
    if args.claude_discover:
        source_name = "rtk-claude-discover"
    print(json.dumps({
        "schema_version": 1,
        "source": source_name,
        "run": args.run,
        "host": platform.node(),
        "profile": args.profile,
        "harness": args.harness,
        "model_route": args.model_route,
        "project": args.project,
        "policy_sha256": hashlib.sha256(
            (ROOT / "policies/operational-prompt-hydration.md").read_bytes()
        ).hexdigest(),
        "rtk_version": version,
        "rtk_estimates": counters,
        "eligible_shell_commands": None,
        "adapter_observations": adapter,
        "discovery_observations": discovery,
        "actual_provider_usage": usage,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
