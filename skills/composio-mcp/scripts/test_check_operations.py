"""Offline synthetic gateway, per-item and retrieval regression tests."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import unittest

from check_operations import access, batch, guides

ROOT = Path(__file__).resolve().parents[1]


def sample(mode):
    return json.loads((ROOT / "references" / (mode + ".json")).read_text(encoding="utf-8"))


class CheckOperations(unittest.TestCase):
    def test_isolated_users_and_revocation(self):
        row = sample("access")
        self.assertEqual(access(row), {"decision": "pass", "issues": []})
        for role, key, value in [("a", "markers", ["a", "b"]), ("b", "consentOwner", "a"),
                                 ("retainedB", "gatewayEvent", "event-a"), ("retainedB", "invoked", False),
                                 ("revokedA", "invoked", True), ("worker", "discovered", True),
                                 ("unassigned", "invoked", True), ("model", "discovered", True)]:
            with self.subTest(role=role, key=key):
                row = sample("access")
                row["probes"][role][key] = value
                self.assertEqual(access(row)["decision"], "hold")

    def test_every_effective_grant_source(self):
        for source in sample("access")["probes"]["a"]["sources"]:
            row = sample("access")
            row["probes"]["model"]["sources"][source] = True
            self.assertEqual(access(row)["issues"], ["model_access"])
        row = sample("access")
        row["probes"]["a"]["sources"]["group"] = False
        self.assertEqual(access(row)["issues"], ["a_access"])
        row["allowAllKeys"] = True
        self.assertEqual(access(row)["decision"], "gateway_mismatch")

    def test_missing_grant_evidence(self):
        row = sample("access")
        del row["probes"]["unassigned"]["sources"]["serverTools"]
        with self.assertRaises(ValueError):
            access(row)

    def test_partial_batch(self):
        row = sample("batch")
        self.assertEqual(batch(row), {"decision": "hold", "items": ["keep", "denied", "reconcile", "eligible"]})
        row["items"][1]["request"]["route"] = "native"
        self.assertEqual(batch(row)["items"][1], "operation_changed")

    def test_exact_binding(self):
        for key in sample("batch")["items"][-1]["request"]:
            item = sample("batch")["items"][-1]
            item["authorized"][key] = {"route": "native", "effect": "write",
                                       "argumentsSha256": "a" * 64}.get(key, "different")
            self.assertEqual(batch({"items": [item]})["items"], ["new_decision"], key)

    def test_nested_action(self):
        item = sample("batch")["items"][-1]
        for values, expected in [({"decision": "pending", "authorized": None}, "new_decision"),
                                 ({"decision": "deny"}, "denied"), ({"enforced": False}, "withhold_executor"),
                                 ({"gatewayVerified": False}, "route_review")]:
            self.assertEqual(batch({"items": [dict(item, **values)]})["items"], [expected])

    def test_single_writer_loss_and_readback(self):
        item = sample("batch")["items"][-1]
        request = dict(item["request"], slug="NOTES_EDIT", effect="write", route="cloudflare")
        item.update(request=request, authorized=copy.deepcopy(request))
        self.assertEqual(batch({"items": [item]})["items"], ["eligible"])
        duplicate = copy.deepcopy(item)
        duplicate["request"].update(id="another", route="native")
        with self.assertRaises(ValueError):
            batch({"items": [item, duplicate]})
        receipt = {"request": copy.deepcopy(request), "matches": 1, "effectVerified": True}
        item["prior"] = {"request": copy.deepcopy(request), "status": "timeout", "readback": receipt}
        self.assertEqual(batch({"items": [item]})["items"], ["keep"])
        request["route"] = "native"
        self.assertEqual(batch({"items": [item]})["items"], ["operation_changed"])
        request["route"] = "cloudflare"
        receipt.update(matches=2)
        self.assertEqual(batch({"items": [item]})["items"], ["duplicate_investigation"])
        receipt.update(matches=0, definitivelyAbsent=False, effectVerified=False)
        self.assertEqual(batch({"items": [item]})["items"], ["reconcile"])
        receipt.update(definitivelyAbsent=True)
        self.assertEqual(batch({"items": [item]})["items"], ["retry_review"])

    def test_native_exception(self):
        item = sample("batch")["items"][-1]
        for key in ("request", "authorized"):
            item[key]["route"] = "native"
        self.assertEqual(batch({"items": [item]})["items"], ["route_review"])
        item["exception"] = "narrower"
        self.assertEqual(batch({"items": [item]})["items"], ["eligible"])

    def test_duplicate_id_and_wrong_receipt(self):
        item = sample("batch")["items"][2]
        with self.assertRaises(ValueError):
            batch({"items": [item, copy.deepcopy(item)]})
        receipt = {"request": dict(item["request"], id="another"), "matches": 1, "effectVerified": True}
        item["prior"]["readback"] = receipt
        self.assertEqual(batch({"items": [item]})["items"], ["reconcile"])
        item["prior"]["status"] = "pending"
        receipt.update(request=item["request"], matches=0, definitivelyAbsent=True, effectVerified=False)
        self.assertEqual(batch({"items": [item]})["items"], ["reconcile"])

    def test_unverified_search(self):
        rows = sample("guides")
        rows["guides"][0]["search"] = True
        with self.assertRaises(ValueError):
            guides(rows)

    def test_guide_revision_and_steps(self):
        row = sample("guides")
        self.assertEqual(guides(row)["matched"], 8)
        self.assertEqual(guides(row)["guides"][0]["use"], "lookup")
        row["guides"][1]["search"]["revision"] = "old"
        row["guides"][2]["search"]["stepsSha256"] = "b" * 64
        self.assertEqual(guides(row)["matched"], 6)
        row["guides"][3]["lookup"] = None
        self.assertEqual(guides(row)["decision"], "hold")
        row["guides"][4]["unrelated"] = row["guides"][4]["expected"]
        self.assertFalse(guides(row)["guides"][4]["unrelatedClean"])
        row["guides"].pop()
        with self.assertRaises(ValueError):
            guides(row)

    def test_bounded_redacted_cli(self):
        for raw in (b'{"private":1,"private":2}', b"x" * 262145):
            result = subprocess.run([sys.executable, "-B", str(ROOT / "scripts/check_operations.py"), "access"],
                                    input=raw, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 2)
            self.assertNotIn(b"private", result.stderr + result.stdout)


if __name__ == "__main__":
    unittest.main()
