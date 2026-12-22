#!/usr/bin/env python3
"""Deliver sanitized OMEN and Paperclip OpenCode receipts from the credentialed host."""

import argparse
import base64
import fcntl
import hashlib
import http.client
import json
import math
import os
import re
import runpy
import sqlite3
import stat
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from contextlib import ExitStack, closing, contextmanager
from pathlib import Path

READER = Path(__file__).with_name("rtk-opencode-graph-receipt.py")
SCHEMA = runpy.run_path(str(READER))
ORIGIN = "https://us.cloud.langfuse.com"
ROUTE = "litellm/deepseek-v4-pro"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def decode(data):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("duplicate JSON field")
            result[key] = value
        return result

    def invalid(_):
        raise ValueError("invalid JSON number")

    def finite(value):
        number = float(value)
        return number if math.isfinite(number) else invalid(value)

    return json.loads(data, object_pairs_hook=unique, parse_constant=invalid, parse_float=finite)


def check_span(trace):
    if trace[:16] == "0" * 16:
        raise ValueError("invalid span identity")


def require_private(info):
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
        raise ValueError("collector state file is not private")


@contextmanager
def attempts(root, preview):
    if not preview:
        root.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        info = root.lstat()
    except FileNotFoundError:
        if not preview:
            raise
        yield None
        return
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("collector state directory is not private")
    path = root / "attempts.db"
    with ExitStack() as stack:
        if not preview:
            flags = os.O_CREAT | os.O_NOFOLLOW | os.O_WRONLY | os.O_NONBLOCK
            lock = stack.enter_context(os.fdopen(os.open(root / "lock", flags, 0o600), "w"))
            require_private(os.fstat(lock.fileno()))
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            require_private(path.lstat())
        except FileNotFoundError:
            if preview:
                yield None
                return
            os.close(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
        mode = "ro" if preview else "rw"
        uri = path.absolute().as_uri() + "?mode=" + mode
        db = stack.enter_context(closing(sqlite3.connect(uri, uri=True)))
        if not preview:
            db.execute("CREATE TABLE IF NOT EXISTS attempts (trace TEXT PRIMARY KEY)")
        yield db


def check_acknowledgement(result):
    if not isinstance(result, dict) or set(result) - {"partialSuccess"}:
        raise ValueError("invalid Cloud acknowledgement")
    partial = result.get("partialSuccess", {})
    if not isinstance(partial, dict) or set(partial) - {"rejectedSpans", "errorMessage"}:
        raise ValueError("invalid Cloud acknowledgement")
    rejected = partial.get("rejectedSpans", 0)
    if not ((type(rejected) is int and rejected == 0) or rejected == "0"):
        raise ValueError("Cloud rejected receipt")
    message = partial.get("errorMessage", "")
    if not isinstance(message, str):
        raise ValueError("invalid Cloud acknowledgement")
    return bool(message)


def validated(row, *, paperclip=False):
    patterns = {
        "run_id": SCHEMA["RUN_ID"],
        "trace_id": r"[a-f0-9]{32}",
        "start_ns": r"[0-9]{19}",
        "policy_sha256": r"[a-f0-9]{64}",
        "rtk_version": r"[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}",
    }
    if paperclip:
        del patterns["policy_sha256"], patterns["rtk_version"]
    out = {}
    for name, pattern in patterns.items():
        value = row.get(name)
        if not isinstance(value, str) or not re.fullmatch(pattern, value):
            raise ValueError("invalid projected identity")
        out[name] = value
    for name, maximum in (("duration_ms", 86_400_000), ("exit_code", 255)):
        value = row.get(name)
        if type(value) is not int or not 0 <= value <= maximum:
            raise ValueError("invalid projected counter")
        out[name] = value
    check_span(out["trace_id"])
    route_key = "configured_model_route" if paperclip else "model_route"
    if (
        paperclip
        and out["trace_id"] != hashlib.sha256(f"paperclip-opencode-rtk:{out['run_id']}".encode()).hexdigest()[:32]
    ):
        raise ValueError("unexpected Paperclip trace identity")
    route = row.get(route_key)
    routes = SCHEMA["PAPERCLIP_ROUTES"] if paperclip else (ROUTE,)
    if not out["duration_ms"] or route not in routes:
        raise ValueError("invalid projected route or duration")
    counts = SCHEMA["project_counters"](row.get("observations"), SCHEMA["COUNTERS"])
    if (
        counts["presented_bytes_observed"] > counts["raw_bytes_observed"]
        or counts["confirmed_eligible_commands"] > counts["bash_tool_events"]
    ):
        raise ValueError("inconsistent projected RTK counts")
    if paperclip:
        out[route_key] = route
    out["observations"] = counts
    usage = row.get("provider_usage")
    out["provider_usage"] = SCHEMA["project_counters"](usage, SCHEMA["USAGE"]) if usage is not None else {}
    return out


def pull(since_ns):
    result = subprocess.run(
        ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "omen", "python3", "-", "--since-ns", str(since_ns)],
        input=READER.read_bytes(),
        capture_output=True,
        timeout=20,
        check=True,
    )
    if len(result.stdout) > 256 * 1024:
        raise ValueError("remote receipt batch exceeds size bound")
    rows = decode(result.stdout)
    if not isinstance(rows, list) or len(rows) > 128 or any(not isinstance(row, dict) for row in rows):
        raise ValueError("unexpected remote receipt batch")
    receipts = [validated(row) for row in rows]
    if len({row["trace_id"] for row in receipts}) != len(receipts):
        raise ValueError("duplicate trace identity in receipt batch")
    return receipts


def cloud_request(headers, path, body=None):
    request = urllib.request.Request(ORIGIN + path, headers=headers, data=body)
    opener = urllib.request.build_opener(NoRedirect())
    attempts = 2 if body is None else 1
    for attempt in range(attempts):
        try:
            with opener.open(request, timeout=8) as response:
                if response.status != 200:
                    raise ValueError("unexpected Cloud HTTP status")
                data = response.read(1024 * 1024 + 1)
                if len(data) > 1024 * 1024:
                    raise ValueError("Cloud response exceeds size bound")
                result = decode(data)
                if not isinstance(result, dict):
                    raise ValueError("invalid Cloud response")
                return result
        except urllib.error.HTTPError as error:
            error.close()
            if attempt + 1 == attempts or error.code not in (502, 503, 504):
                raise
        except urllib.error.URLError as error:
            if attempt + 1 == attempts or not isinstance(error.reason, (TimeoutError, ConnectionResetError)):
                raise
        except (TimeoutError, ConnectionResetError):
            if attempt + 1 == attempts:
                raise
        time.sleep(0.5)


def observation_exists(headers, trace):
    query = urllib.parse.urlencode({"traceId": trace, "fields": "core", "limit": 2})
    result = cloud_request(headers, "/api/public/v2/observations?" + query)
    if not isinstance(result, dict) or "error" in result:
        raise ValueError("invalid Cloud observation response")
    meta = result.get("meta", {})
    if not isinstance(meta, dict) or meta.get("nextCursor") is not None:
        raise ValueError("incomplete Cloud observation response")
    rows = result.get("data")
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError("invalid Cloud observation list")
    if rows and (len(rows) != 1 or rows[0].get("id") != trace[:16] or rows[0].get("traceId") != trace):
        raise ValueError("unexpected Cloud observation identity")
    return bool(rows)


def otlp(row, *, paperclip=False):
    if paperclip:
        attrs = {
            "fleet.host": "Ubuntu",
            "fleet.profile": "paperclip-opencode",
            "fleet.runtime": "opencode",
            "fleet.configured_model_route": row["configured_model_route"],
            "fleet.run_id": row["run_id"],
            "fleet.delivery": "credentialed_pull",
        }
    else:
        attrs = {
            "fleet.host": "OMEN",
            "fleet.profile": "opencode-graph",
            "fleet.runtime": "opencode",
            "fleet.model_route": ROUTE,
            "fleet.run_id": row["run_id"],
            "fleet.delivery": "credentialed_pull",
            "rtk.policy_sha256": row["policy_sha256"],
            "rtk.rtk_version": row["rtk_version"],
        }
    attrs.update({"rtk." + key: value for key, value in row["observations"].items()})
    attrs.update({"rtk.provider_usage." + key: value for key, value in row["provider_usage"].items()})
    trace = row["trace_id"]
    span = {
        "traceId": trace,
        "spanId": trace[:16],
        "name": "paperclip:opencode:rtk" if paperclip else "openclaw-fleet:opencode:rtk",
        "kind": 3,
        "startTimeUnixNano": row["start_ns"],
        "endTimeUnixNano": str(int(row["start_ns"]) + row["duration_ms"] * 1_000_000),
        "attributes": [
            {"key": key, "value": {"intValue" if type(value) is int else "stringValue": str(value)}}
            for key, value in attrs.items()
        ],
        "status": {"code": 1 if row["exit_code"] == 0 else 2},
    }
    return json.dumps(
        {
            "resourceSpans": [
                {
                    "scopeSpans": [
                        {"scope": {"name": "fleet-rtk-receipts"}, "spans": [span]},
                    ]
                }
            ]
        }
    ).encode()


def deliver(rows, headers, state, check_only, encode=otlp):
    counts = Counter()
    for row in rows:
        trace = row["trace_id"]
        if observation_exists(headers, trace):
            counts["already_present"] += 1
            continue
        if check_only:
            pending = state is not None and state.execute("SELECT 1 FROM attempts WHERE trace = ?", (trace,)).fetchone()
            counts["pending_readback" if pending else "would_submit"] += 1
            continue
        body = encode(row)
        claimed = state.execute("INSERT OR IGNORE INTO attempts VALUES (?)", (trace,)).rowcount
        state.commit()
        if not claimed:
            counts["pending_readback"] += 1
            continue
        result = cloud_request(
            {**headers, "Content-Type": "application/json", "x-langfuse-ingestion-version": "4"},
            "/api/public/otel/v1/traces",
            body,
        )
        if check_acknowledgement(result):
            counts["submitted_with_warning"] += 1
            continue
        counts["submitted"] += 1
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--since-ns", type=int)
    selection.add_argument("--lookback-hours", type=int)
    selection.add_argument(
        "--paperclip-receipt", action="store_true", help="Read one verified Paperclip projection from stdin"
    )
    selection.add_argument(
        "--paperclip-batch",
        action="store_true",
        help="Read a bounded batch of verified Paperclip projections from stdin",
    )
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    if args.since_ns is not None and args.since_ns < 0:
        parser.error("--since-ns must be nonnegative")
    if args.lookback_hours is not None and not 1 <= args.lookback_hours <= 168:
        parser.error("--lookback-hours must be between 1 and 168")
    since_ns = (
        args.since_ns if args.lookback_hours is None else time.time_ns() - args.lookback_hours * 3_600_000_000_000
    )
    paperclip = args.paperclip_receipt or args.paperclip_batch
    skipped = {}
    os.umask(0o077)
    try:
        if paperclip:
            limit = 256 * 1024 if args.paperclip_batch else 64 * 1024
            data = sys.stdin.buffer.read(limit + 1)
            if len(data) > limit:
                raise ValueError("Paperclip receipt input exceeds size bound")
            value = decode(data)
            if args.paperclip_batch:
                receipt_rows, skip_count = value["receipts"], value["skipped"]
                if (
                    not isinstance(receipt_rows, list)
                    or len(receipt_rows) > 128
                    or type(skip_count) is not int
                    or not 0 <= skip_count <= 128
                    or len(receipt_rows) + skip_count > 128
                ):
                    raise ValueError("invalid Paperclip receipt batch")
                skipped = {"skipped": skip_count}
            else:
                receipt_rows = [value]
            rows = [validated(row, paperclip=True) for row in receipt_rows]
            if len({row["trace_id"] for row in rows}) != len(rows):
                raise ValueError("duplicate Paperclip trace identity")
        else:
            rows = pull(since_ns)
        if not rows:
            print(json.dumps({"selected": 0, **skipped}))
            return
        keys = [
            subprocess.check_output(
                ["get-secret", name],
                stderr=subprocess.DEVNULL,
                timeout=25,
            ).strip()
            for name in ("LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY")
        ]
        if not all(keys):
            raise ValueError("project credentials unavailable")
        headers = {"Authorization": "Basic " + base64.b64encode(b":".join(keys)).decode("ascii")}
        root_name = "emdash-paperclip-rtk-cloud" if paperclip else "emdash-omen-rtk-cloud"
        root = Path.home() / ".local/state" / root_name
        with attempts(root, args.check_only) as state:
            delivery = deliver(rows, headers, state, args.check_only, encode=lambda row: otlp(row, paperclip=paperclip))
            print(json.dumps({"selected": len(rows), **skipped, **delivery}))
    except (
        OSError,
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
        RecursionError,
        http.client.HTTPException,
        sqlite3.Error,
        subprocess.SubprocessError,
    ):
        parser.exit(1, "OpenCode RTK Cloud collection failed; check receipt and delivery state\n")


if __name__ == "__main__":
    main()
