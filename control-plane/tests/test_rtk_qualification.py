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


class Qualification(unittest.TestCase):
    def eslint(self, transform):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            report = {
                "filePath": str((root / "eslint/fixture.js").resolve()),
                "errorCount": 0, "fatalErrorCount": 0, "warningCount": 1,
                "messages": [{"ruleId": "no-unused-vars", "severity": 1}],
            }
            payload = transform(report)
            if not isinstance(payload, bytes):
                payload = json.dumps(payload).encode()
            output = b"fixture.js  1:7  warning  unused  no-unused-vars"
            results = [
                subprocess.CompletedProcess([], 0, output, b""),
                subprocess.CompletedProcess([], 1, output, b"maximum: 0"),
                subprocess.CompletedProcess([], 0, payload, b""),
            ]
            with patch.object(subprocess, "run", side_effect=results), \
                    patch.dict("os.environ", RTK_DISABLED="0"):
                return contract.probe_eslint("rtk", root, "eslint")

    def test_eslint_single_warning(self):
        self.assertTrue(self.eslint(lambda row: [row])["passed"])

    def test_invalid_lint_reports_preserve_other_scenarios(self):
        for transform in (
            lambda row: b'["no-unused-vars"',
            lambda row: row,
            lambda row: [row, row],
            lambda row: [dict(row, messages=[None], source="no-unused-vars")],
            lambda row: [dict(row, messages=[dict(row["messages"][0], severity=True)])],
            lambda row: [dict(row, messages=row["messages"] * 2)],
            lambda row: [dict(row, filePath="/other/fixture.js")],
            lambda row: [dict(row, warningCount=True)],
            lambda row: [dict(row, errorCount=1)],
            lambda row: [dict(row, fatalErrorCount=1)],
        ):
            with self.subTest(line=transform.__code__.co_firstlineno):
                report = self.eslint(transform)
                self.assertFalse(report["passed"])
                self.assertEqual([r["passed"] for r in report["runs"]], [True, True, False])

    def typecheck(self, filename="fixture.ts", emit=False, disabled=False, pnpm=None, unexpected=False):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)

            def run(argv, cwd, **kwargs):
                if not (cwd / "fixture.ts").exists():
                    cwd = cwd / "packages/unicode-é"
                if emit:
                    (cwd / "fixture.js").write_text("export const value = 42;")
                if "42" in (cwd / "fixture.ts").read_text():
                    return subprocess.CompletedProcess(argv, 1, f"{filename}(1,14): error TS2322: mismatch".encode())
                output = b"> verify\n> tsc --noEmit\n" if "verify" in argv else b""
                if unexpected:
                    output += b"error TS1234: unexpected"
                return subprocess.CompletedProcess(argv, 0, output)

            with patch.object(subprocess, "run", side_effect=run), \
                    patch.dict("os.environ", RTK_DISABLED="1" if disabled else "0"):
                return contract.probe_typecheck("rtk", root, "tsc", pnpm)

    def test_typecheck_pass_and_failure(self):
        self.assertTrue(self.typecheck()["passed"])
        workspace = self.typecheck(pnpm="pnpm")
        self.assertEqual(len(workspace["runs"]), 6)
        self.assertTrue(workspace["passed"])

    def test_typecheck_invalid_evidence(self):
        for kwargs in (dict(filename="other-fixture.ts"), dict(emit=True), dict(disabled=True), dict(unexpected=True)):
            with self.subTest(**kwargs):
                self.assertFalse(self.typecheck(**kwargs)["passed"])
