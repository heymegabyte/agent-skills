"""Offline planning only. Inputs describe confirmed capabilities, never credentials."""
import argparse
import json

ROUTES = ("primary", "native", "composio", "paperclip", "cloudflare-api", "local", "model")
STATUS = ("ready", "missing", "denied", "unknown")
KINDS = ("app", "composio", "paperclip", "cloudflare-api", "local", "model")
STATES = ("new", "pending", "uncertain", "completed", "denied")
ORCA = ("verified", "absent", "offline", "running", "unknown")
FLAGS = {"operator", "consent", "inner_grant", "native_advantage", "paperclip_owned",
         "owner_confirmed", "write", "effect_approved", "independent", "native_workers",
         "budget_confirmed", "parallel", "orca_only", "worker", "account_confirmed"}


def plan(facts):
    if not isinstance(facts, dict) or set(facts) - FLAGS - {"kind", "routes", "state", "orca"}:
        raise ValueError("Use only documented fields")
    for key in FLAGS.intersection(facts):
        if type(facts[key]) is not bool:
            raise ValueError("Expected a boolean flag")
    kind, state, orca = (facts.get(k) for k in ("kind", "state", "orca"))
    routes = facts.get("routes")
    if (kind not in KINDS or state not in STATES or orca not in ORCA
            or not isinstance(routes, dict)
            or any(k not in ROUTES or v not in STATUS for k, v in routes.items())):
        raise ValueError("Invalid kind, state, Orca status or connection map")
    yes = facts.get
    def stop(reason):
        return {"decision": "hold", "reason": reason, "route": None, "execution": None}
    if state != "new":
        return stop({"pending": "await-original", "uncertain": "reconcile-original",
                     "denied": "access-denied", "completed": "verify-original"}[state])
    if orca == "running" and not yes("worker"):
        return stop("inspect-existing-dispatch")
    if not yes("account_confirmed"):
        return stop("confirm-principal-and-target")
    if (yes("paperclip_owned") or kind == "paperclip") and not yes("owner_confirmed"):
        return stop("verify-issue-and-owner")
    if yes("write") and not yes("effect_approved"):
        return stop("missing-effect-approval")
    if kind == "model" and not yes("budget_confirmed"):
        return stop("check-model-budget")
    if kind == "app":
        # missing means absent from the qualified catalog, never an auth failure.
        choices = ["primary", "native", "composio"]
        if yes("native_advantage"):
            choices[:2] = ["native", "primary"]
    else:
        choices = [kind]
    if any(routes.get(r) == "denied" for r in choices):
        return stop("access-denied")
    for r in choices:
        status = routes.get(r, "unknown")
        if status == "unknown":
            return stop("verify-" + r)
        if status == "ready":
            break
    else:
        return stop("no-qualified-route")
    if r == "composio" and (yes("worker") or
            not all(yes(k) for k in ("operator", "consent", "inner_grant"))):
        return stop("require-interactive-operator-and-app-permission")
    execution = "assigned-worker" if yes("worker") else "serial"
    if yes("parallel") and not yes("worker") and not yes("write") and r not in ("composio", "local"):
        if not yes("independent") or not yes("budget_confirmed"):
            return stop("check-independence-and-budget")
        if orca == "verified":
            execution = "orca"
        elif orca == "unknown":
            return stop("check-prior-dispatch")
        elif yes("native_workers"):
            execution = "native"
    if yes("orca_only") and execution != "orca" and not (yes("worker") and orca == "running"):
        return stop("orca-required")
    return {"decision": "plan", "route": r, "execution": execution,
            "verify": "provider-readback" if yes("write") else "target-and-result"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("facts", type=argparse.FileType("r", encoding="utf8"))
    args = parser.parse_args()
    try:
        print(json.dumps(plan(json.load(args.facts)), sort_keys=True))
    except (ValueError, TypeError):
        parser.error("Unsupported input. See references/planner.md")
