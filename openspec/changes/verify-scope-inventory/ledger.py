"""Reconcile the December 20 standards ledger from committed evidence only."""

import csv
import io
import json
import re
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

from reconcile import check, decode, distinct, inputs, reconcile, require

BASE = Path(__file__).resolve().parents[1] / "adopt-engineering-standards-kit"
SHEETS = {
    "exports": ("exports-inventory", "repo exports reexports aliases"),
    "routes": ("site-route-inventory", "repo routes pages components layouts tsx worker"),
    "oxlint": ("oxlint-baseline-uninstalled", "repo origin oxlintrc files warnings errors exit"),
    "jscpd": ("jscpd-baseline-uninstalled", "repo origin percentage dup_lines clones exit"),
    "pins": ("stale-tarball-pin-worklist", "repo package pinned_tarball"),
}


def parse(text, header):
    reader = csv.reader(io.StringIO(text, newline=""), delimiter="\t", strict=True)
    fields = header.split()
    require(next(reader, None) == fields, "worksheet header")
    rows = []
    for values in reader:
        require(len(values) == len(fields) and all(v.strip() == v and v for v in values), "worksheet row")
        rows.append(dict(zip(fields, values, strict=True)))
    require(rows, "empty worksheet")
    return rows


def load():
    sheets = {}
    for key, (stem, header) in SHEETS.items():
        file = BASE / "evidence" / (stem + "-2026-12-20.tsv")
        sheets[key] = parse(file.read_text(encoding="utf8"), header)
    return decode((BASE / "ledger.json").read_text(encoding="utf8")), *inputs(), sheets


def totals(rows, *keys):
    for row in rows:
        for key in keys:
            require(re.fullmatch(r"[0-9]+", row[key]), key)
    return {key: sum(int(row[key]) for row in rows) for key in keys}


def sheets_report(sheets):
    names = {}
    for key in ("exports", "routes", "oxlint", "jscpd"):
        names[key] = set(distinct([r["repo"] for r in sheets[key]], key))
    require(names["exports"] == names["routes"], "coarse inventory coverage")
    routes = sheets["routes"]
    require(all(r["worker"] in ("yes", "no") for r in routes), "worker")
    coarse = {
        "localRows": len(routes),
        "workers": sum(r["worker"] == "yes" for r in routes),
        **totals(routes, "routes", "pages", "components", "layouts", "tsx"),
        **totals(sheets["exports"], "exports", "reexports", "aliases"),
    }
    lint, clones = sheets["oxlint"], sheets["jscpd"]
    origins = {r["repo"]: r["origin"] for r in lint}
    require(origins == {r["repo"]: r["origin"] for r in clones}, "baseline origin mismatch")
    require(all(r["exit"] == "0" for r in lint + clones), "worksheet exit")
    require(all(row["oxlintrc"] in ("yes", "no") for row in lint), "oxlintrc")
    for row in clones:
        percent = row["percentage"]
        require(re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", percent) and Decimal(percent) <= 100, "percentage")
    baselines = {
        "worktrees": len(origins),
        "origins": len(set(origins.values())),
        **totals(lint, "files", "warnings", "errors"),
        **totals(clones, "dup_lines", "clones"),
    }
    packages = defaultdict(set)
    pins = sheets["pins"]
    seen = set()
    for row in pins:
        package, path = row["package"], row["pinned_tarball"]
        require(re.fullmatch(r"@theme[.-]tools/[\w.-]+", package), "package")
        require(path.startswith("file:") and path.endswith(".tgz"), "pin path")
        key = row["repo"], package, path
        require(key not in seen, "duplicate pin")
        seen.add(key)
        packages[package].add(path)
    return {
        "coarseInventory": coarse,
        "baselines": baselines,
        "pins": {
            "rows": len(pins),
            "localNames": len({r["repo"] for r in pins}),
            "packages": len(packages),
            "multiplePaths": sum(len(paths) > 1 for paths in packages.values()),
        },
    }


def summarize(record, scope, usage, sheets):
    audit = reconcile(scope, usage)
    check(
        record["scope"],
        repositories=len(scope["repos"]),
        websites=None,
        routeFamilies=None,
        components=None,
        layouts=None,
        mcpClients=None,
    )
    distinct([item["id"] for item in record["items"]], "ledger items")
    items = {item["id"]: item for item in record["items"]}
    if audit["onlyInConsumerUnion"] or audit["unparsedOccurrences"]:
        for name in ("per-route-inventory", "independent-review-built-subjects"):
            check(items[name], status="partial")
    checks = record["checks"]
    distinct([row["command"] for row in checks], "ledger commands")
    for row in checks:
        require(type(row["exitCode"]) is int and 0 <= row["exitCode"] <= 255, "exit code")
        require((row.get("observed") or row.get("report") or "").strip(), "missing observation")
    for command, code in (("npx knip@", 1), ("npx jscpd@", 0)):
        baseline = [r for r in checks if r["revision"] == "cycle 2" and r["command"].startswith(command)]
        require(len(baseline) == 1 and baseline[0]["exitCode"] == code, "cycle 2 exit")
    declared = {r["full_name"] for r in scope["repos"] if r.get("adoption") and r["adoption"]["consumesThemeTools"]}
    observed = set(audit["consumerPairCounts"])
    return {
        "imports": {
            "declared": len(declared),
            "insideDeclared": len(declared & observed),
            "outsideDeclared": len(observed - declared),
            "declaredWithoutRecord": len(declared - observed),
            "packageKeys": audit["consumerPackageKeys"],
            "populatedPackages": audit["packagesWithSymbols"],
            "rawPairs": audit["rawPairs"],
            "historicalCatalogPairs": audit["estatePairs"],
            "onlyInConsumerUnion": audit["onlyInConsumerUnion"],
            "onlyInEstate": audit["onlyInEstate"],
            "unparsedOccurrences": audit["unparsedOccurrences"],
            "packageCountCorrections": len(audit["packageCountCorrections"]),
        },
        "recordedChecks": len(checks),
        "nonzeroExits": sum(row["exitCode"] != 0 for row in checks),
        "pendingSchedules": sum(row["status"] == "pending" for row in record["schedules"]),
        **sheets_report(sheets),
    }


def verify(record, scope, usage, sheets):
    report = summarize(record, scope, usage, sheets)
    check(record, reconciliation=report)
    return report


if __name__ == "__main__":
    print(json.dumps(verify(*load()), indent=2))
