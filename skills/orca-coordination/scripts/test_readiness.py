"""Synthetic data only. These are policy tests, not live account checks."""

from datetime import datetime, timezone
import sys
import unittest

from inspect_orca import decision, inventory
from readiness import report


NOW = datetime(2026, 12, 29, 12, 0, tzinfo=timezone.utc)
STAMP = NOW.isoformat()


def row(**changes):
    data = dict(host="fixture", kind="local", client="claude", version="2.1.0", session="structured",
                reachable=True, installed=True, skill="orca-coordination", loaded=True,
                route="cloudflare", verified_version="2.1.0", read_at=STAMP,
                isolation=dict(other_account="hidden", bot="hidden", child="hidden", host_mcp=False,
                               workers=False, tracking=False, checked_at=STAMP, version="2.1.0"))
    return {**data, **changes}


def client(item):
    return report([item], NOW, 3600)["clients"][0]


class FleetTests(unittest.TestCase):
    def test_absence_needs_authority_and_no_uncertain_dispatch(self):
        probe = inventory(None)
        self.assertEqual(decision(probe, independent=True, reconciled=True), "hold_and_verify")
        self.assertEqual(decision(probe, absent=True, reconciled=True), "hold_for_authority")
        self.assertEqual(decision(probe, independent=True, absent=True), "reconcile_original_work_first")
        self.assertEqual(decision(probe, independent=True, absent=True, reconciled=True), "native_or_serial")

    def test_reachable_does_not_establish_caller_or_project(self):
        def inspect(status, workspace):
            def probe(_, *args):
                responses = {"status": status, "worktree": workspace, "skills": {"guide": True}}
                return responses.get(args[0], {})
            return inventory(sys.executable, probe)
        ready = dict(runtime={"reachable": True}, caller={"live": True})
        workspace = {"worktree": {"id": "hidden", "hostId": "local"}}
        for status, tree, state in [
            (dict(runtime={"reachable": False}), {}, "unreachable"),
            (dict(runtime={"reachable": True}), workspace, "caller_unknown"),
            (dict(ready, caller={"live": False, "refusal": {"code": "no"}}), workspace, "refused"),
            (ready, {"worktree": None}, "projectless"), (ready, {}, "workspace_unknown"),
            (ready, workspace, "reachable"),
        ]:
            result = inspect(status, tree)
            self.assertEqual(result["state"], state)
            route = decision(result, independent=True, reconciled=True)
            if state == "refused":
                self.assertEqual(route, "stop_denied_action")
            elif state != "unreachable":
                self.assertNotEqual(route, "native_or_serial")

    def test_actual_session_and_version(self):
        self.assertEqual(client(row())["state"], "ready")
        for item, reason in [
            (row(installed=False), "cli_missing"), (row(loaded=False), "skill_missing"),
            (row(session="structured", kind="wsl"), "structured_unsupported"),
            (row(client="antigravity", kind="managed-ssh"), "needs_local_supervision"),
            (row(client="gemini", version="0.67.9", verified_version="0.67.9"), "gemini_update_required"),
            (row(version="2.1.1"), "recheck_version"),
            (row(read_at=None), "read_unverified"),
            (row(read_at="2026-12-29T10:00:00Z"), "read_expired_or_future"),
            (row(read_at="2026-12-29T12:01:00Z"), "read_expired_or_future"),
        ]:
            self.assertIn(reason, client(item)["reasons"])
        self.assertEqual(client(row(kind="ssh", session="terminal"))["state"], "ready")

    def test_switch_account_delegation_and_update(self):
        baseline = row()["isolation"]
        for who in ["other_account", "bot", "child"]:
            test = row(isolation={**baseline, who: "visible"})
            self.assertIn("personal_fixture_visible", client(test)["reasons"])
        for changed in [dict(workers=True), dict(tracking=True), dict(host_mcp=True),
                        dict(child="unknown"), dict(checked_at="2026-12-21T00:00:00Z")]:
            self.assertEqual(client(row(isolation={**baseline, **changed}))["state"], "limited")
        updated = row(version="2.1.1", verified_version="2.1.1")
        self.assertIn("repeat_isolation", client(updated)["reasons"])
        updated["isolation"]["version"] = "2.1.1"
        self.assertEqual(client(updated)["state"], "ready")

    def test_reject_ambiguous_or_unexpected_payloads(self):
        for rows in ([], [row(extra="private")], [row(), row()], [row(installed="true")]):
            with self.assertRaises(ValueError):
                report(rows, NOW, 3600)


if __name__ == "__main__":
    unittest.main()
