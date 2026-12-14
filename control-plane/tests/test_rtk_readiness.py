"""Synthetic reporter results for the isolated RTK CLI probes."""

import importlib.util
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


CONTROL = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("rtk_contract", CONTROL / "rtk-contract.py")
contract = importlib.util.module_from_spec(SPEC)
with patch.object(sys, "path", [str(CONTROL), *sys.path]):
    SPEC.loader.exec_module(contract)


class ReporterReadiness(unittest.TestCase):
    stats = {"expected": 20, "unexpected": 1, "flaky": 0, "skipped": 0}

    def playwright(self, payload):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            modules = root / "node_modules"
            package = modules / "@playwright/test/package.json"
            package.parent.mkdir(parents=True)
            package.write_text("{}")
            results = []
            for code in (0, 1):
                results.append(subprocess.CompletedProcess([], code, b"x" * 100, b""))
                results.append(subprocess.CompletedProcess(
                    [], code, b"PASS (20) RTK assertion fixture actual expected", b""))
            results.append(subprocess.CompletedProcess([], 1, payload, b""))
            with patch.object(subprocess, "check_output", return_value="/fixture/node"), \
                    patch.object(subprocess, "run", side_effect=results), \
                    patch.object(contract, "present", return_value=(payload, "exact")):
                return contract.probe_playwright(root / "rtk", root, modules / ".bin/playwright")

    def test_playwright_requires_all_results(self):
        report = {"stats": self.stats, "errors": []}
        self.assertTrue(self.playwright(json.dumps(report).encode())["passed"])
        for override in ({"unexpected": True}, {"expected": 0}, {"skipped": 1}, {"flaky": 1}):
            with self.subTest(override=override):
                bad = dict(report, stats=self.stats | override)
                self.assertFalse(self.playwright(json.dumps(bad).encode())["passed"])

    def test_playwright_rejects_unusable_reports(self):
        for payload in (b"{}", b"null", b"{", b'{"stats":{"unexpected":1}}',
                        json.dumps({"stats": self.stats, "errors": [{}]}).encode()):
            with self.subTest(payload=payload):
                result = self.playwright(payload)
                self.assertFalse(result["exact_json"])
                self.assertFalse(result["passed"])

    def jest(self, override, only_bypass=False):
        def fake_run(argv, **kwargs):
            code = int("failure.test.js" in argv)
            data = {"numPassedTests": 1 - code, "numFailedTests": code, "success": not code,
                    "numTotalTests": 1, "numPendingTests": 0, "numTodoTests": 0,
                    "wasInterrupted": False, "numRuntimeErrorTestSuites": 0}
            if not only_bypass or "bypass" in argv:
                data.update(override)
            out = (json.dumps(data).encode() if "--json" in argv else
                   b"RTK assertion fixture actual-fixture expected-fixture")
            return subprocess.CompletedProcess(argv, code, out, b"")

        with TemporaryDirectory() as tmp, patch.object(subprocess, "run", side_effect=fake_run):
            root = Path(tmp)
            return contract.probe_jest(root / "rtk", root, root / "jest-bin")

    def test_jest_requires_precise_types_and_totals(self):
        self.assertTrue(self.jest({})["passed"])
        for override in ({"numPassedTests": True}, {"numFailedTests": False}, {"success": 1},
                         {"numTotalTests": 2}, {"numPendingTests": 1}, {"numTodoTests": 1},
                         {"wasInterrupted": True}, {"numRuntimeErrorTestSuites": 1}):
            for only_bypass in (False, True):
                with self.subTest(override=override, only_bypass=only_bypass):
                    result = self.jest(override, only_bypass)
                    self.assertFalse(result["runs"][0]["json_bypass_parity"])
                    self.assertFalse(result["passed"])
