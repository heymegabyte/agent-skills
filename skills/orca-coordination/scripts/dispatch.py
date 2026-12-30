#!/usr/bin/env python3
"""Local dispatch journal. Read one sanitized JSON event on stdin. No Orca or network calls."""

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import sqlite3
import stat
import sys


def require(ok, message="invalid_event"):
    if not ok:
        raise ValueError(message)


def keys(event, fields):
    require(set(event) == set(("op id " + fields).split()))


def name(value):
    require(isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}", value))
    return value


def revision(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9a-f]{40}(?:[0-9a-f]{24})?", value))
    return value


def relative(value):
    require(isinstance(value, str) and 0 < len(value) <= 240 and
            re.fullmatch(r"[\w./-]+", value) and
            all(p not in {"", ".", "..", ".git"} for p in value.split("/")))
    return value


def overlap(a, b):
    a, b = a.casefold() + "/", b.casefold() + "/"
    return a.startswith(b) or b.startswith(a)


def reserve(event, records):
    keys(event, "issue run task host paths base commit checkout retry_of cause_changed")
    require(event["checkout"] == "held", "checkout_required_or_conflict")
    identity = {field: name(event[field]) for field in ("issue", "run", "task", "host")}
    paths = event["paths"]
    require(isinstance(paths, list) and 1 <= len(paths) <= 128)
    paths = sorted({relative(p) for p in paths})
    prior = [r for r in records if r["task"] == identity["task"]]
    if prior:
        last = prior[-1]
        require(len(prior) < 3, "retry_limit")
        require(last["state"] == "start_failed" and last["process"] == "exited"
                and event["retry_of"] == last["dispatch"] and event["cause_changed"] is True
                and paths == last["paths"] and event["commit"] == last["commit"]
                and event["base"] == last["base"]
                and all(last[k] == v for k, v in identity.items()), "retry_not_proven")
    else:
        require(event["retry_of"] is None and event["cause_changed"] is False, "no_predecessor")
    for other in records:
        if other["process"] != "exited" or other["state"] in ("running", "stop_unknown", "placement_mismatch"):
            require(not any(overlap(a, b) for a in paths for b in other["paths"]), "path_in_use")
    return dict(identity, id=name(event["id"]), paths=paths, base=relative(event["base"]),
                commit=revision(event["commit"]), attempt=len(prior) + 1, retry_of=event["retry_of"],
                state="reserved", dispatch=None, process="unverifiable", release="none",
                source="none", outcome=None, evidence=None)


def update(event, record, records):
    op = event["op"]
    state = record["state"]
    outstanding = state in ("reserved", "unknown")
    if op == "lost":
        keys(event, "request")
        require(outstanding, "invalid_transition")
        request = name(event["request"]) if event["request"] is not None else None
        if request:
            require(record.get("request") in (None, request), "wrong_request")
            require(not any(r != record and r.get("request") == request for r in records),
                    "duplicate_request")
            record["request"] = request
        record["state"] = "unknown"
        return
    if op in ("started", "start_failed"):
        require(outstanding, "already_recorded")
        dispatch = name(event["dispatch"])
        require(all(r["dispatch"] != dispatch for r in records), "duplicate_dispatch")
        record["dispatch"] = dispatch
        if op == "started":
            keys(event, "dispatch host base_ref child_commit")
            same = (name(event["host"]) == record["host"]
                    and relative(event["base_ref"]) == record["base"]
                    and revision(event["child_commit"]) == record["commit"])
            record["state"] = "running" if same else "placement_mismatch"
            record["process"] = "live"
        else:
            keys(event, "dispatch process")
            require(event["process"] in ("live", "unverifiable", "exited"))
            record["process"] = event["process"]
            record["state"] = "circuit_broken" if record["attempt"] >= 3 else "start_failed"
        return

    require(record["dispatch"] is not None and record["dispatch"] == event.get("dispatch"),
            "wrong_dispatch")
    if op in ("cancelled", "stop_unknown"):
        keys(event, "dispatch")
        require(state in ("running", "placement_mismatch", "stop_unknown"), "invalid_transition")
        record["state"] = op
        # A fenced assignment or a closed pane is not proof of process exit.
        record["process"] = "unverifiable"
    elif op == "exited":
        keys(event, "dispatch")
        require(not outstanding, "invalid_transition")
        record["process"] = "exited"
    elif op == "report":
        keys(event, "dispatch outcome")
        require(state == "running" and event["outcome"] in ("succeeded", "failed"),
                "invalid_transition")
        record.update(state="settled", outcome=event["outcome"])
    elif op == "source":
        keys(event, "dispatch status")
        require(event["status"] in ("source_changed", "archive_unavailable", "transcript_required"))
        record["source"] = event["status"]
    elif op == "capture":
        keys(event, "dispatch source revision passed failed evidence_id")
        require(state == "settled" and record["evidence"] is None, "invalid_transition")
        require(event["source"] in ("transcript", "terminal", "report", "task"))
        require(all(type(event[k]) is int and event[k] >= 0 for k in ("passed", "failed")))
        record["source"] = event["source"]
        record["evidence"] = dict(revision=revision(event["revision"]), passed=event["passed"],
                                  failed=event["failed"], evidence_id=name(event["evidence_id"]))
    elif op == "release":
        keys(event, "dispatch status")
        require(record["evidence"] is not None and record["release"] not in ("released", "retained"),
                "evidence_or_custody_required")
        require(event["status"] in ("release_pending", "release_unknown", "released", "retained"))
        record["release"] = event["status"]
    else:
        raise ValueError("unknown_operation")


def review(event, record, records):
    keys(event, "dispatch checkout revision independently_passed")
    require(event["checkout"] == "held", "checkout_required_or_conflict")
    require(record["dispatch"] and record["dispatch"] == event["dispatch"], "wrong_dispatch")
    evidence = record["evidence"]
    require(record["outcome"] == "succeeded" and evidence and evidence["passed"] > 0
            and evidence["failed"] == 0 and event["independently_passed"] is True
            and revision(event["revision"]) == evidence["revision"], "acceptance_blocked")
    require(all(r["state"] not in ("reserved", "running", "unknown", "stop_unknown",
                                    "placement_mismatch") for r in records
                if r["issue"] == record["issue"]), "unresolved_sibling")
    # This only checks one worker's evidence. Paperclip still owns the issue.
    return {"state": "evidence_matches", "scope": "one_dispatch"}


def summary(record):
    state = record["state"]
    action = {
        "reserved": "verify_no_prior_start", "unknown": "recover_original_receipt",
        "placement_mismatch": "hold_edits", "running": "monitor_original_dispatch",
        "start_failed": "check_exit_and_changed_cause", "circuit_broken": "stop_retries",
        "stop_unknown": "reconcile_original_stop", "cancelled": "preserve_cancellation",
        "settled": "capture_evidence",
    }[state]
    if record["evidence"]:
        action = {"none": "review_custody", "release_pending": "await_reconciliation",
                  "release_unknown": "inspect_then_follow_fresh_release_request",
                  "released": "verify_process_separately", "retained": "preserve_retained"}[record["release"]]
    elif state == "settled" and record["source"] != "none":
        action = {"source_changed": "restart_read_without_cursor",
                  "transcript_required": "select_auto_without_cursor",
                  "archive_unavailable": "check_report_or_task"}[record["source"]]
    return dict(state=state, attempt=record["attempt"], next=action, process=record["process"],
                release=record["release"], captured=bool(record["evidence"]))


def apply(path, event):
    require(isinstance(event, dict))
    key = name(event.get("id"))
    op = name(event.get("op"))
    path = Path(path)
    parent = path.parent.lstat()
    require(path.is_absolute() and stat.S_ISDIR(parent.st_mode), "private_directory_required")
    if os.name == "posix":
        require(parent.st_uid == os.getuid() and not parent.st_mode & 0o077, "private_directory_required")
    if op == "reserve":
        try:
            os.close(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600))
        except FileExistsError:
            pass
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1, "private_file_required")
    if os.name == "posix":
        require(info.st_uid == os.getuid() and not info.st_mode & 0o077, "private_file_required")
    db = sqlite3.connect(path, isolation_level=None)
    try:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, record TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS changes (time TEXT, id TEXT, op TEXT, record TEXT)")
        entries = {i: json.loads(row) for i, row in db.execute("SELECT id,record FROM attempts ORDER BY rowid")}
        records = list(entries.values())
        if op == "reserve":
            require(key not in entries, "already_reserved")
            record = reserve(event, records)
            db.execute("INSERT INTO attempts VALUES (?,?)", (key, json.dumps(record)))
        else:
            require(key in entries, "unknown_attempt")
            record = entries[key]
            if op == "show":
                keys(event, "")
                return summary(record)
            if op == "review":
                return review(event, record, records)
            update(event, record, records)
            db.execute("UPDATE attempts SET record=? WHERE id=?", (json.dumps(record), key))
        db.execute("INSERT INTO changes VALUES (?,?,?,?)",
                   (datetime.now(timezone.utc).isoformat(), key, op, json.dumps(record)))
        db.commit()
        result = summary(record)
        if op == "reserve":
            result["next"] = "start_once_after_preflight"
        return result
    finally:
        db.close()


def unique(pairs):
    require(len(dict(pairs)) == len(pairs))
    return dict(pairs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ledger", required=True, help="Absolute SQLite path in a private local directory")
    args = parser.parse_args()
    try:
        raw = sys.stdin.buffer.read(65537)
        require(len(raw) <= 65536)
        event = json.loads(raw, object_pairs_hook=unique)
        print(json.dumps(apply(args.ledger, event), sort_keys=True))
    except (KeyError, TypeError, OSError, ValueError, RecursionError, sqlite3.Error) as exc:
        code = str(exc) if type(exc) is ValueError and re.fullmatch("[a-z_]+", str(exc)) else "invalid_input_or_ledger"
        print(json.dumps({"state": "blocked", "reason": code}))
        sys.exit(2)
