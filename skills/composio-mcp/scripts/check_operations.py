"""Offline checks for Composio gateway observations, individual actions and guide retrieval."""
import argparse
import json
import re
import sys


def label(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}", value):
        raise ValueError("Use pseudonymous labels")
    return value


def require(condition):
    if not condition:
        raise ValueError("Incomplete or inconsistent record")


def access(record):
    """Compare normalized effective grant sources to actual discovery and private read probes."""
    if (record["gateway"] != "litellm" or record["server"] != "composio"
            or record["allowAllKeys"] is not False or record["perUserOAuth"] is not True):
        return {"decision": "gateway_mismatch"}
    roles = ("a", "b", "model", "unassigned", "worker", "revokedA", "retainedB")
    require(set(record["probes"]) == set(roles))
    events, problems = set(), []
    for role in roles:
        row = record["probes"][role]
        person = {"revokedA": "a", "retainedB": "b"}.get(role, role)
        operator = person in ("a", "b")
        active = operator and role != "revokedA"
        grants = row["sources"]
        require(set(grants) == {"key", "team", "group", "toolset", "serverTools", "other"})
        require(all(type(grant) is bool for grant in grants.values()))
        if (row["caller"] != person or row["operatorMember"] is not operator
                or any(grants.values()) != operator or row["invoked"] is not active):
            problems.append(role + "_access")
        if row["discovered"] is not operator and not (role == "revokedA" and row["discovered"] is False):
            problems.append(role + "_discovery")
        if (row["markers"] != ([person] if active else []) or row["consentOwner"] != (person if active else None)):
            problems.append(role + "_isolation")
        if active:
            event = label(row["gatewayEvent"])
            if event in events:
                problems.append(role + "_duplicate_event")
            events.add(event)
    return {"decision": "hold" if problems else "pass", "issues": problems}


def action(value):
    require(set(value) == {"id", "route", "caller", "tenant", "app", "account", "resource",
                           "slug", "effect", "argumentsSha256"})
    for field in value.values():
        label(field)
    require(value["route"] in ("cloudflare", "native", "composio"))
    require(value["effect"] in ("read", "write"))
    require(re.fullmatch("[0-9a-f]{64}", value["argumentsSha256"]))
    return value


def decide(item, request):
    # Reconcile previous attempts before considering new authority. A new route cannot clear a denial.
    prior = item["prior"]
    if prior is not None:
        if action(prior["request"]) != request:
            return "operation_changed"
        status = prior["status"]
        if status == "denied":
            return "denied"
        if status == "completed":
            return "keep"
        require(status in ("pending", "timeout"))
        receipt = prior.get("readback")
        if not receipt or action(receipt["request"]) != request:
            return "reconcile"
        matches = receipt["matches"]
        require(type(matches) is int and matches >= 0)
        if matches == 1 and receipt["effectVerified"] is True:
            return "keep"
        if matches > 1:
            return "duplicate_investigation"
        if (matches or status == "pending" or receipt.get("effectVerified") is not False
                or receipt.get("definitivelyAbsent") is not True):
            return "reconcile"
    if item["decision"] == "deny":
        return "denied"
    route = request["route"]
    if route == "native" and item["exception"] not in ("narrower", "required_feature", "portal_unsupported"):
        return "route_review"
    if route == "composio" and (item["exception"] != "neither_supported"
                                or item["gatewayVerified"] is not True):
        return "route_review"
    if item["enforced"] is not True:
        return "withhold_executor"
    if item["decision"] != "allow" or not item.get("authorized") or action(item["authorized"]) != request:
        return "new_decision"
    if prior is not None:
        return "retry_review"
    return "eligible"


def batch(record):
    items = record["items"]
    require(isinstance(items, list) and 1 <= len(items) <= 100)
    ids, targets, decisions = set(), set(), []
    for item in items:
        request = action(item["request"])
        require(request["id"] not in ids)
        ids.add(request["id"])
        if request["effect"] == "write":
            target = tuple(request[k] for k in ("tenant", "app", "account", "resource"))
            require(target not in targets)
            targets.add(target)
        decisions.append(decide(item, request))
    return {"items": decisions, "decision": "pass" if set(decisions) <= {"eligible", "keep"} else "hold"}


def guides(record):
    rows = record["guides"]
    require(isinstance(rows, list) and len(rows) == 9)
    slugs, results = set(), []
    for row in rows:
        expected = row["expected"]
        require(set(expected) == {"slug", "revision", "stepsSha256"})
        slug = label(expected["slug"])
        label(expected["revision"])
        require(slug not in slugs and re.fullmatch("[0-9a-f]{64}", label(expected["stepsSha256"])))
        slugs.add(slug)
        for field in ("lookup", "search", "unrelated"):
            require(row[field] is None or isinstance(row[field], dict))
        exact = row["lookup"] == expected
        natural = row["search"] == expected
        clean = row["unrelated"] is None
        results.append({"retrieved": exact, "matched": natural, "unrelatedClean": clean,
                        "use": "hold" if not exact or not clean else "search" if natural else "lookup"})
    return {"guides": results, "matched": sum(r["matched"] for r in results),
            "decision": "hold" if any(r["use"] == "hold" for r in results) else "pass"}


def unique(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs))
    return obj


def main():
    checks = {"access": access, "batch": batch, "guides": guides}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=checks)
    args = parser.parse_args()
    try:
        data = sys.stdin.buffer.read(262145)
        require(len(data) <= 262144)
        result = checks[args.mode](json.loads(data, object_pairs_hook=unique))
    except (ValueError, KeyError, TypeError, RecursionError):
        parser.exit(2, "Invalid input. Hold the operation.\n")
    print(json.dumps(result))
    sys.exit(int(result["decision"] != "pass"))


if __name__ == "__main__":
    main()
