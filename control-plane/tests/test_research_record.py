import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from verify_research import verify


class ResearchRecord(unittest.TestCase):
    def setUp(self):
        folder = ROOT / "research/openclaw-optimization"
        self.report = (folder / "_ideas.md").read_text()
        self.record = json.loads((folder / "_evidence.json").read_text())
        self.snapshot = json.loads((folder / "live-validation.json").read_text())
        self.validation = (folder / "VALIDATION.md").read_text()

    def check(self, report=None, snapshot=None):
        verify(self.record, self.report if report is None else report,
               self.snapshot if snapshot is None else snapshot, self.validation)

    def test_archive(self):
        self.check()

    def test_missing_detail(self):
        for item in ("bin/fleet-get-secret.py", "https://infisical.com/docs/cli/reference"):
            with self.subTest(item=item), self.assertRaisesRegex(ValueError, "decision 1"):
                self.check(report=self.report.replace(item, "other", 1))

    def test_unknown_reference(self):
        self.record["ideas"][-1]["sourceIds"].append("missing")
        with self.assertRaises(ValueError):
            self.check()

    def test_duplicate_source(self):
        self.record["sources"][1] = self.record["sources"][0]
        with self.assertRaises(ValueError):
            self.check()

    def test_rank_order(self):
        self.record["ideas"].reverse()
        with self.assertRaises(ValueError):
            self.check()

    def test_fraction(self):
        self.record["selection"]["fraction"] = 0.9
        with self.assertRaises(ValueError):
            self.check()

    def test_missing_register_entry(self):
        self.report = self.report.replace("- [OpenClaw skills]", "- [Missing]")
        with self.assertRaises(ValueError):
            self.check()

    def test_snapshot(self):
        for key in ("currentImplementationPin", "allFiveWorkflows", "testsPassed", "observedAt"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.check(snapshot={**self.snapshot, key: "conflict"})

    def test_validation(self):
        self.validation = self.validation.replace("36 passed", "37 passed")
        with self.assertRaises(ValueError):
            self.check()
