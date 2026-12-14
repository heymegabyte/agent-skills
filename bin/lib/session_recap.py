"""Read dated level-two changelog headings in document order."""
import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path


def entries(lines):
    fence = None
    entry = None
    for raw in lines:
        line = raw.rstrip("\n")
        if fence:
            if re.fullmatch(r" {0,3}" + fence[0] + "{" + str(len(fence)) + r",}[ \t]*", line):
                fence = None
            continue
        opening = re.match(r" {0,3}(`{3,}|~{3,})(.*)", line)
        if opening and (opening[1][0] == "~" or "`" not in opening[2]):
            fence = opening[1]
            continue
        if re.match(r"^ {0,3}#{1,2}(?:[ \t]|$)", line):
            if entry:
                yield heading, entry
                entry = None
            match = re.fullmatch(r" {0,3}##[ \t]+(\[Unreleased\] — )?([0-9]{4}-[0-9]{2}-[0-9]{2}) — (.+)", line)
            if not match:
                continue
            try:
                date.fromisoformat(match[2])
            except ValueError:
                continue
            heading = line
            label, separator, summary = match[3].partition(" — ")
            if match[1] or not separator:
                label, summary = ("Unreleased" if match[1] else ""), match[3]
            entry = {"date": match[2], "pass_id": label, "summary": summary, "body_preview": []}
        elif entry and line.strip() and line.strip() != "---" and len(entry["body_preview"]) < 5:
            entry["body_preview"].append(line)
    if entry:
        yield heading, entry


def main():
    parser = argparse.ArgumentParser(prog="session-recap.sh", allow_abbrev=False)
    parser.add_argument("filter", nargs="?", default="10")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args(sys.argv[3:])
    result = json.loads("{" + sys.argv[2] + "}")
    result["meta"]["filter"] = args.filter
    prefix, count = "", None
    if args.filter == "today":
        prefix = result["meta"]["generated_at"][:10]
    elif re.fullmatch("[0-9]+", args.filter):
        try:
            count = int(args.filter)
        except ValueError:
            parser.error("entry count is too large")
    else:
        prefix = args.filter
        try:
            if not re.fullmatch(r"[0-9]{4}-[0-9]{2}(-[0-9]{2})?", prefix):
                raise ValueError
            date.fromisoformat(prefix + "-01" if len(prefix) == 7 else prefix)
        except ValueError:
            parser.error("expected a count, YYYY-MM, YYYY-MM-DD or today")

    selected = []
    try:
        with Path(sys.argv[1]).open(encoding="utf-8-sig") as source:
            for heading, entry in entries(source):
                if count is not None and len(selected) >= count:
                    break
                if entry["date"].startswith(prefix):
                    selected.append((heading, entry))
    except (OSError, UnicodeError) as error:
        parser.exit(1, f"Cannot read changelog: {error}\n")
    if args.json:
        result.update(entries=[entry for _, entry in selected], total=len(selected))
        print(json.dumps(result))
    else:
        for heading, entry in selected:
            print(f"\n━━━ {heading}")
            for line in entry["body_preview"]:
                print("  " + line)
        print(f"\n  total: {len(selected)} {'entry' if len(selected) == 1 else 'entries'}")


if __name__ == "__main__":
    main()
