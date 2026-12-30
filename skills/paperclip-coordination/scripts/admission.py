"""Offline replay of Paperclip admission decisions. No scheduling, billing or provider calls."""
import re


def label(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", value):
        raise ValueError("Use short pseudonymous labels")
    return value


def number(value, positive=False):
    if type(value) is not int or not int(positive) <= value <= 10**12:
        raise ValueError("Invalid count or cents")
    return value


def replay_budget(data):
    """Rebuild the holds for one company/policy window from committed, ordered events."""
    limit = number(data["limitCents"], True)
    spent = number(data["spentCents"])
    holds, estimates, closed, unknown = {}, {}, {}, set()
    decisions = []
    for event in data["events"]:
        run = label(event["run"])
        if event["action"] == "reserve":
            estimate = number(event["estimateCents"], True)
            if run in estimates:
                if estimates[run] != estimate:
                    raise ValueError("Estimate changed")
                action = "duplicate"
            elif unknown:
                action = "unpriced"
            elif spent + sum(holds.values()) + estimate >= limit:
                action = "wait"
            else:
                holds[run] = estimates[run] = estimate
                action = "reserve"
        elif event["action"] == "settle":
            cost = event["costCents"]
            if cost is not None:
                number(cost)
            if run in closed and closed[run] == cost:
                action = "duplicate"
            elif run not in holds:
                raise ValueError("Missing hold or inconsistent settlement")
            elif cost is None:
                unknown.add(run)
                action = "unpriced"
            else:
                spent += cost
                closed[run] = cost
                del holds[run]
                unknown.discard(run)
                action = "settled"
        else:
            raise ValueError("Unknown budget event")
        decisions.append(action)
    return {"decisions": decisions, "heldCents": sum(holds.values()), "spentCents": spent,
            "unpricedRuns": len(unknown), "overLimit": spent >= limit}


def replay_wakes(data):
    """One ordered history per issue. Produce decisions only, never perform a wake."""
    issue = label(data["issue"])
    owner = label(data["owner"])
    seen, stalled, waiting, consecutive = {}, set(), None, 0
    decisions = []
    remedies = {"host": "host_ready", "approval": "approved", "throttled": "capacity_ready",
                "empty": "assigned", "stalled": "remediation_verified"}
    for event in data["events"]:
        event_id, kind = label(event["id"]), event["kind"]
        if event["issue"] != issue:
            raise ValueError("Issue mismatch")
        if event_id in seen:
            if seen[event_id] != event:
                raise ValueError("Event identity reused")
            decisions.append("coalesce")
            continue
        seen[event_id] = event
        if kind in ("host", "approval", "throttled", "empty"):
            stalled.add(kind)
            action = "wait"
        elif kind == "no_progress":
            consecutive += 1
            if consecutive >= 2:
                stalled.add("stalled")
            action = "wait" if stalled else "observe"
        elif kind in remedies.values():
            prior = next(reason for reason, signal in remedies.items() if signal == kind)
            if event.get("verified") is not True or prior not in stalled:
                action = "ignore"
            else:
                stalled.remove(prior)
                action = "wait" if stalled else "resume_once"
                if not stalled:
                    consecutive = 0
        elif kind == "progress":
            consecutive = 0
            action = "wait" if stalled else "observe"
        else:
            raise ValueError("Unknown wake event")
        if stalled:
            waiting = {"owner": owner, "nextEvents": sorted(remedies[r] for r in stalled)}
        else:
            waiting = None
        decisions.append(action)
    return {"decisions": decisions, "waiting": waiting}
