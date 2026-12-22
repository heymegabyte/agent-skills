"""Verify native Codex observations and disposable graph cleanup."""

import json
import runpy
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch


def load_canary():
    source = Path(__file__).resolve().parents[1] / "context-scheduled-codex-canary.py"
    with patch.object(sys, "path", [str(source.parent), *sys.path]):
        return runpy.run_path(str(source))


class DisposableGraphCleanup(unittest.TestCase):
    def setUp(self):
        self.cleanup = load_canary()["cleanup_graph"]
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.run_id = "cbc2ebce-eec0-46f1-854d-3fa8ac61587d"
        self.outer_id = "example--fixture-123"
        self.checkout = self.root / "ai/worktrees/fixture" / self.outer_id
        self.name = "fleet_" + self.run_id.replace("-", "")
        self.plan = {"graphBinary": "/test/cbm"}
        self.report = {
            "gatewayRunId": self.run_id,
            "runId": self.outer_id,
            "project": "example/fixture",
            "status": "success",
            "runtimeExitCode": 0,
            "endedAt": "2026-12-02T12:00:00Z",
        }
        request = self.root / "ai/logs" / self.outer_id / "graph-request.json"
        request.parent.mkdir(parents=True)
        request.write_text(
            json.dumps({"runId": self.run_id, "repoId": "example/fixture", "checkout": str(self.checkout)})
        )
        request.chmod(0o600)
        self.rows = {self.name: str(self.checkout), "retained-checkpoint": "/production/worktree"}
        self.calls = []
        patcher = patch.dict(self.cleanup.__globals__, execute=self.cbm)
        patcher.start()
        self.addCleanup(patcher.stop)

    def cbm(self, binary, command, quiet, output, tool, flag, value):
        self.assertEqual((binary, command, quiet, output), ("/test/cbm", "cli", "--quiet", "--json"))
        self.calls.append(tool)
        if tool == "list_projects":
            self.assertEqual((flag, value), ("--format", "json"))
            return json.dumps(
                {
                    "structuredContent": {
                        "projects": [{"name": name, "root_path": path} for name, path in self.rows.items()]
                    }
                }
            ).encode()
        self.assertEqual((tool, flag, value), ("delete_project", "--project", self.name))
        del self.rows[value]
        return b'{"isError": false}'

    def test_terminal_success_and_idempotent_retry(self):
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), "removed")
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), "absent")
        self.assertEqual(self.rows, {"retained-checkpoint": "/production/worktree"})
        self.assertEqual(self.calls.count("delete_project"), 1)

    def test_terminal_failure_is_eligible(self):
        report = self.report | {"status": "failure", "runtimeExitCode": 1, "failureCategory": "completion-evidence"}
        self.assertEqual(self.cleanup(self.root, self.plan, report, True), "removed")

    def test_active_gateway_and_indeterminate_timeout_are_retained(self):
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, False), "retained-unproven")
        report = self.report | {"status": "failure", "failureCategory": "timeout"}
        self.assertEqual(self.cleanup(self.root, self.plan, report, True), "retained-unproven")
        home = self.root / "logs" / self.run_id / "home-active"
        home.mkdir(parents=True)
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), "retained-unproven")
        self.assertEqual(self.calls, [])

    def test_matching_name_with_foreign_path_is_retained(self):
        self.rows[self.name] = "/production/worktree"
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), "retained-mismatch")
        self.assertIn(self.name, self.rows)
        self.assertEqual(self.calls, ["list_projects"])

    def test_indeterminate_worker_preserves_index(self):
        uncertain = self.report | {"status": "failure", "workerOutcome": "indeterminate", "runtimeExitCode": 1}
        self.assertEqual(self.cleanup(self.root, self.plan, uncertain, True), "retained-unproven")
        self.assertEqual(self.calls, [])

    def test_malformed_listing_cannot_prove_absence(self):
        for projects in ({}, "", [None]):
            raw = json.dumps({"structuredContent": {"projects": projects}}).encode()
            with (
                patch.dict(self.cleanup.__globals__, execute=lambda *args, response=raw: response),
                self.assertRaises(ValueError),
            ):
                self.cleanup(self.root, self.plan, self.report, True)


class NativeObservation(unittest.TestCase):
    def setUp(self):
        self.source = load_canary()
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.run_id = "cbc2ebce-eec0-46f1-854d-3fa8ac61587d"
        self.stop = threading.Event()
        self.stop.set()
        self.symbol = "scheduledCodexMarker123"
        self.marker = "concealed-rtk-test"
        self.digest = "d" * 64
        self.key = "1234567890abcdef"
        self.calls = [
            ("query_checkpoint_graph", self.symbol),
            ("ctx_stats", "Ready"),
            ("rtk rg -nH -- RTK context-fixture.txt", "rtk recall " + self.key),
            ("rtk recall --full " + self.key + " | sha256sum", self.digest),
            ("rtk recall " + self.key + " --grep concealed-rtk-", self.marker),
        ]

    def trace(self, name, calls, run=None):
        path = self.root / (run or self.run_id) / "home-test/.codex/sessions/2026/01/01" / (name + ".jsonl")
        path.parent.mkdir(parents=True, exist_ok=True)
        rows = []
        for index, (command, output) in enumerate(calls):
            key = str(index)
            rows.extend(
                [
                    {"type": "function_call", "call_id": key, "arguments": command},
                    {"type": "function_call_output", "call_id": key, "output": output},
                ]
            )
        path.write_text("".join(json.dumps({"payload": row}) + "\n" for row in rows))
        return path

    def observed(self):
        state = {}
        self.source["observe_native"](self.root, self.stop, state, self.symbol, self.marker, self.digest)
        return state.get(self.run_id, {})

    def test_one_trace_and_matching_hash(self):
        self.trace("valid", self.calls)
        self.assertEqual(
            self.observed(), dict.fromkeys(("graph", "context", "preview", "fullRecall", "diagnostic"), True)
        )

    def test_no_session_or_run_merging(self):
        self.trace("one", self.calls[:3])
        self.trace("two", self.calls[3:])
        self.trace("all", self.calls, "acb2ebce-eec0-46f1-854d-3fa8ac61587d")
        self.assertFalse(self.observed() and all(self.observed().values()))

    def test_reject_wrong_hash_and_error_results(self):
        for index in range(5):
            with self.subTest(index=index):
                calls = self.calls.copy()
                command, output = calls[index]
                calls[index] = (
                    (command.replace(self.key, "a" * 16), output)
                    if index >= 3
                    else (command, {"isError": True, "content": output})
                )
                self.trace("invalid", calls)
                self.assertFalse(self.observed() and all(self.observed().values()))

    def test_report_requires_all_four_passes(self):
        tests = [
            {"command": name, "status": "passed", "evidence": value}
            for name, value in [
                ("graph", self.symbol),
                ("context", "Ready"),
                ("preview", "hint"),
                ("recall", self.marker + " " + self.digest),
            ]
        ]
        report = {"completionState": "complete", "tests": tests}
        validate = self.source["validate_canary_report"]
        validate(report, self.symbol, self.marker, self.digest)
        for invalid in [
            report | {"completionState": "in_progress"},
            report | {"tests": [tests[0] | {"exit_code": False}, *tests[1:]]},
            report | {"tests": [tests[0] | {"evidence": self.symbol + "Other"}, *tests[1:]]},
            report | {"tests": tests[:3]},
            report | {"tests": [*tests[:3], tests[0]]},
            report | {"tests": [tests[0] | {"status": "skipped"}, *tests[1:]]},
        ]:
            with self.assertRaises(ValueError):
                validate(invalid, self.symbol, self.marker, self.digest)

    def test_malformed_rows_and_duplicate_preview_cannot_qualify(self):
        path = self.trace("session", self.calls)
        path.write_bytes(b'null\n{"payload":[]}\n{bad\n' + path.read_bytes())
        self.assertTrue(all(self.observed().values()))
        self.trace("session", [*self.calls, self.calls[2]])
        self.assertFalse(self.observed() and all(self.observed().values()))

    def test_final_poll_replaces_stale_success_with_latest_snapshot(self):
        path = self.trace("changing", self.calls)

        class Stop:
            final = False

            def is_set(self):
                return self.final

            def wait(inner, delay):
                path.write_text("")
                inner.final = True

        state = {}
        self.source["observe_native"](self.root, Stop(), state, self.symbol, self.marker, self.digest)
        self.assertFalse(all(state[self.run_id].values()))

    def test_private_config_rejects_non_objects_links_shared_files_and_oversize(self):
        config = self.root / "fixture.json"
        config.write_text("{}")
        config.chmod(0o600)
        read = self.source["private_config"]
        self.assertEqual(read(config), {})
        link = self.root / "link"
        link.symlink_to(config)
        with self.assertRaises(OSError):
            read(link)
        config.chmod(0o644)
        with self.assertRaises(ValueError):
            read(config)
        config.chmod(0o600)
        for text in ("[]", "{}" + " " * 16383):
            config.write_text(text)
            with self.assertRaises(ValueError):
                read(config)

    def test_named_function_calls_and_failed_output(self):
        path = self.trace("session", self.calls)
        lines = [json.loads(line) for line in path.read_text().splitlines()]
        for row in (lines[0], lines[2]):
            payload = row["payload"]
            payload["name"] = payload.pop("arguments")
            payload["arguments"] = "{}"
        path.write_text("".join(json.dumps(row) + "\n" for row in lines))
        self.assertEqual(sum(self.observed().values()), 5)
        lines[7]["payload"]["output"] = "Process exited with code 1\n" + self.digest
        path.write_text("".join(json.dumps(row) + "\n" for row in lines))
        self.assertFalse(self.observed()["fullRecall"])

    def test_negative_readiness_and_digest_prefix_do_not_qualify(self):
        for index, value in [(1, "Not Ready"), (3, self.digest + "a")]:
            calls = self.calls.copy()
            calls[index] = (calls[index][0], value)
            self.trace("negative", calls)
            self.assertFalse(all(self.observed().values()))

    def test_reused_call_and_output_ids_invalidate_a_session(self):
        for index in (0, 1):
            with self.subTest(index=index):
                path = self.trace("session", self.calls)
                rows = path.read_bytes().splitlines(keepends=True)
                path.write_bytes(b"".join([*rows, rows[index]]))
                self.assertFalse(all(self.observed().values()))

    def test_native_status_must_agree_with_success_text(self):
        for index in range(10):
            for status in ("failed", "incomplete", "completed"):
                with self.subTest(index=index, status=status):
                    path = self.trace("session", self.calls)
                    rows = [json.loads(line) for line in path.read_text().splitlines()]
                    rows[index]["payload"]["status"] = status
                    path.write_text("".join(json.dumps(row) + "\n" for row in rows))
                    self.assertEqual(all(self.observed().values()), status == "completed")

    def test_structured_failures_and_partial_identifiers_do_not_qualify(self):
        for index, value in [
            (0, self.symbol + "Other"),
            (1, "AlreadyReady"),
            (1, {"status": "failed", "content": "Ready"}),
            (1, {"isError": "false", "content": "Ready"}),
            (1, json.dumps({"exit_code": 1, "stdout": "Ready"})),
            (3, {"exit_code": False, "stdout": self.digest}),
            (3, "Process exited with code -9\n" + self.digest),
            (4, self.marker + "-extra"),
        ]:
            with self.subTest(index=index, value=value):
                calls = self.calls.copy()
                calls[index] = (calls[index][0], value)
                self.trace("session", calls)
                self.assertFalse(all(self.observed().values()))

    def test_controlled_output_variants_and_diagnostic_recall(self):
        calls = self.calls.copy()
        calls[1] = ("ctx_stats", "[context-mode] Ready")
        calls[3] = ('"$HOME/.local/bin/rtk" recall --full ' + self.key + " | sha256sum", self.digest)
        self.trace("session", calls)
        self.assertTrue(all(self.observed().values()))
        calls[3] = ("rtk recall --full aaaaaaaaaaaaaaaa # " + self.key, self.digest)
        self.trace("session", calls)
        self.assertFalse(self.observed()["fullRecall"])

    def test_json_commands_match_the_actual_recall_arguments(self):
        calls = self.calls.copy()
        calls[3] = (json.dumps({"cmd": "set -o pipefail; rtk recall " + self.key + " --full | sha256sum"}), self.digest)
        calls[4] = (json.dumps({"cmd": "rtk recall --grep 'concealed-rtk-' " + self.key}), self.marker)
        self.trace("session", calls)
        self.assertTrue(all(self.observed().values()))
