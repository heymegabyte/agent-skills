"""Check the RTK verifier using synthetic CLI responses and disposable Git repositories."""

from contextlib import redirect_stderr
import importlib.util
import io
import json
import os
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


class Contracts(unittest.TestCase):
    def test_foreign_checkout_environment_cannot_redirect_fixture_writes(self):
        for name in ("conflict", "status"):
            with self.subTest(name=name), TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                foreign = root / "foreign"
                foreign.mkdir()
                launcher = root / "rtk"
                launcher.write_text('#!/bin/sh\nexec "$@"\n')
                launcher.chmod(0o700)
                # Both locations are temporary, even if fixture isolation fails.
                with patch.dict(os.environ, GIT_DIR=str(foreign / ".git"),
                                GIT_WORK_TREE=str(foreign), GIT_INDEX_FILE=str(foreign / "index")):
                    try:
                        if name == "conflict":
                            report = contract.probe_git_conflict(launcher, root)
                        else:
                            with patch.object(contract, "present", side_effect=lambda cmd, raw, **kw: (raw, "unchanged")):
                                report = contract.probe_git_status_clean_phrase(launcher, root, "1.3.0")
                    finally:
                        self.assertEqual(list(foreign.iterdir()), [])
                self.assertTrue(report["passed"])

    def test_branch_inventory_requires_both_local_branches(self):
        for drop in (False, True):
            with self.subTest(drop=drop), TemporaryDirectory() as tmp:
                root = Path(tmp)
                launcher = root / "rtk"
                launcher.write_text('#!/bin/sh\n"$@" | sed ' + (
                    "'/local-side/d; /remotes.*HEAD/d'" if drop else "'/remotes.*HEAD/d'") + '\n')
                launcher.chmod(0o700)
                self.assertEqual(contract.probe_git_branch_inventory(launcher, root, "1.3.0")["passed"], not drop)

    def test_accounting_requires_an_integer_in_all_lanes(self):
        def invoke(args, **kwargs):
            Path(kwargs["env"]["RTK_DB_PATH"]).touch()
            return subprocess.CompletedProcess(args, 0, payload, b"")

        for payload, expected in (
            (b'{"summary":{"total_commands":1}}', True),
            (b'{"summary":{"total_commands":true}}', False),
            (b'{"summary":{"total_commands":1.0}}', False),
            (b'{"summary":{"total_commands":2,"total_commands":1}}', False),
            (b'{"summary":null}', False),
            (b'[]', False),
        ):
            with self.subTest(payload=payload), TemporaryDirectory() as tmp, \
                    patch.object(subprocess, "run", side_effect=invoke):
                report = contract.probe_accounting("rtk", Path(tmp))
                self.assertEqual(report["verified"], 30 if expected else 0)
                self.assertEqual(report["passed"], expected)

    def test_duplicate_and_non_json_report_fields(self):
        for raw in (b'{"success":false,"success":true}', b'{"nested":{"count":2,"count":1}}',
                    b'{"value":NaN}', b'{"value":Infinity}', b'{"value":1e999}', b'[' * 5000):
            with self.subTest(payload=raw[:48]):
                self.assertEqual(contract._report_object(raw), {})
        fixture = Path("/test/fixture.js")
        self.assertFalse(contract._eslint_warning(
            b'[{"filePath":"/test/fixture.js","warningCount":2,"warningCount":1,'
            b'"errorCount":0,"fatalErrorCount":0,"messages":[{"severity":1,"ruleId":"no-unused-vars"}]}]',
            fixture))

    def test_invalid_arguments_fail_before_any_executable_lookup(self):
        options = ["--rtk", "--tsc", "--pnpm", "--mise", "--jest", "--playwright", "--eslint", "--rg"]
        for option, value in [(flag, "" if flag != "--rg" else " ") for flag in options] + [
            ("--expected-version", ""), ("--expected-version", "1.3.bad"), ("--expect", "1.3.0")
        ]:
            with self.subTest(option=option, value=value), patch.object(sys, "argv", ["probe", option, value]), \
                    patch.object(contract.shutil, "which", return_value=None) as lookup, redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit) as error:
                    contract.main()
                self.assertEqual(error.exception.code, 2)
                lookup.assert_not_called()

    def test_antigravity_requires_boolean_enabled_and_valid_hook_json(self):
        def run(args, cwd, **kwargs):
            path = cwd / ".gemini/config/plugins/rtk/hooks.json"
            path.parent.mkdir(parents=True)
            hooks = {"rtk-rewrite": {"enabled": enabled, "PreToolUse": [{
                "matcher": "run_command",
                "hooks": [{"type": "command", "command": "rtk hook antigravity", "timeout": 10}],
            }]}}
            path.write_text(json.dumps(hooks) if enabled is not None else "{")
            return subprocess.CompletedProcess(args, 0)

        for enabled in (True, 1, False, None):
            with self.subTest(enabled=enabled), TemporaryDirectory() as tmp, \
                    patch.object(subprocess, "run", side_effect=run):
                report = contract.probe_antigravity_init("rtk", Path(tmp))
                self.assertEqual(report["passed"], enabled is True)

    def test_codex_registration_requires_real_command_and_repeatable_setup(self):
        def run(args, env, **kwargs):
            profile = Path(env["CODEX_HOME"])
            path = profile / "hooks.json"
            registry = json.loads(path.read_text()) if path.exists() else {}
            registry.setdefault("hooks", {})["PreToolUse"] = [
                {"matcher": "Bash", "hooks": [{"type": "command", "command": command}]}]
            path.write_text(json.dumps(registry))
            (profile / "RTK.md").write_text("fixture")
            return subprocess.CompletedProcess(args, 0)

        for command, expected in (("rtk hook codex", True), ("echo rtk", False),
                                  ("rtk hook other", False), (None, False)):
            with self.subTest(command=command), TemporaryDirectory() as tmp, \
                    patch.object(subprocess, "run", side_effect=run):
                report = contract.probe_codex_init("rtk", Path(tmp))
                self.assertEqual(len(report["attempts"]), 2)
                self.assertEqual(report["passed"], expected)

    def test_nested_json_counters_do_not_coerce_boolean_values(self):
        expected = {"summary": {"total": 1, "complete": False}}
        self.assertTrue(contract._matches_report({"summary": {"complete": False, "total": 1}}, expected))
        for actual in ({"total": True, "complete": False}, {"total": 1, "complete": 0},
                       {"total": 1.0, "complete": False}):
            with self.subTest(actual=actual):
                self.assertFalse(contract._matches_report({"summary": actual}, expected))
