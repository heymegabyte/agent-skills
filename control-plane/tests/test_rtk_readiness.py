"""Synthetic reporter results for the isolated RTK CLI probes."""

import importlib.util
import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

CONTROL = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("rtk_contract", CONTROL / "rtk-contract.py")
contract = importlib.util.module_from_spec(SPEC)
with patch.object(sys, "path", [str(CONTROL), *sys.path]):
    SPEC.loader.exec_module(contract)


class ReporterReadiness(unittest.TestCase):
    def setUp(self):
        self.stats = {"expected": 20, "unexpected": 1, "flaky": 0, "skipped": 0}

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
                results.append(
                    subprocess.CompletedProcess([], code, b"PASS (20) RTK assertion fixture actual expected", b"")
                )
            results.append(subprocess.CompletedProcess([], 1, payload, b""))
            with (
                patch.object(subprocess, "check_output", return_value="/fixture/node"),
                patch.object(subprocess, "run", side_effect=results),
                patch.object(contract, "present", return_value=(payload, "exact")),
            ):
                return contract.probe_playwright(root / "rtk", root, modules / ".bin/playwright")

    def test_playwright_requires_all_results(self):
        specs = []
        for i in range(21):
            failing = i == 20
            result = {"status": "failed" if failing else "passed", "errors": []}
            if failing:
                result["error"] = {"message": 'Expected: "expected"\nReceived: "actual"'}
                result["errors"] = [result["error"]]
            test = {"expectedStatus": "passed", "status": "unexpected" if failing else "expected", "results": [result]}
            specs.append(
                {
                    "file": "contract.spec.cjs",
                    "title": "RTK assertion fixture" if failing else f"passing fixture {i}",
                    "ok": not failing,
                    "tests": [test],
                }
            )
        report = {"stats": self.stats, "errors": [], "suites": [{"file": "contract.spec.cjs", "specs": specs}]}
        self.assertTrue(self.playwright(json.dumps(report).encode())["passed"])
        error = {"message": 'Expected: "actual"\nReceived: "expected"'}
        for index, changes in [
            (0, {"error": error}),
            (0, {"errors": [error]}),
            (-1, {"error": error}),
            (-1, {"errors": []}),
            (-1, {"errors": [error]}),
            (-1, {"errors": [error, error]}),
        ]:
            with self.subTest(index=index, changes=changes):
                bad = json.loads(json.dumps(report))
                bad["suites"][0]["specs"][index]["tests"][0]["results"][0].update(changes)
                self.assertFalse(self.playwright(json.dumps(bad).encode())["passed"])
        for replacement in [
            dict(specs[-1], file="unrelated.spec.cjs"),
            specs[0],
            None,
            dict(specs[-1], title=[]),
            dict(specs[-1], tests=[]),
            dict(specs[-1], title="unrelated"),
            dict(specs[-1], ok=True),
        ]:
            bad = dict(report, suites=[{"file": "contract.spec.cjs", "specs": [*specs[:-1], replacement]}])
            self.assertFalse(self.playwright(json.dumps(bad).encode())["passed"])
        for override in ({"unexpected": True}, {"expected": 0}, {"skipped": 1}, {"flaky": 1}):
            with self.subTest(override=override):
                bad = dict(report, stats=self.stats | override)
                self.assertFalse(self.playwright(json.dumps(bad).encode())["passed"])

    def test_playwright_rejects_unusable_reports(self):
        for payload in (
            b"{}",
            b"null",
            b"{",
            b'{"stats":{"unexpected":1}}',
            json.dumps({"stats": self.stats, "errors": [{}]}).encode(),
        ):
            with self.subTest(payload=payload):
                result = self.playwright(payload)
                self.assertFalse(result["exact_json"])
                self.assertFalse(result["passed"])

    def jest(self, override, only_bypass=False):
        def fake_run(argv, **kwargs):
            code = int("failure.test.js" in argv)
            data = {
                "numPassedTests": 1 - code,
                "numFailedTests": code,
                "success": not code,
                "numTotalTests": 1,
                "numPendingTests": 0,
                "numTodoTests": 0,
                "wasInterrupted": False,
                "numRuntimeErrorTestSuites": 0,
                "numFailedTestSuites": code,
                "numPassedTestSuites": 1 - code,
                "numTotalTestSuites": 1,
                "numPendingTestSuites": 0,
            }
            status = "failed" if code else "passed"
            test = {
                "fullName": "RTK assertion fixture" if code else "pass fixture",
                "status": status,
                "failureMessages": ['Expected: "expected-fixture"\nReceived: "actual-fixture"'] if code else [],
            }
            name = "failure.test.js" if code else "pass.test.js"
            data["testResults"] = [
                {"name": str(kwargs["cwd"].resolve() / name), "status": status, "assertionResults": [test]}
            ]
            if not only_bypass or "bypass" in argv:
                data.update(override)
            out = (
                json.dumps(data).encode()
                if "--json" in argv
                else b"RTK assertion fixture actual-fixture expected-fixture"
            )
            return subprocess.CompletedProcess(argv, code, out, b"")

        with TemporaryDirectory() as tmp, patch.object(subprocess, "run", side_effect=fake_run):
            root = Path(tmp)
            return contract.probe_jest(root / "rtk", root, root / "jest-bin")

    def test_jest_requires_precise_types_and_totals(self):
        self.assertTrue(self.jest({})["passed"])
        for override in (
            {"numFailedTestSuites": 1},
            {"numPassedTestSuites": False},
            {"numTotalTestSuites": 2},
            {"numPendingTestSuites": 1},
            {"numPassedTests": True},
            {"numFailedTests": False},
            {"success": 1},
            {"numTotalTests": 2},
            {"numPendingTests": 1},
            {"numTodoTests": 1},
            {"wasInterrupted": True},
            {"numRuntimeErrorTestSuites": 1},
        ):
            for only_bypass in (False, True):
                with self.subTest(override=override, only_bypass=only_bypass):
                    result = self.jest(override, only_bypass)
                    self.assertFalse(result["runs"][0]["json_bypass_parity"])
                    self.assertFalse(result["passed"])

    def test_correct_counts_without_matching_fixture_results_are_insufficient(self):
        self.assertFalse(self.playwright(json.dumps({"stats": self.stats, "errors": []}).encode())["passed"])
        self.assertFalse(self.jest({"testResults": []}, only_bypass=True)["passed"])

    def test_pnpm_can_qualify_jest_independently(self):
        for options, expected in [([], 2), (["--jest", "jest"], 1), (["--tsc", "tsc"], 1)]:
            argv = ["probe", "--expected-version", "1.2.1", "--pnpm", "pnpm", *options]
            with (
                self.subTest(options=options),
                patch.object(sys, "argv", argv),
                patch.object(contract.shutil, "which", return_value=None) as lookup,
                patch.object(sys, "stderr"),
                self.assertRaises(SystemExit) as error,
            ):
                contract.main()
            self.assertEqual(error.exception.code, expected)
            self.assertEqual(lookup.call_count, int(bool(options)))

    def test_wrong_failures_cannot_substitute_for_the_intentional_assertion(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            case = {
                "fullName": "RTK assertion fixture",
                "status": "failed",
                "failureMessages": ['Expected: "expected-fixture"\nReceived: "actual-fixture"'],
            }
            suite = {"name": str(root.resolve() / "failure.test.js"), "status": "failed", "assertionResults": [case]}
            for bad in (
                dict(
                    suite,
                    assertionResults=[
                        dict(case, failureMessages=['Expected: "actual-fixture"\nReceived: "expected-fixture"'])
                    ],
                ),
                dict(suite, name="other.test.js"),
                dict(suite, status="passed"),
                dict(suite, assertionResults=[case, case]),
                dict(suite, assertionResults=[None]),
                dict(suite, assertionResults=[dict(case, fullName="other")]),
                dict(suite, assertionResults=[dict(case, failureMessages=["setup error"])]),
            ):
                self.assertFalse(contract._jest_fixture({"testResults": [bad]}, 1, root))

    def test_assertion_labels_are_unique_and_ignore_only_ansi_color(self):
        text = 'Expected: \x1b[32m"expected"\x1b[39m\r\nReceived: "actual"'
        self.assertTrue(contract._fixture_assertion(text))
        self.assertFalse(contract._fixture_assertion(text + '\nReceived: "other"'))
        self.assertFalse(contract._fixture_assertion('test source contains "actual" and "expected"'))
