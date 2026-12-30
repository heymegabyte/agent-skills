"""Check normalized, redacted Paperclip observations offline. A pass grants no authority."""
import argparse
import json
import sys

from admission import label, number, replay_budget, replay_wakes


def runner(row):
    provider, mode = row["provider"], row["homeMode"]
    if provider not in ("native-codex", "acp-claude", "acp-gemini", "acp-codex"):
        return "verify_provider"
    if mode not in ("isolated", "preconfigured"):
        return "unknown_home"
    if mode == "preconfigured" and provider not in ("native-codex", "acp-claude"):
        return "unsupported_home"
    for phase in ("cold", "restart"):
        sample = row[phase]
        if (sample["provider"], sample["version"], sample["homeMode"]) != (
                provider, label(row["version"]), mode):
            return "runtime_drift"
        if not isinstance(sample["skills"], list) or not isinstance(sample["tools"], list):
            return "missing_inventory"
        missing = []
        for skill in ("paperclip", label(row["skill"])):
            if skill not in sample["skills"]:
                missing.append(skill)
        if label(row["tool"]) not in sample["tools"]:
            missing.append(row["tool"])
        if missing:
            scope = "host" if mode == "preconfigured" else "injection"
            return f"{phase}_{scope}_missing:" + ",".join(missing)
        if sample["readVerified"] is not True:
            return "read_unconfirmed"
    return "pass"


def billing(row):
    if row["route"] == "subscription":
        if row["usePaidAiCredits"] is not False or number(row["paidCalls"]) != 0:
            return "paid_spillover"
        return "pass" if row["quotaAvailable"] is True else "wait_for_quota"
    if row["route"] == "litellm" and all(row.get(field) is True for field in
                                         ("meteredApproved", "creditFresh", "budgetReserved")):
        return "pass"
    return "metered_unconfirmed"


def evidence(row):
    if row["checkout"] == 409:
        return "stop_checkout_conflict"
    if type(row["checkout"]) is not int or row["checkout"] != 200 or row["ownsRun"] is not True:
        return "checkout_required"
    if row["issue"] != label(row["resultIssue"]) or row["revision"] != label(row["testedRevision"]):
        return "wrong_evidence"
    expected = row["requiredSuites"]
    if not isinstance(expected, list) or not expected or not isinstance(row["results"], dict):
        return "missing_evidence"
    if set(label(s) for s in expected) != set(row["results"]):
        return "incomplete_suites"
    for result in row["results"].values():
        if (number(result["failed"]) or number(result["skipped"]) or number(result["passed"]) == 0
                or number(result["exitCode"]) != 0):
            return "remediation"
    if row["coordinatorVerified"] is not True or row["workerStatus"] != "success":
        return "review_required"
    return "pass"


def assistant(row):
    if row["url"] != "https://swarml.ink/mcp/paperclip" or row["auth"] != "human_oauth":
        return "wrong_assistant_route"
    connection = row["connection"]
    if (connection["user"] != label(row["expectedUser"]) or
            connection["company"] != label(row["expectedCompany"])):
        return "wrong_identity"
    scopes = connection["scopes"]
    if not isinstance(scopes, list) or sorted(scopes) not in (["paperclip:read"], ["offline_access", "paperclip:read"]):
        return "wrong_scope"
    if not all(row.get(k) is True for k in ("accessUnchanged", "knownReadMatched", "revokedFixtureDenied")):
        return "access_unverified"
    return "pass"


def operator(row):
    if row["interactive"] is not True or row["operatorMember"] is not True:
        return "no_personal_route"
    if row["server"] != "composio" or row["gateway"] != "litellm" or row["grant"] != "per_user":
        return "wrong_route"
    user = label(row["responsibleUser"])
    if row["grantOwner"] != user or row["sessionOwner"] != user:
        return "rebind_identity"
    if row["connectedAccount"] != label(row["expectedAccount"]) or row["actionAllowed"] is not True:
        return "wrong_account_or_action"
    return "pass"


def policy(row):
    if row["materialized"] is not True:
        return "open_default"
    revision, owner = number(row["revision"], True), label(row["sourceOwner"])
    if row["evaluatedAs"] != owner:
        return "wrong_source_owner"
    if label(row["approved"]["locator"]) == label(row["denied"]["locator"]):
        return "same_locator"
    for action in ("skills.import", "skills.edit", "skills.update"):
        for key, allowed in (("approved", True), ("denied", False)):
            result = row[key][action]
            if (result["action"] != action or number(result["policyRevision"]) != revision
                    or result["allowed"] is not allowed
                    or result["reason"] not in ("explicit_rule", "policy_default")):
                return "policy_mismatch"
    revoked = row["revokedFixture"]
    if (revoked["action"] != "skills.update" or revoked["allowed"] is not False
            or revoked["owner"] != owner or revoked["locator"] != row["approved"]["locator"]):
        return "revocation_unverified"
    return "pass"


CHECKS = {"runner": runner, "billing": billing, "evidence": evidence,
          "assistant": assistant, "operator": operator, "policy": policy}


def evaluate(check, record):
    if not isinstance(record, dict):
        raise ValueError("Object required")
    if check in CHECKS:
        result = CHECKS[check](record)
        return {"decision": result}, int(result != "pass")
    if not isinstance(record["events"], list) or not 1 <= len(record["events"]) <= 1000:
        raise ValueError("Expect 1 to 1000 events")
    result = {"budget": replay_budget, "wakes": replay_wakes}[check](record)
    return result, 0  # A successful replay can contain refusals. Inspect each decision.


def unique_object(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("Duplicate JSON field")
    return obj


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("check", choices=[*CHECKS, "budget", "wakes"])
    args = parser.parse_args()
    try:
        raw = sys.stdin.buffer.read(262145)
        if len(raw) > 262144:
            raise ValueError("Input limit exceeded")
        result, status = evaluate(args.check, json.loads(raw, object_pairs_hook=unique_object))
    except (TypeError, ValueError, KeyError, RecursionError, AttributeError):
        parser.exit(2, "Invalid or incomplete observations. No action authorized.\n")
    print(json.dumps(result, sort_keys=True))
    sys.exit(status)


if __name__ == "__main__":
    main()
