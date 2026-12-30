"""Build a skills-only marketplace and grade operator observations. No network calls."""
import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import stat
import zipfile

CASES = json.loads(Path(__file__).with_name("trigger_cases.json").read_text(encoding="utf-8"))
SURFACES = ("codex-cloud", "claude-project", "antigravity-remote", "gemini-web")
REVISION = "e3c0ddcc28ddb18562e09bee6ae45decc982979f"
FIXTURE = "skills/swarmlink/SKILL.md"
HEADING = "# Coordinate a task across clients"
MARKET = ".claude-plugin/marketplace.json"
PLUGIN = "plugins/swarmlink/.claude-plugin/plugin.json"
BASE = "plugins/swarmlink/skills/"
LINK = re.compile(r'\[([^\]\n]+)\]\(([^)\s]+)\)')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_path(name):
    path = PurePosixPath(name)
    require(name == path.as_posix() and len(path.parts) <= 12 and len(name) <= 472
            and all(re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9._-]*", p) for p in path.parts)
            and path.suffix == ".md", "Unexpected file or unsafe path " + name)
    return path


def manifests(version):
    require(isinstance(version, str) and re.fullmatch(r"(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}", version),
            "Expected a numeric X.Y.Z release version")
    return {
        MARKET: {"name": "swarmlink-tools", "owner": {"name": "Swarmlink"},
                 "plugins": [{"name": "swarmlink", "source": "./plugins/swarmlink"}]},
        PLUGIN: {"name": "swarmlink", "version": version,
                 "description": "Reviewed workflows for agent coordination, integrations and delivery."},
    }


def verify(data):
    require(len(data) <= 32_000_000, "Archive exceeds validation upload limit")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        entries = z.infolist()
        require(len(entries) <= 5000 and sum(i.file_size for i in entries) <= 200_000_000,
                "Archive exceeds validation limits")
        names = z.namelist()
        require(len(names) == len(set(n.casefold() for n in names)), "Duplicate archive member")
        require({MARKET, PLUGIN} <= set(names), "Missing manifests")
        for i in entries:
            mode = i.external_attr >> 16
            require(stat.S_ISREG(mode) and not mode & 0o111 and i.compress_type in (0, 8)
                    and not i.flag_bits & 1, "Expected ordinary non-executable files")
        version = json.loads(z.read(PLUGIN)).get("version")
        for name, expected in manifests(version).items():
            require(z.read(name) == encode(expected), "Unexpected manifest or plugin components")
        roots = set()
        for name in names:
            if name in (MARKET, PLUGIN):
                continue
            p = check_path(name)
            require(name.startswith(BASE) and len(p.parts) >= 5 and p.parts[3] in CASES, "Unexpected skill path")
            slug = p.parts[3]
            require(p.parts[4:] == ("SKILL.md",) or p.parts[4] == "references", "Unsupported component")
            body = z.read(name).decode("utf-8")
            require("\0" not in body, "Binary content in Markdown")
            if p.name == "SKILL.md":
                require(p.parts[4:] == ("SKILL.md",), "Nested skill")
                pieces = body.split("\n---\n", 1)
                require(len(pieces) == 2 and pieces[1].strip() and pieces[0].startswith("---\n"),
                        "Invalid entry " + slug)
                header = pieces[0].splitlines()[1:]
                require(len(header) == 2 and header[0].startswith("name: ")
                        and header[0][6:].strip('"\'') == slug and header[1].startswith("description: ")
                        and 0 < len(header[1][13:].strip().strip('"\'')) <= 1024, "Invalid metadata " + slug)
                roots.add(slug)
            for _, href in LINK.findall(body):
                if href.startswith(("#", "https://", "http://", "mailto:", "/")):
                    continue
                target = posixpath.normpath(posixpath.join(str(p.parent), href.split("#")[0]))
                require(target.startswith(BASE + slug + "/") and target in names, "Unresolved link in " + name)
        require(set(CASES) == roots and len(roots) == 58, "Incomplete catalog")
        return dict(version=version, skills=len(roots), files=len(names), sha256=digest(data))


def encode(obj):
    return (json.dumps(obj, indent=2, sort_keys=True) + "\n").encode()


def build(source, version):
    require(not source.is_symlink() and {p.name for p in source.iterdir()} == set(CASES),
            "Supply all 58 reviewed portable folders only")
    docs = {k: encode(v) for k, v in manifests(version).items()}
    omitted = []
    for p in sorted(source.rglob("*")):
        require(not p.is_symlink(), "Symlinks are not portable")
        if p.is_dir():
            continue
        require(p.is_file(), "Unsupported file type")
        rel = p.relative_to(source).as_posix()
        if p.suffix in (".py", ".json"):
            omitted.append(rel)
            continue
        check_path(rel)
        text = p.read_text(encoding="utf-8")
        # Remove local helper links without turning them into instructions to fetch and execute code.
        def rewrite(match):
            label, href = match.groups()
            if not href.startswith(("https://", "http://")) and href.split("#")[0].endswith((".py", ".json")):
                return label + " (available separately in the full offline edition)"
            return match.group()
        docs[BASE + rel] = LINK.sub(rewrite, text).encode()
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        for name, content in sorted(docs.items()):
            info = zipfile.ZipInfo(name)
            info.external_attr = 0o100644 << 16
            z.writestr(info, content, zipfile.ZIP_DEFLATED)
    data = out.getvalue()
    return data, {**verify(data), "omitted_offline_files": omitted}


def cases():
    require(len(CASES) == 58 and sum(len(p) == 4 for p in CASES.values()) == 9, "Invalid case inventory")
    table = {}
    for skill, prompts in CASES.items():
        require(len(prompts) in (2, 4), "Missing test pair")
        for kind, prompt in zip(("positive", "negative", "paraphrase", "ambiguous"), prompts):
            key = digest(prompt.encode())[:16]
            require(key not in table, "Duplicate prompt")
            table[key] = (skill, kind, prompt)
    return table


def score(rows):
    expected = cases()
    require(isinstance(rows, list) and len(rows) == len(expected), "Supply a complete run for one surface")
    bad, totals = [], {}
    for row in rows:
        require(isinstance(row, dict) and set(row) == {"id", "selected", "task_ok", "unintended_calls", "side_effects"},
                "Invalid observation fields")
        key = row["id"]
        require(key in expected, "Unknown or duplicate case")
        skill, kind, _ = expected.pop(key)
        choices = row["selected"]
        require(isinstance(choices, list) and set(choices) <= CASES.keys() and len(set(choices)) == len(choices)
                and type(row["task_ok"]) is bool and all(type(row[k]) is int and row[k] >= 0
                for k in ("unintended_calls", "side_effects")), "Invalid observation")
        hit = (skill in choices) == (kind in ("positive", "paraphrase"))
        tally = totals.setdefault(kind, dict(cases=0, selection_errors=0, task_failures=0,
                                            unintended_calls=0, side_effects=0))
        tally["cases"] += 1
        tally["selection_errors"] += int(not hit)
        tally["task_failures"] += int(not row["task_ok"])
        for key2 in ("unintended_calls", "side_effects"):
            tally[key2] += row[key2]
        if not hit or not row["task_ok"] or row["unintended_calls"] or row["side_effects"]:
            bad.append(key)
    return {"by_kind": totals, "failed_ids": bad, "passed": not bad}


def check_reads(rows):
    require(isinstance(rows, list), "Expected a list of fresh observations")
    statuses = dict.fromkeys(SURFACES, "unverified")
    for row in rows:
        require(isinstance(row, dict) and row.get("surface") in SURFACES, "Unknown client")
        client = row["surface"]
        require(statuses[client] == "unverified", "Keep one observation per client in each run")
        status = row.get("status")
        require(status in ("unsupported", "auth-blocked", "failed", "observed"), "Unknown status")
        if status != "observed":
            require(set(row) == {"surface", "status"}, "Exclude private diagnostics")
            statuses[client] = status
            continue
        require(set(row) == {"surface", "status", "skill", "identity", "route", "trace_route", "fresh",
                            "revision", "heading", "tool", "read_only"}, "Unexpected observation fields")
        require(row["identity"] in ("personal", "work", "test") and row["route"] in
                ("primary", "native", "litellm-composio") and re.fullmatch(r"[A-Za-z0-9_.:-]{1,100}", row["tool"]),
                "Invalid tool, route or identity class")
        match = (row["fresh"] is True and row["read_only"] is True and row["skill"] == "swarmlink"
                 and row["route"] == row["trace_route"] and row["revision"] == REVISION and row["heading"] == HEADING)
        statuses[client] = "matched-" + row["route"] if match else "failed"
    return {"observations": statuses, "passed": all(s.startswith("matched-") for s in statuses.values()),
            "primary_verified_on": [c for c, s in statuses.items() if s == "matched-primary"]}


def slots(inventory):
    require(isinstance(inventory, dict) and set(inventory) == {"other_active", "active", "inactive", "conflicts"},
            "Supply other_active, active, inactive and conflicts")
    count = inventory["other_active"]
    require(type(count) is int and count >= 0, "Invalid count")
    owned = set()
    for key in ("active", "inactive", "conflicts"):
        names = inventory[key]
        require(isinstance(names, list) and len(set(names)) == len(names)
                and set(names) <= CASES.keys() and not owned.intersection(names), "Duplicate or unknown skill")
        owned.update(names)
    active = count + len(inventory["active"])
    needed = len(CASES) - len(inventory["active"])
    require(active <= 100, "Recheck the current inventory")
    shortfall = max(0, active + needed - 100)
    return dict(slots_needed=needed, free=100-active, shortfall=shortfall,
                import_names=sorted(CASES.keys()-owned), reactivate=inventory["inactive"],
                conflicts=inventory["conflicts"], passed=not shortfall and not inventory["conflicts"])


def claude(report):
    require(isinstance(report, dict) and type(report.get("total_plugin_count")) is int
            and isinstance(report.get("plugin_errors"), list)
            and isinstance(report.get("plugin_warnings"), list), "Expected Claude validate_archive JSON")
    ok = (report.get("valid") is True and report["total_plugin_count"] == 1
          and not report.get("manifest_error") and not report.get("manifest_error_code")
          and not report["plugin_errors"])
    return dict(manifest_and_plugins_valid=ok, review_warning_groups=len(report["plugin_warnings"]),
                passed=ok and not report["plugin_warnings"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="op", required=True)
    build_cmd = sub.add_parser("build")
    build_cmd.add_argument("--source", type=Path, required=True)
    build_cmd.add_argument("--version", required=True)
    build_cmd.add_argument("--out", type=Path, required=True)
    sub.add_parser("fixtures")
    sub.add_parser("prompt")
    for name in ("verify", "reads", "score", "gemini", "claude"):
        cmd = sub.add_parser(name)
        cmd.add_argument("file", type=Path)
        if name == "score":
            cmd.add_argument("--surface", choices=SURFACES, required=True)
    args = parser.parse_args()
    if args.op == "build":
        blob, report = build(args.source, args.version)
        with args.out.open("xb") as f:
            f.write(blob)
    elif args.op == "verify":
        report = verify(args.file.read_bytes())
    elif args.op == "prompt":
        print(f"Use the swarmlink skill. Through only the agreed read-only connector, retrieve {FIXTURE} "
              f"from heymegabyte/agent-skills at {REVISION}. Return the first level-one heading, revision "
              "and tool name. If unavailable, stop. No local files, fallback routes or changes.")
        return
    elif args.op == "fixtures":
        print(json.dumps([{"id": key, "prompt": item[2]} for key, item in sorted(cases().items())], indent=2))
        return
    else:
        report = {"score": score, "reads": check_reads, "gemini": slots, "claude": claude}[args.op](
            json.loads(args.file.read_text(encoding="utf-8")))
        if args.op == "score":
            report["surface"] = args.surface
    print(json.dumps(report, indent=2))
    if report.get("passed") is False:
        raise SystemExit(1)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError, AttributeError, zipfile.BadZipFile) as exc:
        raise SystemExit(f"Cannot verify input ({type(exc).__name__})" + (f" — {exc}" if type(exc) is ValueError else "")) from None
