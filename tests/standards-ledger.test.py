"""Exercise historical inventory and ledger checks from the catalog runner."""

import importlib
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "openspec/changes/verify-scope-inventory"))
ledger = importlib.import_module("ledger")
Inventory = importlib.import_module("test_reconcile").Inventory


class Ledger(unittest.TestCase):
    def setUp(self):
        self.record, self.scope, self.usage, self.sheets = ledger.load()

    def verify(self):
        return ledger.verify(self.record, self.scope, self.usage, self.sheets)

    def test_snapshot(self):
        report = self.verify()
        self.assertEqual(report["imports"]["insideDeclared"], 41)
        self.assertEqual(report["imports"]["outsideDeclared"], 1)
        self.assertEqual(report["pins"]["packages"], 45)
        self.assertEqual(report["pins"]["multiplePaths"], 27)
        self.assertEqual(report["baselines"]["origins"], 53)
        self.assertEqual(report["baselines"]["errors"], 22)

    def test_stale_totals(self):
        self.record["reconciliation"]["imports"]["insideDeclared"] = 42
        with self.assertRaises(ValueError):
            self.verify()

    def test_origin_swap(self):
        rows = self.sheets["oxlint"]
        rows[0]["origin"], rows[1]["origin"] = rows[1]["origin"], rows[0]["origin"]
        with self.assertRaisesRegex(ValueError, "origin"):
            self.verify()

    def test_duplicate_pin(self):
        self.sheets["pins"].append(self.sheets["pins"][0].copy())
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.verify()

    def test_invalid_counts_cannot_cancel_out(self):
        rows = self.sheets["exports"]
        rows[0]["exports"] = "-1"
        rows[1]["exports"] = str(int(rows[1]["exports"]) + 5)
        with self.assertRaisesRegex(ValueError, "exports"):
            self.verify()

    def test_bad_worksheet(self):
        for content in ("repo\trepo\na\tb\n", "repo\texports\na\n", "repo\texports\na\t2\t3\n"):
            with self.subTest(content=content), self.assertRaises(ValueError):
                ledger.parse(content, "repo exports")

    def test_exit_mismatch(self):
        self.record["checks"][6]["exitCode"] = 1
        with self.assertRaisesRegex(ValueError, "exit"):
            self.verify()

    def test_partial_review_cannot_be_promoted(self):
        self.record["items"][3]["status"] = "verified"
        with self.assertRaisesRegex(ValueError, "status"):
            self.verify()

    def test_unknown_coverage(self):
        self.record["scope"]["websites"] = 0
        with self.assertRaisesRegex(ValueError, "websites"):
            self.verify()


if __name__ == "__main__":
    unittest.main()
