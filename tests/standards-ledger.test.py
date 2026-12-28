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

    def test_invalid_baseline_fields(self):
        for name, field, value in (
            ("jscpd", "percentage", "100.000000000000001"),
            ("oxlint", "oxlintrc", "unknown"),
        ):
            with self.subTest(field=field):
                row = self.sheets[name][0]
                original = row[field]
                row[field] = value
                with self.assertRaisesRegex(ValueError, field):
                    self.verify()
                row[field] = original

    def test_invalid_inventory_observations(self):
        for field in ("isDomainNamed", "jsonRender", "lefthook", "isMonorepo"):
            with self.subTest(field=field):
                record, scope, usage, sheets = ledger.load()
                repo = next(r for r in scope["repos"] if "routeInventory" in r)
                owner = next(r for r in (repo, repo["adoption"], repo["infra"], repo["routeInventory"]) if field in r)
                owner[field] = int(owner[field])
                with self.assertRaisesRegex(ValueError, field):
                    ledger.verify(record, scope, usage, sheets)

    def test_offsetting_invalid_route_counts(self):
        first, second, *_ = (r["routeInventory"] for r in self.scope["repos"] if "routeInventory" in r)
        second["componentFiles"] += first["componentFiles"] + 1
        first["componentFiles"] = -1
        with self.assertRaisesRegex(ValueError, "componentFiles"):
            self.verify()

    def test_impossible_workflow_count(self):
        infra = next(r["infra"] for r in self.scope["repos"] if r["infra"].get("ciWorkflowsPushPr"))
        infra["ciWorkflowsPushPr"] = infra["ciWorkflowCount"] + 1
        with self.assertRaisesRegex(ValueError, "ciWorkflowsPushPr"):
            self.verify()

    def test_boolean_symbol_count(self):
        counts = next(
            r["themeToolsUsage"]["byPackage"]
            for r in self.scope["repos"]
            if 1 in r.get("themeToolsUsage", {}).get("byPackage", {}).values()
        )
        key = next(k for k, v in counts.items() if v == 1)
        counts[key] = True
        with self.assertRaises(ValueError):
            self.verify()

    def test_duplicate_organization(self):
        orgs = self.scope["meta"]["orgs"]
        orgs.append(orgs[0])
        with self.assertRaisesRegex(ValueError, "organization"):
            self.verify()

    def test_worksheet_references(self):
        root = Path(__file__).resolve().parents[1]
        lines = (ledger.BASE.parent / "verify-standards-ledger/design.md").read_text().splitlines()
        for stem, _ in ledger.SHEETS.values():
            source = ledger.BASE / "evidence" / (stem + "-2026-12-20.tsv")
            heading = f"### {source.relative_to(root).as_posix()}"
            with self.subTest(worksheet=stem):
                self.assertEqual(lines.count(heading), 1)
                count = len(source.read_text().splitlines())
                self.assertTrue(lines[lines.index(heading) + 2].startswith(f"- Lines 1\u2013{count}."))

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
