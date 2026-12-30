#!/usr/bin/env python3
"""Turn sanitized client observations on stdin into a JSON fleet report. No network access."""

import argparse
from datetime import datetime, timezone
import json
import re
import sys


def require(condition):
    if not condition:
        raise ValueError("invalid_observation")


def timestamp(value):
    require(isinstance(value, str))
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(parsed.tzinfo is not None)
    return parsed


def isolation(data, version, now, ttl):
    """Assess observations of a host that also carries per-human connectors."""
    if data is None:
        return "isolation_untested"
    fields = {"other_account", "bot", "child", "host_mcp", "workers", "tracking",
              "version", "checked_at"}
    require(isinstance(data, dict) and set(data) == fields)
    for field in ("other_account", "bot", "child"):
        require(data[field] in ("hidden", "visible", "unknown"))
        if data[field] == "visible":
            return "personal_fixture_visible"
    for field in ("host_mcp", "workers", "tracking"):
        require(type(data[field]) is bool)
    if data["host_mcp"]:
        return "bot_host_servers_enabled"
    if data["workers"] or data["tracking"]:
        return "paperclip_bot_settings_unrestricted"
    if "unknown" in [data[f] for f in ("other_account", "bot", "child")]:
        return "isolation_untested"
    age = (now - timestamp(data["checked_at"])).total_seconds()
    if data["version"] != version or not 0 <= age <= ttl:
        return "repeat_isolation"
    return None


def evaluate(item, now, ttl):
    fields = {"host", "kind", "client", "version", "session", "reachable", "installed",
              "skill", "loaded", "route", "verified_version", "read_at", "isolation"}
    require(isinstance(item, dict) and set(item) == fields)
    require(isinstance(item["host"], str) and re.fullmatch(r"[a-z][a-z0-9-]{0,31}", item["host"]))
    kind, client, session = item["kind"], item["client"], item["session"]
    require(kind in ("local", "managed-ssh", "ssh", "wsl", "paired"))
    require(client in ("claude", "codex", "gemini", "antigravity"))
    require(session in ("terminal", "terminal-chat", "structured"))
    require(item["route"] in ("native", "cloudflare", "litellm", "project-read"))
    require(isinstance(item["skill"], str) and re.fullmatch(r"[a-z0-9-]{1,64}", item["skill"]))
    version = item["version"]
    for v in (version, item["verified_version"]):
        require(v is None or isinstance(v, str) and re.fullmatch(r"\d{1,6}\.\d{1,6}\.\d{1,6}", v))
    for k in ("reachable", "installed", "loaded"):
        require(type(item[k]) is bool)
    failures = []
    issue = isolation(item["isolation"], version, now, ttl)
    if issue:
        failures.append(issue)
    if not item["reachable"]:
        failures.append("host_unreachable")
    if not item["installed"]:
        failures.append("cli_missing")
    if not item["loaded"]:
        failures.append("skill_missing")
    if session == "structured" and kind in ("ssh", "wsl"):
        failures.append("structured_unsupported")
    if client == "antigravity" and kind != "local":
        failures.append("needs_local_supervision")
    if version is None or version != item["verified_version"]:
        failures.append("recheck_version")
    elif session == "structured" and client == "gemini" and tuple(map(int, version.split("."))) < (0, 68, 0):
        failures.append("gemini_update_required")
    observed = item["read_at"]
    if observed is None:
        failures.append("read_unverified")
    else:
        observed = timestamp(observed)
        if not 0 <= (now - observed).total_seconds() <= ttl:
            failures.append("read_expired_or_future")
    output = {f: item[f] for f in ("host", "kind", "client", "session", "version", "skill", "route")}
    output.update(state="limited" if failures else "ready", reasons=failures,
                  last_read=observed.isoformat() if observed else None)
    return output


def report(items, now, ttl):
    require(isinstance(items, list) and 1 <= len(items) <= 1000 and 1 <= ttl <= 604800)
    rows = [evaluate(x, now, ttl) for x in items]
    identity = ("host", "kind", "client", "session", "skill", "route")
    require(len({tuple(r[f] for f in identity) for r in rows}) == len(rows))
    limited = sum(r["state"] != "ready" for r in rows)
    return {"scope": "observed_clients", "as_of": now.isoformat(), "ttl_seconds": ttl,
            "limited": limited, "clients": rows}


def unique(pairs):
    require(len(dict(pairs)) == len(pairs))
    return dict(pairs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ttl-seconds", type=int, required=True,
                        help="Organization-approved freshness window, from 1 to 604800")
    try:
        args = parser.parse_args()
        data = sys.stdin.buffer.read(1048577)
        require(len(data) <= 1048576)
        result = report(json.loads(data, object_pairs_hook=unique), datetime.now(timezone.utc), args.ttl_seconds)
        print(json.dumps(result, sort_keys=True))
        sys.exit(1 if result["limited"] else 0)
    except (ValueError, RecursionError, TypeError, OverflowError):
        print(json.dumps({"state": "invalid_observation"}))
        sys.exit(2)
