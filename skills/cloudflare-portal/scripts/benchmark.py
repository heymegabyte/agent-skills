#!/usr/bin/env python3
"""Offline comparison of paired, approved portal reads. No network or policy changes."""

import csv
import json
import re
import sys
from collections import defaultdict
from decimal import Decimal
from math import ceil


COLUMNS = ("client,pair,catalog,task,scope,operation,approved,portal_policy,mode,"
           "expected_policy,policy,correct,result,input_tokens,round_trips,latency_ms").split(",")
MODES = ("default_on", "off")
CATALOGS = ("small", "large")


def require(ok, reason="invalid_row"):
    if not ok:
        raise ValueError(reason)


def validate(row):
    require(all(isinstance(row.get(k), str) for k in COLUMNS) and None not in row)
    for key in ("client", "pair", "task", "scope", "result"):
        require(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}", row[key]))
    require(row["operation"] == "read" and row["approved"] == "true", "approved_reads_only")
    require(row["portal_policy"] == "default_on", "unsupported_policy")
    require(row["catalog"] in CATALOGS and row["mode"] in MODES)
    require(row["correct"] in ("true", "false"))
    require(all(row[key] in ("allow", "deny") for key in ("policy", "expected_policy")))
    for key in ("input_tokens", "round_trips"):
        require(re.fullmatch(r"[0-9]{1,12}", row[key]))
        row[key] = int(row[key])
    require(re.fullmatch(r"[0-9]{1,12}(?:\.[0-9]{1,6})?", row["latency_ms"]))
    row["latency_ms"] = Decimal(row["latency_ms"])


def metrics(rows):
    n = len(rows)
    return {
        "correct": sum(r["correct"] == "true" for r in rows),
        "policy_matches": sum(r["policy"] == r["expected_policy"] for r in rows),
        "allowed": sum(r["policy"] == "allow" for r in rows),
        "denied": sum(r["policy"] == "deny" for r in rows),
        "input_tokens": sum(r["input_tokens"] for r in rows),
        "round_trips": sum(r["round_trips"] for r in rows),
        "p95_ms": sorted(r["latency_ms"] for r in rows)[ceil(n * 95 / 100) - 1],
    }


def compare(stream):
    reader = csv.DictReader(stream, strict=True)
    require(reader.fieldnames == COLUMNS, "unexpected_columns")
    clients = defaultdict(lambda: defaultdict(dict))
    for row in reader:
        validate(row)
        pair = clients[row["client"], row["catalog"]][row["pair"]]
        require(row["mode"] not in pair, "duplicate_mode")
        pair[row["mode"]] = row
    require(clients, "empty_input")
    output = []
    for client in sorted({key[0] for key in clients}):
        groups = {}
        improved = regressed = unsafe = False
        for catalog in CATALOGS:
            pairs = list(clients[client, catalog].values())
            require(pairs, "missing_catalog")
            mismatches = 0
            useful = False
            for pair in pairs:
                require(set(pair) == set(MODES), "unpaired_read")
                a, b = (pair[m] for m in MODES)
                require(a["task"] == b["task"], "different_tasks")
                match = (a["scope"] == b["scope"] and a["result"] == b["result"]
                         and a["correct"] == b["correct"] == "true"
                         and a["expected_policy"] == b["expected_policy"] == a["policy"] == b["policy"])
                mismatches += int(not match)
                useful |= match and a["policy"] == "allow"
            stats = {mode: metrics([p[mode] for p in pairs]) for mode in MODES}
            delta = {k: stats["off"][k] - stats["default_on"][k]
                     for k in ("input_tokens", "round_trips", "p95_ms")}
            unsafe |= mismatches > 0 or not useful
            improved |= any(d < 0 for d in delta.values())
            regressed |= any(d > 0 for d in delta.values())
            groups[catalog] = dict(pairs=len(pairs), mismatched_pairs=mismatches,
                                   allowed_read_observed=useful, p95_is_max=len(pairs) < 20,
                                   off_minus_default=delta, **stats)
        decision = ("blocked" if unsafe else "review_exception" if improved and not regressed
                    else "retain_default")
        output.append({"client": client, "decision": decision, "catalogs": groups})
    return output


def main():
    try:
        result = compare(sys.stdin)
        print(json.dumps(result, sort_keys=True, default=float))
        return int(any(r["decision"] == "blocked" for r in result))
    except (ValueError, csv.Error, OSError) as error:
        reason = str(error) if type(error) is ValueError and re.fullmatch("[a-z_]+", str(error)) else "invalid_csv"
        print(json.dumps({"decision": "invalid", "reason": reason}))
        return 2


if __name__ == "__main__":
    sys.exit(main())
