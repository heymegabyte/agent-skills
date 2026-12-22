#!/usr/bin/env python3
"""Export sanitized estimates for one completed run's private RTK history."""

import argparse
import hashlib
import json
import math
import os
import platform
import re
import shlex
import shutil
import sqlite3
import stat
import subprocess
import sys
from collections import Counter
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CODEX_COMMAND_FIELDS = (
    "completed_command_events",
    "explicit_rtk_eligible",
    "raw_eligible",
    "exact_output",
    "failed_or_declined",
    "unknown",
)
SHELL_SYNTAX = re.compile(r"[|;&<>\n`]|\$\(")
CODEX_RTK_PREFIX = re.compile(
    r"^(?:(?:RTK_DB_PATH|RTK_RECALL_DB|RTK_TEE_DIR)=[A-Za-z0-9_./-]+ )*"
    r'(?:(?:\./|/[A-Za-z0-9_./-]+/)?rtk|"\$HOME/\.local/bin/rtk") '
)
CODEX_USAGE_FIELDS = (
    "input_tokens",
    "cached_input_tokens",
    "cache_write_input_tokens",
    "output_tokens",
    "reasoning_output_tokens",
)
FIELDS = {
    "total_commands": "tracked_commands",
    "total_input": "estimated_input_tokens",
    "total_output": "estimated_output_tokens",
    "total_saved": "estimated_tokens_saved",
    "total_time_ms": "tracked_time_ms",
    "oversized_excluded": "oversized_excluded",
}


def _counter_map(fields, values):
    """Check lengths explicitly for hosts using Python 3.9 without strict zip."""
    if len(fields) != len(values):
        raise ValueError("inconsistent metric dimensions")
    return {field: values[index] for index, field in enumerate(fields)}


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


def collect(binary, database, *, recall_accounting=False):
    require_private(database)
    env = dict(os.environ, RTK_DB_PATH=str(database.absolute()))
    command = [binary, "gain", "--all", "--format", "json"]
    if recall_accounting:
        command.append("--history")
    result = subprocess.run(
        command,
        env=env,
        capture_output=True,
        check=True,
        timeout=10,
    )
    report = _decode_evidence(result.stdout)
    summary = report.get("summary") if isinstance(report, dict) else None
    if not isinstance(summary, dict):
        raise ValueError("unsupported RTK gain summary")
    counters = {}
    for source, target in FIELDS.items():
        value = summary.get(source)
        if type(value) is not int or value < 0:
            raise ValueError(f"invalid RTK counter {source}")
        counters[target] = value
    accounting = report.get("output_accounting") if recall_accounting else None
    if accounting is None:
        return counters, None
    keys = ("recall_events", "unattributed_recall_events", "retrieved_output_tokens")
    values = counters_from(accounting, keys)
    if values is None or values[1] > values[0] or type(accounting.get("measurement_complete")) is not bool:
        raise ValueError("invalid RTK recall accounting")
    return counters, {
        **_counter_map(keys, values),
        "measurement_complete": accounting["measurement_complete"],
    }


CLASSES = ("filtered", "unchanged", "exact", "unqualified", "raw", "disabled", "degraded")


def counters_from(value, keys):
    if not isinstance(value, dict):
        return None
    values = [value.get(key) for key in keys]
    if any(type(number) is not int or not 0 <= number <= 2**53 - 1 for number in values):
        return None
    return values


def _event_fields(pairs):
    fields = {}
    for key, value in pairs:
        if key in fields:
            raise ValueError("duplicate event field")
        fields[key] = value
    return fields


def _finite_number(text):
    number = float(text)
    if not math.isfinite(number):
        raise ValueError("nonfinite evidence number")
    return number


def _decode_evidence(raw):
    try:
        return json.loads(
            raw, object_pairs_hook=_event_fields, parse_float=_finite_number, parse_constant=_finite_number
        )
    except RecursionError as error:
        raise ValueError("evidence nesting exceeds limit") from error


def read_events(path):
    require_private(path)
    with path.open("rb") as stream:
        for line in iter(lambda: stream.readline(1024 * 1024 + 1), b""):
            if len(line) > 1024 * 1024:
                raise ValueError("event exceeds size bound")
            yield _decode_evidence(line)


def read_paperclip_opencode_log(path):
    require_private(path)
    if path.stat().st_size > 32 * 1024 * 1024:
        raise ValueError("Paperclip log exceeds size bound")

    def stdout_lines():
        pending = ""
        for row in read_events(path):
            if not isinstance(row, dict) or row.get("stream") != "stdout" or not isinstance(row.get("chunk"), str):
                continue
            parts = (pending + row["chunk"]).split("\n")
            pending = parts.pop()
            yield from parts
            if len(pending) > 1024 * 1024:
                raise ValueError("Paperclip stdout event exceeds size bound")
        if pending:
            yield pending

    for line in stdout_lines():
        if len(line.encode("utf-8")) > 1024 * 1024:
            raise ValueError("Paperclip stdout event exceeds size bound")
        try:
            event = _decode_evidence(line)
        except json.JSONDecodeError:
            continue
        if isinstance(event, dict) and event.get("type") in ("tool_use", "step_finish"):
            yield event


def read_opencode_tree(database, root_session):
    info = database.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
        raise ValueError("OpenCode database must be an owned regular file")
    with closing(sqlite3.connect(database.absolute().as_uri() + "?mode=ro", uri=True, timeout=2)) as db:
        db.execute("BEGIN")
        sessions = db.execute(
            """
            WITH RECURSIVE tree(id) AS (
                SELECT id FROM session WHERE id = ?
                UNION
                SELECT session.id FROM session JOIN tree ON session.parent_id = tree.id
                LIMIT 257
            )
            SELECT id FROM tree
        """,
            (root_session,),
        ).fetchall()
        if not 1 <= len(sessions) <= 256:
            raise ValueError("OpenCode session tree unavailable or exceeds bound")
        count = 0
        for (session_id,) in sessions:
            rows = db.execute(
                """
                SELECT part.id,
                       CASE WHEN length(CAST(part.data AS BLOB)) <= 1048576 THEN part.data END,
                       json_extract(message.data, '$.providerID'),
                       json_extract(message.data, '$.modelID')
                FROM part LEFT JOIN message
                  ON message.id = part.message_id AND message.session_id = part.session_id
                WHERE part.session_id = ?
            """,
                (session_id,),
            )
            for part_id, encoded, provider, model in rows:
                count += 1
                if count > 100_000:
                    raise ValueError("OpenCode part count exceeds bound")
                if encoded is None:
                    raise ValueError("OpenCode part exceeds size bound")
                part = _decode_evidence(encoded)
                event_type = {"tool": "tool_use", "step-finish": "step_finish"}.get(part.get("type"))
                if event_type:
                    if event_type == "tool_use" and part.get("state", {}).get("status") not in ("completed", "error"):
                        if part.get("tool") != "bash":
                            continue
                        event_type = "unfinished_bash"
                    yield {
                        "type": event_type,
                        "part": {**part, "id": part_id, "sessionID": session_id},
                        "native_route": (provider, model),
                    }


def collect_events(events, *, include_children=False, include_shell_shapes=False):
    classes = Counter()
    uncovered_bytes = Counter()
    uncovered_commands = Counter()
    usage = Counter()
    observed_routes = Counter()
    native_exits = Counter()
    shell_shapes = Counter(dict.fromkeys(("standalone", "shell_syntax", "unavailable"), 0))
    unknown_route_steps = 0
    seen = {}
    sessions = set()
    raw_bytes = presented_bytes = duration = observations = missing = steps = incomplete_steps = 0
    native_truncated = unfinished_bash = missing_native_exits = native_errors_without_receipt = 0
    for event in events:
        if not isinstance(event, dict):
            raise ValueError("invalid event payload")
        event_type = event.get("type")
        if event_type not in ("tool_use", "step_finish") and not (include_children and event_type == "unfinished_bash"):
            continue
        part = event.get("part", {})
        if not isinstance(part, dict):
            raise ValueError("event lacks stable identity")
        key = (part.get("sessionID"), part.get("id"))
        if not all(isinstance(item, str) and item for item in key):
            raise ValueError("event lacks stable identity")
        sessions.add(key[0])
        if not include_children and len(sessions) != 1:
            raise ValueError("expected one completed run")
        # Ignore transport timestamps. Keep only a fixed-size digest of the observed part.
        route = event.get("native_route") if include_children else None
        try:
            encoded = json.dumps([event_type, part, route], sort_keys=True, separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError, RecursionError):
            raise ValueError("invalid event payload") from None
        fingerprint = hashlib.sha256(encoded.encode()).digest()
        if key in seen:
            if seen[key] != fingerprint:
                raise ValueError("conflicting duplicate event")
            continue
        if len(seen) >= 100_000:
            raise ValueError("event count exceeds bound")
        seen[key] = fingerprint
        if event["type"] == "unfinished_bash":
            unfinished_bash += 1
            continue
        if event["type"] == "step_finish":
            if include_children:
                provider, model = event["native_route"]
                if all(
                    isinstance(item, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.:/@-]{0,127}", item)
                    for item in (provider, model)
                ):
                    observed_routes[(provider, model)] += 1
                else:
                    unknown_route_steps += 1
            tokens = part.get("tokens", {})
            fields = ("input", "output", "reasoning", "total")
            base = counters_from(tokens, fields)
            cache = counters_from(tokens.get("cache"), ("read", "write")) if base else None
            if base is None or cache is None:
                incomplete_steps += 1
                continue
            usage.update(_counter_map((*fields, "cache_read", "cache_write"), base + cache))
            steps += 1
            continue
        if part.get("tool") != "bash":
            continue
        observations += 1
        state = part.get("state", {})
        if include_shell_shapes:
            inputs = state.get("input")
            command = inputs.get("command") if isinstance(inputs, dict) else None
            shape = "unavailable"
            if isinstance(command, str) and command.strip():
                shape = "shell_syntax" if SHELL_SYNTAX.search(command) else "standalone"
            shell_shapes[shape] += 1
        metadata = state.get("metadata")
        if not isinstance(metadata, dict):
            metadata = {}
        native_truncated += metadata.get("truncated") is True
        native_exit = metadata.get("exit")
        if type(native_exit) is int and -255 <= native_exit <= 255:
            native_exits[native_exit] += 1
        else:
            missing_native_exits += 1
        receipt = metadata.get("emdashRtk")
        if state.get("status") == "error" and receipt is None:
            native_errors_without_receipt += 1
            continue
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
    routes = (
        {
            "observed_model_routes": [
                {"provider": provider, "model": model, "steps": count}
                for (provider, model), count in sorted(observed_routes.items())
            ],
            "steps_missing_model_route": unknown_route_steps,
            "unfinished_bash_parts": unfinished_bash,
        }
        if include_children
        else {}
    )
    return (
        {
            **routes,
            **({"retained_shell_shapes": dict(shell_shapes)} if include_shell_shapes else {}),
            "provider_step_events": steps + incomplete_steps,
            "provider_steps_missing_usage": incomplete_steps,
            "bash_tool_events": observations,
            "native_truncated_bash_events": native_truncated,
            "native_bash_exit_counts": dict(sorted(native_exits.items())),
            "bash_events_missing_native_exit": missing_native_exits,
            "native_bash_errors_without_receipt": native_errors_without_receipt,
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
        },
        {"observed_steps": steps, "steps_missing_usage": incomplete_steps, **usage} if steps else None,
    )


DISCOVERY_FAMILIES = (
    "wrangler",
    "nx",
    "storybook",
    "openspec",
    "mise",
    "git",
    "gh",
    "pnpm",
    "npm",
    "tsc",
    "eslint",
    "vitest",
    "jest",
    "playwright",
    "rg",
    "sed",
    "tail",
    "wc",
)


def collect_discovery(binary):
    probe = subprocess.run(
        [binary, "discover", "--all", "--since", "7", "--format", "json"],
        capture_output=True,
        check=True,
        timeout=25,
    )
    report = _decode_evidence(probe.stdout)
    fields = (
        "sessions_scanned",
        "total_commands",
        "already_rtk",
        "already_rtk_estimated",
        "parse_errors",
        "rtk_disabled_count",
    )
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
        "upstream_counts": _counter_map(fields, counters),
        "unsupported_families_by_frequency": [
            {"family": family, "observed_commands": count} for family, count in families.most_common()
        ],
        "uncovered_output_bytes": None,
        "eligible_shell_commands": None,
    }


CLAUDE_USAGE_FIELDS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")


def retained_claude_usage(logdir, transcript):
    session = transcript.stem
    if transcript.suffix != ".jsonl" or not re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", session):
        raise ValueError("invalid Claude transcript name")
    recovery = logdir / "rtk-claude-recovery" / session
    info = recovery.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("transcript session has no private recovery scope")
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    limit = 8 * 1024 * 1024
    with os.fdopen(os.open(transcript, flags), "rb") as source:
        info = os.fstat(source.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError("transcript must be a private regular file")
        data = source.read(limit + 1)
    if len(data) > limit:
        raise ValueError("transcript exceeds size limit")

    snapshots = {}
    malformed = 0
    for line in data.splitlines():
        try:
            row = _decode_evidence(line)
        except (ValueError, RecursionError):
            malformed += 1
            continue
        if not isinstance(row, dict) or row.get("type") != "assistant" or row.get("sessionId") != session:
            continue
        message = row.get("message")
        identity = message.get("id") if isinstance(message, dict) else None
        if not isinstance(identity, str) or not identity or len(identity) > 128:
            malformed += 1
            continue
        values = counters_from(message.get("usage"), CLAUDE_USAGE_FIELDS)
        # A duplicate with different counters is ambiguous. Keep that message unknown.
        snapshots[identity] = values if snapshots.get(identity, values) == values else None

    complete = [values for values in snapshots.values() if values is not None]
    return {
        "scope": "retained-claude-session",
        "run_linkage": "caller-supplied",
        "observed_messages": len(snapshots),
        "messages_missing_usage": len(snapshots) - len(complete),
        "malformed_rows": malformed,
        "totals": {key: sum(row[i] for row in complete) for i, key in enumerate(CLAUDE_USAGE_FIELDS)}
        if complete
        else None,
    }


def validated_claude_usage(entry):
    if entry.get("runtime") not in ("claude", "claude-deepseek") or not isinstance(entry.get("events"), list):
        return None
    events = [event["usage"] for event in entry["events"] if isinstance(event, dict) and "usage" in event]
    if len(events) != 1:
        return None
    values = counters_from(events[0], CLAUDE_USAGE_FIELDS)
    if values is None:
        return None
    return entry["runtime"], _counter_map(CLAUDE_USAGE_FIELDS, values)


OPENCODE_USAGE_FIELDS = (
    "observed_steps",
    "steps_missing_usage",
    "input",
    "output",
    "reasoning",
    "total",
    "cache_read",
    "cache_write",
)


def validated_opencode_usage(entry):
    if entry.get("runtime") != "opencode":
        return None
    values = counters_from(entry.get("rtkProviderUsage"), OPENCODE_USAGE_FIELDS)
    # collect_events counts complete and missing steps in disjoint buckets.
    if values is None or values[0] == 0:
        return None
    return _counter_map(OPENCODE_USAGE_FIELDS, values)


HTTP_FALLBACK_USAGE_FIELDS = (
    "prompt_tokens",
    "completion_tokens",
    "total_tokens",
    "prompt_cache_hit_tokens",
    "prompt_cache_miss_tokens",
)


def http_fallback_usage(entry):
    events = entry.get("events")
    if not isinstance(events, list):
        return None
    usage_events = [event["usage"] for event in events if isinstance(event, dict) and "usage" in event]
    if len(usage_events) != 1:
        return None
    values = counters_from(usage_events[0], HTTP_FALLBACK_USAGE_FIELDS)
    if values is None:
        return None
    prompt, completion, total, cache_hit, cache_miss = values
    if total != prompt + completion or cache_hit + cache_miss != prompt:
        return None
    return _counter_map(HTTP_FALLBACK_USAGE_FIELDS, values)


def observed_claude_failures(observation):
    fields = ("bash_tool_events", "observed_completed_bash_payloads", "observed_native_bash_failures")
    counts = counters_from(observation, fields)
    if counts is None:
        return 0
    events, completed, failures = counts
    return failures if completed + failures <= events else 0


def validated_codex_commands(entry):
    counts = counters_from(entry.get("codexCommandObservations"), CODEX_COMMAND_FIELDS)
    if counts is not None and counts[0] > 0 and counts[0] == sum(counts[1:]):
        return _counter_map(CODEX_COMMAND_FIELDS, counts)
    return None


def codex_command_summary(counts, observed, total):
    return {
        "runs_observed": observed,
        "runs_without_observations": total - observed,
        "eligible_commands": counts["explicit_rtk_eligible"] + counts["raw_eligible"] if observed else None,
        "counts": dict(counts) if observed else None,
    }


def codex_provider_usage(entry):
    if entry.get("runtime") not in ("codex", "codex-1"):
        return None
    counts = counters_from(entry.get("codexProviderUsage"), CODEX_USAGE_FIELDS)
    return _counter_map(CODEX_USAGE_FIELDS, counts) if counts is not None else None


def codex_native_estimates(entry):
    fields = tuple(FIELDS.values())
    counts = counters_from(entry.get("rtkCodexEstimates"), fields)
    if counts is not None and counts[0] > 0 and counts[-1] <= counts[0]:
        return _counter_map(fields, counts)
    return None


def summarize_fleet_records(paths):
    """Count observed receipts without inferring an estate-wide denominator."""
    classes = Counter()
    families = Counter()
    family_bytes = Counter()
    covered = set()
    received = set()
    zero_bash = set()
    unknown_bash = set()
    partial_bash = set()
    runs = set()
    missing = native_errors = claude_failures = 0
    runs_with_native_error_counts = set()
    persisted_filtered = 0
    backend_only_runs = backend_only_bash = backend_only_eligible = backend_only_failures = 0
    native_truncated = 0
    claude_usage = {}
    opencode_usage = Counter()
    opencode_step_coverage = Counter()
    fallback_usage = Counter()
    codex_commands = Counter()
    codex_usage_totals = Counter()
    codex_estimate_totals = Counter()
    runs_with_codex_commands = codex_usage_runs = codex_estimate_runs = 0
    cli_attempt_fields = ("acceptedReply", "rejectedReply", "deadline", "rateLimited")
    cli_attempt_outcomes = Counter(dict.fromkeys(cli_attempt_fields, 0))
    runs_with_runtime = http_fallback_runs = 0
    runs_with_cli_attempt_counts = http_fallback_runs_with_cli_attempt_counts = 0
    for path in paths:
        if not path.is_file():
            raise ValueError("fleet record is not a regular file")
        with path.open("rb") as source:
            raw = source.read(1024 * 1024 + 1)
        if len(raw) > 1024 * 1024:
            raise ValueError("fleet record exceeds size limit")
        record = _decode_evidence(raw)
        run = record.get("runId") if isinstance(record, dict) else None
        if not isinstance(run, str) or not run.strip():
            raise ValueError("fleet record has no run identity")
        if run in runs:
            raise ValueError("duplicate fleet run identity")
        runs.add(run)
        compute = record.get("compute")
        matching_compute = (
            [entry for entry in compute if isinstance(entry, dict) and entry.get("runId") == run]
            if isinstance(compute, list)
            else []
        )
        if len(matching_compute) == 1:
            entry = matching_compute[0]
            counts = validated_codex_commands(entry)
            if counts is not None:
                runs_with_codex_commands += 1
                codex_commands.update(counts)
            usage = codex_provider_usage(entry)
            if usage is not None:
                codex_usage_totals.update(usage)
                codex_usage_runs += 1
            estimates = codex_native_estimates(entry)
            if estimates is not None:
                codex_estimate_totals.update(estimates)
                codex_estimate_runs += 1
            runtime = entry.get("runtime")
            is_http_fallback = runtime == "deepseek-http-fallback"
            runs_with_runtime += int(isinstance(runtime, str) and bool(runtime.strip()))
            if is_http_fallback:
                http_fallback_runs += 1
                usage = http_fallback_usage(entry)
                if usage is not None:
                    fallback_usage.update({"runs_observed": 1, **usage})
            attempt_counts = counters_from(entry.get("cliAttemptOutcomes"), cli_attempt_fields)
            if attempt_counts is not None:
                runs_with_cli_attempt_counts += 1
                http_fallback_runs_with_cli_attempt_counts += int(is_http_fallback)
                cli_attempt_outcomes.update(_counter_map(cli_attempt_fields, attempt_counts))
            observed_usage = validated_claude_usage(entry)
            if observed_usage is not None:
                runtime, usage = observed_usage
                claude_usage.setdefault(runtime, Counter()).update({"runs": 1, **usage})
            observed_usage = validated_opencode_usage(entry)
            if observed_usage is not None:
                opencode_usage.update({"runs": 1, **observed_usage})
        receipts = record.get("rtkReceipts", [])
        if not isinstance(receipts, list):
            raise ValueError("invalid fleet receipts")
        bash_counts = []
        opencode_step_counts = []
        for receipt in receipts:
            adapter = receipt.get("adapterObservations") if isinstance(receipt, dict) else None
            if not isinstance(adapter, dict) or not adapter:
                bash_counts.append(None)
                continue
            received.add(run)
            if "provider_step_events" in adapter or "provider_steps_missing_usage" in adapter:
                opencode_step_counts.append(
                    counters_from(adapter, ("provider_step_events", "provider_steps_missing_usage"))
                )
            count = counters_from(adapter, ("bash_tool_events",))
            claude = receipt.get("harness") == "claude"
            if claude and count is None:
                count = counters_from(adapter, ("observed_completed_bash_payloads",))
            observed = adapter.get("classifications")
            valid_classes = (*CLASSES, "native_persisted") if claude else CLASSES
            counters = (
                {
                    name: number
                    for name, number in observed.items()
                    if name in valid_classes and type(number) is int and 0 <= number <= 2**53 - 1
                }
                if isinstance(observed, dict)
                else {}
            )
            missing_receipts = counters_from(adapter, ("missing_receipts",))
            missing_count = missing_receipts[0] if missing_receipts is not None else 0
            errors = counters_from(adapter, ("native_bash_errors_without_receipt",))
            error_count = errors[0] if errors is not None and count is not None and errors[0] <= count[0] else None
            failures = observed_claude_failures(adapter) if claude else 0
            # Classified, missing and failed events are disjoint. Truncation and
            # persistence are attributes of those events, not additional events.
            accounted = sum(counters.values()) + missing_count + (error_count or 0) + failures
            if count is not None and accounted > count[0]:
                bash_counts.append(None)
                continue
            bash_counts.append(count[0] if count is not None else None)
            claude_failures += failures
            truncated = counters_from(adapter, ("native_truncated_bash_events",))
            if truncated is not None and count is not None and truncated[0] <= count[0]:
                native_truncated += truncated[0]
            if error_count is not None:
                native_errors += error_count
                runs_with_native_error_counts.add(run)
            missing += missing_count
            if claude:
                persisted = counters_from(adapter, ("persisted_filtered_payloads",))
                if persisted is not None and persisted[0] <= counters.get("filtered", 0):
                    persisted_filtered += persisted[0]
            if sum(counters.values()):
                covered.add(run)
            classes.update(counters)
            uncovered = adapter.get("unqualified_by_raw_bytes")
            if not isinstance(uncovered, list):
                continue
            breakdown = []
            for row in uncovered:
                values = counters_from(row, ("commands", "raw_bytes"))
                if values is not None and values[0] > 0 and row.get("family") in (*DISCOVERY_FAMILIES, "other"):
                    breakdown.append((row["family"], *values))
            if sum(commands for _, commands, _ in breakdown) <= counters.get("unqualified", 0):
                for family, commands, size in breakdown:
                    families[family] += commands
                    family_bytes[family] += size
        if run not in received and len(matching_compute) == 1:
            backend = matching_compute[0].get("rtkObservations")
            counts = counters_from(backend, ("observed_completed_bash_payloads", "confirmed_eligible_commands"))
            if counts is not None and counts[1] <= counts[0]:
                backend_only_runs += 1
                backend_only_bash += counts[0]
                backend_only_eligible += counts[1]
                backend_only_failures += observed_claude_failures(backend)
        if len(opencode_step_counts) == 1 and opencode_step_counts[0] is not None:
            steps, absent = opencode_step_counts[0]
            if absent <= steps:
                opencode_step_coverage.update({"runs_observed": 1, "steps": steps, "steps_missing_usage": absent})
        if bash_counts and all(count == 0 for count in bash_counts) and run not in covered:
            zero_bash.add(run)
        positive_bash = any(count is not None and count > 0 for count in bash_counts)
        if (positive_bash or run in covered) and None in bash_counts:
            partial_bash.add(run)
        if not positive_bash and run not in covered and run not in zero_bash:
            unknown_bash.add(run)
    return {
        "schema_version": 1,
        "source": "observed-fleet-records",
        "codex_command_observations": codex_command_summary(codex_commands, runs_with_codex_commands, len(runs)),
        "codex_provider_usage": {
            "runs_observed": codex_usage_runs,
            "totals": dict(codex_usage_totals) if codex_usage_runs else None,
        },
        "codex_native_estimates": {
            "runs_observed": codex_estimate_runs,
            "totals": dict(codex_estimate_totals) if codex_estimate_runs else None,
        },
        "claude_provider_usage_by_runtime": dict(sorted(claude_usage.items())),
        "opencode_provider_usage": dict(opencode_usage) if opencode_usage else None,
        "opencode_provider_step_coverage": dict(opencode_step_coverage) if opencode_step_coverage else None,
        "http_fallback_provider_usage": {
            "runs_observed": fallback_usage["runs_observed"],
            "runs_unknown": http_fallback_runs - fallback_usage["runs_observed"],
            "totals": {field: fallback_usage[field] for field in HTTP_FALLBACK_USAGE_FIELDS}
            if fallback_usage["runs_observed"]
            else None,
        },
        "runs": len(runs),
        "backend_runtime_observations": {
            "runs_observed": runs_with_runtime,
            "runs_unknown": len(runs) - runs_with_runtime,
            "observed_http_fallback_runs": http_fallback_runs,
        },
        "cli_attempt_observations": {
            "runs_observed": runs_with_cli_attempt_counts,
            "runs_unknown": len(runs) - runs_with_cli_attempt_counts,
            "observed_http_fallback_runs": http_fallback_runs_with_cli_attempt_counts,
            "outcomes": dict(cli_attempt_outcomes) if runs_with_cli_attempt_counts else None,
        },
        "runs_with_adapter_receipts": len(received),
        "runs_without_adapter_receipts": len(runs - received),
        "runs_with_zero_observed_bash_events": len(zero_bash),
        "runs_with_unknown_bash_coverage": len(unknown_bash),
        "runs_without_bash_observations": len(unknown_bash) - backend_only_runs,
        "runs_with_partial_bash_coverage": len(partial_bash),
        "backend_only_observations": {
            "runs": backend_only_runs,
            "completed_bash_payloads": backend_only_bash,
            "confirmed_eligible_commands": backend_only_eligible,
            "observed_native_bash_failures": backend_only_failures,
        },
        "runs_with_classified_output": len(covered),
        "runs_without_classified_output": len(runs - covered),
        "confirmed_eligible_commands": classes["filtered"] + classes["unchanged"],
        "filtered_commands": classes["filtered"],
        "observed_missing_receipts": missing,
        "observed_native_bash_errors_without_receipt": native_errors,
        "observed_claude_native_bash_failures": claude_failures,
        "runs_with_native_bash_error_counts": len(runs_with_native_error_counts),
        "native_truncated_bash_events": native_truncated,
        "native_persisted_payloads": classes["native_persisted"],
        "persisted_filtered_payloads": persisted_filtered,
        "classifications": {name: classes[name] for name in (*CLASSES, "native_persisted")},
        "unqualified_by_raw_bytes": [
            {"family": name, "raw_bytes": size, "commands": families[name]}
            for name, size in sorted(family_bytes.items(), key=lambda row: (-row[1], row[0]))
        ],
    }


def summarize_telemetry_journal(path):
    """Measure retained gateway observations without exposing private receipt bodies."""
    require_private(path)
    streams = {}
    gateway = {}
    retained = 0
    byte_fields = ("raw_bytes_observed", "presented_bytes_observed")
    with closing(sqlite3.connect(path.absolute().as_uri() + "?mode=ro", uri=True, timeout=1)) as db:
        rows = db.execute(
            "SELECT stream, CASE WHEN length(CAST(payload AS BLOB)) <= 1048576 THEN payload END "
            "FROM receipts ORDER BY sequence LIMIT 501"
        )
        for retained, (stream, body) in enumerate(rows, 1):
            if retained > 500 or body is None:
                raise ValueError("telemetry journal exceeds a retained row or size bound")
            row = _decode_evidence(body)
            trace = row.get("traceId") if isinstance(row, dict) else None
            if not isinstance(trace, str) or not re.fullmatch(r"[a-f0-9]{32}", trace) or trace == "0" * 32:
                continue
            streams.setdefault(trace, Counter())[stream] += 1
            adapter_hash = row.get("adapterSha256")
            if stream == "langfuse" and isinstance(adapter_hash, str) and re.fullmatch(r"[a-f0-9]{64}", adapter_hash):
                observations = row.get("rtkObservations")
                run = row.get("runId")
                gateway[trace] = (
                    counters_from(observations, ("confirmed_eligible_commands",)),
                    counters_from(observations, byte_fields),
                    run if isinstance(run, str) and 0 < len(run) <= 128 else None,
                    validated_opencode_usage(row),
                    validated_codex_commands(row),
                    codex_provider_usage(row),
                    codex_native_estimates(row),
                )

    coverage = Counter()
    sizes = Counter()
    paired_runs = Counter()
    reported_usage = {}
    codex_receipts = {}
    for trace, (eligible, byte_counts, run, usage, codex_commands, codex_usage, estimates) in gateway.items():
        if streams[trace] != {"langfuse": 1, "eight-pillar": 1}:
            continue
        coverage["paired_gateway_traces"] += 1
        if run is not None:
            paired_runs[run] += 1
            if usage is not None:
                reported_usage[run] = usage
            codex_receipts[run] = (codex_commands, codex_usage, estimates)
        if eligible is None:
            continue
        coverage["traces_with_eligible_observations"] += 1
        coverage["confirmed_eligible_commands"] += eligible[0]
        if byte_counts is not None and byte_counts[1] <= byte_counts[0]:
            coverage["traces_with_byte_observations"] += 1
            sizes.update(_counter_map(byte_fields, byte_counts))
    totals = Counter()
    usage_runs = 0
    for run, usage in reported_usage.items():
        if paired_runs[run] == 1:
            totals.update(usage)
            usage_runs += 1
    codex_command_totals = Counter()
    codex_usage_totals = Counter()
    codex_estimate_totals = Counter()
    codex_command_runs = codex_usage_runs = codex_estimate_runs = unique_runs = 0
    for run, (commands, usage, estimates) in codex_receipts.items():
        if paired_runs[run] != 1:
            continue
        unique_runs += 1
        if commands is not None:
            codex_command_totals.update(commands)
            codex_command_runs += 1
        if usage is not None:
            codex_usage_totals.update(usage)
            codex_usage_runs += 1
        if estimates is not None:
            codex_estimate_totals.update(estimates)
            codex_estimate_runs += 1
    paired = coverage["paired_gateway_traces"]
    return {
        "schema_version": 1,
        "source": "retained-gateway-telemetry-journal",
        "retained_rows": retained,
        "gateway_traces": len(gateway),
        "paired_gateway_traces": paired,
        "gateway_traces_without_unique_pair": len(gateway) - paired,
        "codex_native_estimates": {
            "runs_observed": codex_estimate_runs,
            "totals": dict(codex_estimate_totals) if codex_estimate_runs else None,
        },
        "codex_command_observations": codex_command_summary(codex_command_totals, codex_command_runs, unique_runs),
        "codex_provider_usage": {
            "runs_observed": codex_usage_runs,
            "totals": dict(codex_usage_totals) if codex_usage_runs else None,
        },
        "traces_with_eligible_observations": coverage["traces_with_eligible_observations"],
        "confirmed_eligible_commands": coverage["confirmed_eligible_commands"],
        "traces_with_byte_observations": coverage["traces_with_byte_observations"],
        "observed_bytes": dict(sizes) if coverage["traces_with_byte_observations"] else None,
        "opencode_provider_usage": {
            "runs_observed": usage_runs,
            "totals": dict(totals) if usage_runs else None,
        },
    }


def summarize_recovery_stores(paths):
    from rtk_artifacts import Artifacts

    seen = set()
    observed = 0
    totals = Counter()
    for path in paths:
        store = Artifacts(path, create=False)
        info = store.directory.lstat()
        identity = (info.st_dev, info.st_ino)
        if identity in seen:
            raise ValueError("duplicate RTK recovery store")
        seen.add(identity)
        stats = store.recovery_stats()
        if stats is not None:
            observed += 1
            totals.update(stats)
    return {
        "schema_version": 1,
        "source": "observed-adapter-recovery",
        "stores_observed": observed,
        "stores_unknown": len(seen) - observed,
        "retrieval_totals": dict(totals) if observed else None,
    }


def collect_codex_commands(stream, *, retained=False):
    from rtk_output import COMMAND_FAMILIES, EXACT_INVOCATION, PATTERNS

    counts = Counter(dict.fromkeys(CODEX_COMMAND_FIELDS, 0))
    unknown = {}
    shell_shapes = Counter(dict.fromkeys(("standalone", "shell_syntax", "unavailable"), 0))
    audit_families = {*COMMAND_FAMILIES, "cat", "python", "python3", "node", "rtk"}
    simple_rg = re.compile(
        r"rg -nH [A-Za-z0-9_][A-Za-z0-9_.-]* (?:[A-Za-z0-9_./][A-Za-z0-9_./-]*)(?: [A-Za-z0-9_./][A-Za-z0-9_./-]*)*"
    )
    for line in stream:
        try:
            event = _decode_evidence(line)
        except (ValueError, RecursionError):
            continue
        if not isinstance(event, dict):
            continue
        if retained:
            payload = event.get("payload")
            if (
                event.get("type") != "event_msg"
                or not isinstance(payload, dict)
                or payload.get("type") != "item_completed"
            ):
                continue
            item = payload.get("item")
            if not isinstance(item, dict) or item.get("type") != "CommandExecution":
                continue
        else:
            if event.get("type") != "item.completed":
                continue
            item = event.get("item")
            if not isinstance(item, dict) or item.get("type") != "command_execution":
                continue
        counts["completed_command_events"] += 1
        if retained:
            argv = item.get("command")
            if not isinstance(argv, list) or not argv or not all(isinstance(part, str) for part in argv):
                shell_shapes["unavailable"] += 1
            elif len(argv) == 3 and Path(argv[0]).name in ("bash", "sh", "zsh") and argv[1] in ("-c", "-lc"):
                # A conservative shape indicator, including syntax within quoted literals.
                shape = "shell_syntax" if SHELL_SYNTAX.search(argv[2]) else "standalone"
                shell_shapes[shape] += 1
            else:
                shell_shapes["standalone"] += 1
        status = item.get("status")
        exit_code = item.get("exit_code")
        if status in ("failed", "declined") or (type(exit_code) is int and exit_code != 0):
            counts["failed_or_declined"] += 1
            continue
        command = item.get("command")
        if retained and isinstance(command, list) and command and all(isinstance(part, str) for part in command):
            command = shlex.join(command)
        if (
            status != "completed"
            or type(exit_code) is not int
            or exit_code != 0
            or not isinstance(command, str)
            or len(command) > 16384
        ):
            counts["unknown"] += 1
            continue
        try:
            parts = shlex.split(command)
        except ValueError:
            counts["unknown"] += 1
            continue
        if len(parts) == 3 and Path(parts[0]).name in ("bash", "sh", "zsh") and parts[1] in ("-c", "-lc"):
            command = parts[2]
        prefix = CODEX_RTK_PREFIX.match(command)
        if prefix:
            command = command[prefix.end() :]
        # One exact invocation cannot establish how a compound shell item ran.
        standalone = not SHELL_SYNTAX.search(command)
        if standalone and command.startswith("bypass ") and prefix:
            counts["exact_output"] += 1
        elif standalone and EXACT_INVOCATION.search(command):
            counts["exact_output"] += 1
        elif standalone and (
            simple_rg.fullmatch(command) or any(pattern.fullmatch(command) for pattern, _ in PATTERNS)
        ):
            counts["explicit_rtk_eligible" if prefix else "raw_eligible"] += 1
        else:
            counts["unknown"] += 1
            if retained:
                try:
                    argv = shlex.split(command)
                except ValueError:
                    continue
                family = Path(argv[0]).name if argv else "other"
                if family not in audit_families:
                    family = "other"
                aggregate = unknown.setdefault(family, {"commands": 0, "rendered_bytes": 0, "missing_output": 0})
                aggregate["commands"] += 1
                output = item.get("aggregated_output")
                if isinstance(output, str):
                    aggregate["rendered_bytes"] += len(output.encode("utf-8", errors="replace"))
                else:
                    aggregate["missing_output"] += 1
    if retained:
        return {
            "command_observations": dict(counts),
            "retained_shell_shapes": dict(shell_shapes),
            "unknown_output_by_leading_command": unknown,
        }
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk", default="rtk")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--fleet-record", type=Path, action="append")
    source.add_argument("--telemetry-journal", type=Path, help="Summarize retained private gateway telemetry")
    source.add_argument("--adapter-recovery-store", type=Path, action="append")
    source.add_argument("--database", type=Path)
    source.add_argument("--codex-events-stdin", action="store_true")
    source.add_argument(
        "--codex-session-file",
        type=Path,
        help="Read a matching private Codex session and aggregate retained command output",
    )
    source.add_argument("--opencode-events", type=Path)
    source.add_argument("--opencode-session-db", type=Path)
    parser.add_argument(
        "--native-recall-accounting",
        action="store_true",
        help="Export aggregate native recall observations from --database when supported",
    )
    parser.add_argument("--opencode-root-session", type=label)
    source.add_argument("--claude-discover", action="store_true")
    source.add_argument("--claude-run-dir", type=Path, help="Read retained Claude RTK observations")
    parser.add_argument(
        "--claude-transcript", type=Path, help="Recover counters from a matching private native Claude transcript"
    )
    labels = ("run", "profile", "harness", "model-route", "project")
    for field in labels:
        parser.add_argument(f"--{field}", type=label)
    args = parser.parse_args()
    if args.claude_transcript and not args.claude_run_dir:
        parser.error("--claude-transcript requires --claude-run-dir")
    if args.native_recall_accounting and args.database is None:
        parser.error("--native-recall-accounting requires --database")
    if bool(args.opencode_session_db) != bool(args.opencode_root_session):
        parser.error("--opencode-session-db and --opencode-root-session must be supplied together")
    if args.codex_events_stdin:
        print(json.dumps(collect_codex_commands(sys.stdin)))
        return 0
    if args.codex_session_file:
        try:
            with args.codex_session_file.open(encoding="utf-8") as session:
                print(json.dumps(collect_codex_commands(session, retained=True), indent=2))
        except (OSError, ValueError):
            parser.exit(1, "RTK metrics unavailable for the supplied private Codex session\n")
        return 0
    if args.telemetry_journal:
        try:
            print(json.dumps(summarize_telemetry_journal(args.telemetry_journal), indent=2))
        except (OSError, ValueError, sqlite3.Error):
            parser.exit(1, "RTK metrics unavailable for the supplied private telemetry journal\n")
        return 0
    if args.adapter_recovery_store:
        try:
            print(json.dumps(summarize_recovery_stores(args.adapter_recovery_store), indent=2))
        except (OSError, ValueError):
            parser.exit(1, "RTK metrics unavailable for the supplied recovery stores\n")
        return 0
    if args.fleet_record:
        try:
            print(json.dumps(summarize_fleet_records(args.fleet_record), indent=2))
        except (OSError, ValueError, AttributeError, TypeError, RecursionError):
            parser.exit(1, "RTK metrics unavailable for the supplied fleet records\n")
        return 0
    for field in labels:
        if getattr(args, field.replace("-", "_")) is None:
            parser.error(f"--{field} is required for a single-run source")
    binary = shutil.which(args.rtk)
    if not binary:
        parser.exit(1, "RTK executable unavailable\n")
    try:
        version = version_of(binary)
        counters, native_recalls = (None, None)
        if args.database:
            counters, native_recalls = collect(binary, args.database, recall_accounting=args.native_recall_accounting)
        adapter, usage = None, None
        observed_provenance = None
        observed_run_binding = None
        if args.opencode_events:
            adapter, usage = collect_events(read_events(args.opencode_events))
        elif args.opencode_session_db:
            adapter, usage = collect_events(
                read_opencode_tree(args.opencode_session_db, args.opencode_root_session),
                include_children=True,
            )
        elif args.claude_run_dir:
            from rtk_claude_observations import collect_claude_observations

            receipt = collect_claude_observations(args.claude_run_dir)
            if receipt is None:
                raise ValueError("no retained Claude observations")
            adapter = receipt["adapterObservations"]
            observed_provenance = receipt.get("provenance")
            observed_run_binding = receipt.get("runBinding")
            if args.claude_transcript:
                usage = retained_claude_usage(args.claude_run_dir, args.claude_transcript)
        discovery = collect_discovery(binary) if args.claude_discover else None
    except (OSError, ValueError, TypeError, AttributeError, RecursionError, sqlite3.Error, subprocess.SubprocessError):
        parser.exit(1, "RTK metrics unavailable for the supplied private history\n")
    source_name = "rtk-gain-isolated-history" if args.database else "opencode-tool-events"
    if args.opencode_session_db:
        source_name = "opencode-native-session-tree"
    if args.claude_discover:
        source_name = "rtk-claude-discover"
    if args.claude_run_dir:
        source_name = "claude-retained-observations"
    print(
        json.dumps(
            {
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
                **({"observed_provenance": observed_provenance} if observed_provenance else {}),
                **({"observed_run_binding": observed_run_binding} if observed_run_binding else {}),
                "rtk_estimates": counters,
                **({"native_recall_accounting": native_recalls} if args.native_recall_accounting else {}),
                "eligible_shell_commands": None,
                "adapter_observations": adapter,
                "discovery_observations": discovery,
                "actual_provider_usage": usage,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
