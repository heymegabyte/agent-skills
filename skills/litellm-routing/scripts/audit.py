"""Offline checks of redacted LiteLLM and orchestration observations. No provider calls."""
import argparse
from collections import Counter
from datetime import date
import json
import math
from pathlib import Path
import re
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from check_reset import instant


def check(condition):
    if not condition:
        raise ValueError("Invalid or incomplete evidence")


def fields(row, keys):
    check(isinstance(row, dict) and set(row) == set(keys.split()))


def label(x):
    check(isinstance(x, str) and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,63}", x))
    return x


def count(x):
    check(type(x) is int and x >= 0)
    return x


def flag(x):
    check(type(x) is bool)
    return x


def identity_list(values):
    check(isinstance(values, list))
    seen = {label(x) for x in values}
    check(len(seen) == len(values))
    return seen


def rows(value):
    check(isinstance(value, list) and value)
    return value


def settle(d):
    """A single service day in one billing zone. Keep provider currencies independent."""
    fields(d, "day zone settled completed charges totals")
    day, zone = date.fromisoformat(d["day"]), ZoneInfo(d["zone"])
    completed = identity_list(d["completed"])
    events, seen, expected = set(), set(), {}
    billed, stages, unpriced, subscription, delayed = (Counter() for _ in range(5))

    def account(row):
        check(re.fullmatch("[A-Z]{3}", row["currency"]))
        return label(row["provider"]), row["currency"]

    for total in rows(d["totals"]):
        fields(total, "provider currency micros")
        key = account(total)
        check(key not in expected)
        expected[key] = count(total["micros"])
    for row in rows(d["charges"]):
        fields(row, "id task stage provider currency billing micros incurred posted")
        key = account(row)
        event = (key[0], label(row["id"]))
        check(event not in events)
        events.add(event)
        seen.add(label(row["task"]))
        stage = row["stage"]
        check(stage in ("classifier", "solver", "retry", "fallback", "tool"))
        start = instant(row["incurred"])
        check(start.astimezone(zone).date() == day)
        if row["posted"] is not None:
            posted = instant(row["posted"])
            check(posted >= start)
            delayed[key] += int(posted.astimezone(zone).date() > day)
        if row["billing"] == "metered":
            amount = count(row["micros"])
            billed[key] += amount
            stages[key, stage] += amount
            if row["posted"] is None:
                unpriced[key] += 1
        else:
            check(row["micros"] is None and row["billing"] in ("subscription", "unknown"))
            (subscription if row["billing"] == "subscription" else unpriced)[key] += 1
    check(completed <= seen)
    results = []
    for key in sorted(set(expected) | set(billed) | set(unpriced) | set(subscription)):
        # An absent bill or an unknown charge must never silently become a free request.
        diff = billed[key] - expected[key] if key in expected else None
        results.append(dict(provider=key[0], currency=key[1], known_metered_micros=billed[key],
                            difference_micros=diff, unknown_or_pending=unpriced[key],
                            subscription_events=subscription[key], posted_later=delayed[key],
                            stages={stage: value for (acct, stage), value in stages.items() if acct == key},
                            metered_micros_per_completion=(billed[key] / len(completed)
                                if completed and not unpriced[key] and diff == 0 and d["settled"] is True else None)))
    passed = flag(d["settled"]) and all(item["difference_micros"] == 0 and not item["unknown_or_pending"]
                                         for item in results)
    return dict(passed=passed, completed_tasks=len(completed), accounts=results)


def trace(d):
    """Only direct task references or recorded client-side mappings establish a join."""
    fields(d, "task orca verified_result events")
    task = label(d["task"])
    required = {"paperclip", "proxy", "portal", "outcome"}
    if flag(d["orca"]):
        required.add("orca")
    exact, uncertain, ids = Counter(), Counter(), set()
    for event in rows(d["events"]):
        fields(event, "service id task link")
        name, link = event["service"], event["link"]
        pair = (name, label(event["id"]))
        check(name in required and pair not in ids and link in ("direct", "client", "timing"))
        ids.add(pair)
        if link == "timing":
            check(event["task"] is None)
            uncertain[name] += 1
        else:
            check(event["task"] == task)
            exact[name] += 1
    missing = sorted(required - exact.keys())
    return dict(passed=flag(d["verified_result"]) and not missing and exact["outcome"] == 1, missing=missing,
                confirmed=exact, timing_only=uncertain)


def recovery(d):
    """One synthetic tool call, rejected follow-up, then at most one compatible continuation."""
    fields(d, "group approved_fallback cap attempts")
    approved = label(d["approved_fallback"])
    attempts = rows(d["attempts"])
    check(1 <= count(d["cap"]) <= 3)
    sequence = []
    for row in attempts:
        fields(row, "turn model status thinking tool_effects new_wakes")
        sequence.append((count(row["turn"]), label(row["model"]), label(row["status"]),
                         flag(row["thinking"]), count(row["tool_effects"]), count(row["new_wakes"])))
    serving = sequence[0][1]
    target = [(1, serving, "tool_result", True, 1, 0),
              (2, serving, "reasoning_content_rejected", True, 0, 0),
              (2, approved, "completed", False, 0, 0)]
    ok = (d["group"] == "paperclip/auto" and approved != serving and len(sequence) <= d["cap"]
          and sequence == target)
    return dict(passed=ok, attempts=len(sequence), last_model=sequence[-1][1],
                tool_effects=sum(r[4] for r in sequence), extra_wakes=sum(r[5] for r in sequence))


def outage(d):
    fields(d, "supported enabled all_stores_down protected baseline unavailable unrelated recovered")
    ok = all(flag(d[k]) for k in ("supported", "enabled", "all_stores_down", "protected"))
    for key in ("baseline", "unavailable", "unrelated", "recovered"):
        r = d[key]
        fields(r, "result provider_calls fallback_calls micros ms")
        for field in ("provider_calls", "fallback_calls", "micros", "ms"):
            count(r[field])
        if key == "unavailable":
            ok &= (r["result"] == "budget_store_unavailable"
                   and r["provider_calls"] == r["fallback_calls"] == r["micros"] == 0)
        else:
            ok &= r["result"] == "completed" and r["provider_calls"] == 1 and r["fallback_calls"] == 0
    return dict(passed=ok, blocked_latency_ms=d["unavailable"]["ms"],
                recovery_delta_ms=d["recovered"]["ms"]-d["baseline"]["ms"])


def routing(d):
    fields(d, "blinded currency max_micros_per_accept tasks")
    check(re.fullmatch("[A-Z]{3}", d["currency"]))
    ceiling = count(d["max_micros_per_accept"])
    arms = ("baseline", "candidate")
    stats = {a: dict(accepted=0, micros=0, classifier_timeouts=0, serving_models=Counter()) for a in arms}
    ids, categories = set(), set()
    lost, changed = 0, 0
    for case in rows(d["tasks"]):
        fields(case, "id kind explicit baseline candidate")
        key = label(case["id"])
        check(key not in ids)
        ids.add(key)
        check(case["kind"] in ("fix", "review", "incident"))
        categories.add(case["kind"])
        if case["explicit"] is not None:
            label(case["explicit"])
        for arm in arms:
            result = case[arm]
            fields(result, "accepted model classifier_timeout classifier_micros other_micros")
            model = label(result["model"])
            stats[arm]["accepted"] += int(flag(result["accepted"]))
            stats[arm]["classifier_timeouts"] += int(flag(result["classifier_timeout"]))
            stats[arm]["serving_models"][model] += 1
            stats[arm]["micros"] += count(result["classifier_micros"]) + count(result["other_micros"])
            changed += int(case["explicit"] is not None and case["explicit"] != model)
        lost += int(case["baseline"]["accepted"] and not case["candidate"]["accepted"])
    for result in stats.values():
        result["micros_per_accept"] = result["micros"] / result["accepted"] if result["accepted"] else None
    old, new = stats["baseline"], stats["candidate"]
    ok = (flag(d["blinded"]) and not changed and not lost and len(categories) == 3 and new["accepted"] > 0
          and new["micros"] <= ceiling * new["accepted"]
          and (new["accepted"] > old["accepted"] or new["micros"] < old["micros"]))
    return dict(passed=ok, arms=stats, lost_outcomes=lost, explicit_mismatches=changed, currency=d["currency"])


def retrieval(d):
    fields(d, "supported visibility_verified embeddings_approved held_out max_ms max_micros tasks")
    gate = all(flag(d[k]) for k in ("supported", "visibility_verified", "embeddings_approved", "held_out"))
    latency, spend = count(d["max_ms"]), count(d["max_micros"])
    ids, hits, kinds = set(), Counter(), Counter()
    leaks = cost = 0
    times = []
    for row in rows(d["tasks"]):
        fields(row, "id kind allowed target baseline candidate ms micros")
        key, kind = label(row["id"]), row["kind"]
        check(key not in ids and kind in ("exact", "paraphrase", "restricted"))
        ids.add(key)
        kinds[kind] += 1
        allowed = identity_list(row["allowed"])
        target = label(row["target"])
        check((target in allowed) == (kind != "restricted"))
        for arm in ("baseline", "candidate"):
            names = identity_list(row[arm])
            leaks += len(names - allowed)
            if kind == "exact" and row[arm][:1] != [target]:
                gate = False
            if kind == "paraphrase":
                hits[arm] += int(target in row[arm][:3])
        times.append(count(row["ms"]))
        cost += count(row["micros"])
    check(len(kinds) == 3)
    p95 = sorted(times)[math.ceil(len(times)*0.95)-1]
    ok = gate and not leaks and hits["candidate"] > hits["baseline"] and p95 <= latency and cost <= spend
    return dict(passed=ok, disclosures=leaks, p95_ms=p95, micros=cost,
                recall_at_three={k: hits[k]/kinds["paraphrase"] for k in ("baseline", "candidate")})


CHECKS = {fn.__name__: fn for fn in (settle, trace, recovery, outage, routing, retrieval)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("check", choices=CHECKS)
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        report = CHECKS[args.check](json.loads(args.file.read_text(encoding="utf-8")))
    except (ValueError, KeyError, TypeError, AttributeError, OSError, OverflowError, ZoneInfoNotFoundError):
        parser.error("Incomplete or invalid observations. Check the schema and billing zone.")
    print(json.dumps(report, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
