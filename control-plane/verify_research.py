"""Check the October OpenClaw report without contacting any fleet service."""

import json
from pathlib import Path
import re
import sys


def require(condition, label):
    if not condition:
        raise ValueError(label)


def verify(record, report, snapshot, validation):
    date = record["researchedAt"]
    ideas = record["ideas"]
    sources = record["sources"]
    by_id = {s["id"]: s for s in sources}
    require(record["schema"] == 1 and date == "2026-10-09", "archive identity")
    require(len(by_id) == len(sources) == len({s["url"] for s in sources}) == 30,
            "source identifiers")
    require(all(s["accessedAt"] == date for s in sources), "source dates")
    selection = record["selection"]
    selected = [i for i in ideas if i["selected"]]
    require(len(ideas) == selection["candidateCount"] == 30
            and len(selected) == selection["implementedCount"] == 9
            and selection["fraction"] == len(selected) / len(ideas), "selection totals")
    require(f"**{date}**. **30 candidates; the highest-priority 9 implemented (30%).**"
            in report, "report summary")

    rows = re.findall(r"^\| [0-9]+ \| .*", report, re.M)
    details = re.split(r"^### ", report.split("## Validation and operational limits")[0],
                       flags=re.M)[1:]
    require(len(rows) == len(ideas) and len(details) == len(selected), "decision count")
    for rank, (idea, row) in enumerate(zip(ideas, rows), 1):
        label = f"decision {rank}"
        status = idea["status"]
        title = idea["title"]
        files = idea["implementationFiles"]
        refs = idea["sourceIds"]
        require(idea["rank"] == rank and status in ("implemented", "deferred", "rejected")
                and idea["selected"] is (rank <= len(selected))
                and (status == "implemented") == bool(files) == idea["selected"], label)
        require(refs and len(set(refs)) == len(refs) and set(refs) <= by_id.keys(), label)
        result = idea["resultOrDeferral"]
        require(row == f"| {rank} | {title} | **{status}** | {result} |", label + " row")
        if idea["selected"]:
            paths = ", ".join(f"`{path}`" for path in files)
            links = ", ".join(f"[{by_id[key]['title']}]({by_id[key]['url']})" for key in refs)
            expected = (f"{rank}. {title}\n\n{idea['priorityRationale']} {result}\n\n"
                        f"Implementation: {paths}.\n\nPrimary references: {links}.")
            require(details[rank - 1].strip() == expected, label + " detail")

    register = report.partition("## Source register\n\n")[2].split("\n\n")[0]
    require(register.splitlines() == [
        f"- [{s['title']}]({s['url']}) — {s['relevance']}" for s in sources
    ], "source register")
    facts = record["validation"]
    require(snapshot["observedAt"] == date and facts["liveChecks"] == "live-validation.json",
            "snapshot identity")
    for key in ("testsPassed", "currentImplementationPin", "allFiveWorkflows"):
        require(facts[key] == snapshot[key], "snapshot " + key)
    require(validation.startswith("# Validation record — " + date + "\n")
            and f"**{facts['testsPassed']} passed**" in validation
            and f"Final implementation pin: `{facts['currentImplementationPin']}`" in validation
            and f"All five workflows {facts['allFiveWorkflows']}" in validation, "validation summary")


def main():
    root = Path(__file__).resolve().parent / "research/openclaw-optimization"
    try:
        verify(json.loads((root / "_evidence.json").read_text()),
               (root / "_ideas.md").read_text(),
               json.loads((root / "live-validation.json").read_text()),
               (root / "VALIDATION.md").read_text())
    except (KeyError, TypeError, AttributeError, ValueError, OSError) as error:
        reason = str(error) if type(error) is ValueError else "invalid or missing input"
        print("October archive mismatch in " + reason, file=sys.stderr)
        return 1
    print("October 2026 archive consistent. No live checks performed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
