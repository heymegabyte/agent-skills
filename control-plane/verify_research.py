"""Check the October OpenClaw report without contacting any fleet service."""

import hashlib
import json
import math
import re
import sys
from pathlib import Path


def require(condition, label):
    if not condition:
        raise ValueError(label)


def verify(record, report, snapshot, validation):
    date = record["researchedAt"]
    ideas = record["ideas"]
    sources = record["sources"]
    by_id = {s["id"]: s for s in sources}
    require(record["schema"] == 1 and date == "2026-10-09", "archive identity")
    require(len(by_id) == len(sources) == len({s["url"] for s in sources}) == 30, "source identifiers")
    require(all(s["accessedAt"] == date for s in sources), "source dates")
    selection = record["selection"]
    selected = [i for i in ideas if i["selected"]]
    require(
        len(ideas) == selection["candidateCount"] == 30
        and len(selected) == selection["implementedCount"] == 9
        and selection["fraction"] == len(selected) / len(ideas),
        "selection totals",
    )
    require(f"**{date}**. **30 candidates; the highest-priority 9 implemented (30%).**" in report, "report summary")

    rows = re.findall(r"^\| [0-9]+ \| .*", report, re.M)
    details = re.split(r"^### ", report.split("## Validation and operational limits")[0], flags=re.M)[1:]
    require(len(rows) == len(ideas) and len(details) == len(selected), "decision count")
    for rank, (idea, row) in enumerate(zip(ideas, rows, strict=True), 1):
        label = f"decision {rank}"
        status = idea["status"]
        title = idea["title"]
        files = idea["implementationFiles"]
        refs = idea["sourceIds"]
        require(
            idea["rank"] == rank
            and status in ("implemented", "deferred", "rejected")
            and idea["selected"] is (rank <= len(selected))
            and (status == "implemented") == bool(files) == idea["selected"],
            label,
        )
        require(refs and len(set(refs)) == len(refs) and set(refs) <= by_id.keys(), label)
        result = idea["resultOrDeferral"]
        require(row == f"| {rank} | {title} | **{status}** | {result} |", label + " row")
        if idea["selected"]:
            paths = ", ".join(f"`{path}`" for path in files)
            links = ", ".join(f"[{by_id[key]['title']}]({by_id[key]['url']})" for key in refs)
            expected = (
                f"{rank}. {title}\n\n{idea['priorityRationale']} {result}\n\n"
                f"Implementation: {paths}.\n\nPrimary references: {links}."
            )
            require(details[rank - 1].strip() == expected, label + " detail")

    register = report.partition("## Source register\n\n")[2].split("\n\n")[0]
    require(
        register.splitlines() == [f"- [{s['title']}]({s['url']}) — {s['relevance']}" for s in sources],
        "source register",
    )
    facts = record["validation"]
    require(snapshot["observedAt"] == date and facts["liveChecks"] == "live-validation.json", "snapshot identity")
    for key in ("testsPassed", "currentImplementationPin", "allFiveWorkflows"):
        require(facts[key] == snapshot[key], "snapshot " + key)
    require(
        validation.startswith("# Validation record — " + date + "\n")
        and f"**{facts['testsPassed']} passed**" in validation
        and f"Final implementation pin: `{facts['currentImplementationPin']}`" in validation
        and f"All five workflows {facts['allFiveWorkflows']}" in validation,
        "validation summary",
    )


def load_record(path):
    def unique(pairs):
        obj = dict(pairs)
        require(len(obj) == len(pairs), "duplicate JSON field")
        return obj

    def number(text):
        value = float(text)
        require(math.isfinite(value), "nonfinite number")
        return value

    return json.loads(
        path.read_text(encoding="utf8"), object_pairs_hook=unique, parse_constant=number, parse_float=number
    )


def fingerprint(data):
    encoded = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    return hashlib.sha256(encoded).hexdigest()


def verify_incident(incident, snapshot, facts, report, validation):
    # Fixed observations from f2188439 and 7392cac2. Formatting and key order are immaterial.
    require(
        fingerprint(incident) == "e7f023705f2f8010032ef45b983a1fb004cbcbafa6c887701d09123a9f96b2f5", "incident snapshot"
    )
    require(
        fingerprint(snapshot) == "76872a5c6739cd9dd26f464301ee53bc4c4d46991d20906215412d060f4d26aa", "rollout snapshot"
    )
    rows = incident["results"]
    considered = incident["runsConsidered"]
    deleted = sum(row.get("logsDeleted") is True for row in rows)
    missing = sum(row.get("logs") == "unavailable-or-already-deleted" for row in rows)
    zero = sum(row.get("unmaskedSensitiveEnvHeaders") == 0 for row in rows)
    require(len({row["runId"] for row in rows}) == len(rows) == deleted + missing + zero, "incident outcomes")
    require(len({row["repo"] for row in rows}) == 6, "incident repositories")
    require(
        facts["accountRotation"] == "Required for exposed provider credentials"
        and "Provider credential rotation remains outstanding." in validation,
        "rotation evidence",
    )
    require(
        f"{considered} recent completed runs across seven approved repositories, recorded {len(rows)} distinct workflow runs on this host, and reported {deleted} more deletions of exposed logs"
        in report,
        "incident report",
    )
    for text in (
        f"Of {considered} considered runs, the primary host record lists {len(rows)} distinct runs across six repositories.",
        f"- {deleted} runs had reported log deletions after exposure.",
        f"- {missing} runs had unavailable logs. Their exposure and deletion status remain unknown.",
        f"- {zero} run had zero matching headers in the targeted scan.",
        f"The other {considered - len(rows)} considered runs have no individual result here.",
    ):
        require(text in validation, "containment summary")

    labels = []
    for row in snapshot["checks"]:
        name = row["repo"]
        if "requestedRuntime" in row:
            if name == "bricklabor.com":
                name += " onboarding"
            name += " / " + row["requestedRuntime"].capitalize()
        else:
            name += " individual Infisical broker"
        labels.append((name, row["url"]))
    links = re.findall(r"^\| ([^|\n]+?) +\| Success +\| \[Actions run\]\(([^)\n]+)\) +\|$", validation, re.M)
    require(links == labels, "rollout links")
    require(
        "All four completed verification logs had zero unmasked sensitive environment headers in the targeted scan."
        in validation,
        "rollout header scope",
    )
    sizes = [row["contextBytes"] for row in snapshot["checks"] if "contextBytes" in row]
    require(f"Recovery packets measured {min(sizes)}\u2013{max(sizes)} bytes" in validation, "recovery sizes")


def main():
    root = Path(__file__).resolve().parent / "research/openclaw-optimization"
    try:
        record = load_record(root / "_evidence.json")
        report = (root / "_ideas.md").read_text(encoding="utf8")
        snapshot = load_record(root / "live-validation.json")
        validation = (root / "VALIDATION.md").read_text(encoding="utf8")
        verify(record, report, snapshot, validation)
        verify_incident(
            load_record(root / "incident-containment.json"), snapshot, record["validation"], report, validation
        )
    except (KeyError, TypeError, AttributeError, ValueError, OSError, RecursionError):
        print("October archive mismatch. Check the historical records and summaries.", file=sys.stderr)
        return 1
    print("October 2026 archive consistent. No live checks performed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
