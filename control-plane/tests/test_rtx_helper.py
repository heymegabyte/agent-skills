"""Check RTX helper bounds, deterministic ranking, and classifier output validation."""

import importlib.util
import subprocess
from pathlib import Path
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "rtx_helper", Path(__file__).resolve().parents[2] / "bin" / "rtx-helper.py",
)
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)


class RtxHelperTests(unittest.TestCase):
    def test_frontier_work_returns_to_caller_before_any_rtx_activity(self):
        with patch.object(
            helper.sys, "argv", ["rtx-helper.py", "classify", "--work-class", "frontier-required"],
        ), patch.object(helper, "print", create=True) as output, patch.object(
            helper.subprocess, "run",
        ) as run, patch.object(helper.sys, "stdin", None):
            self.assertEqual(helper.main(), 76)
            output.assert_called_once_with('{"route": "frontier-required"}')
            run.assert_not_called()

    def test_embedding_ranking_breaks_ties_in_input_order(self):
        results = helper.ranking([[1, 0], [1, 0], [0, 1], [2, 0]])
        self.assertEqual([item["index"] for item in results], [0, 2, 1])
        self.assertEqual([item["score"] for item in results], [1, 1, 0])

    def test_preparation_rejects_oversized_input_and_duplicate_labels(self):
        with self.assertRaises(ValueError):
            helper.prepare("embed", {"text": "x" * 2001})
        with self.assertRaises(ValueError):
            helper.prepare("classify", {"text": "fixture", "labels": ["same", "same"]})

    def test_request_checks_admission_before_sending_private_input(self):
        with patch.object(
            helper.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, b"{}"),
        ) as run:
            helper.request("fixture", "chat", {"text": "synthetic private payload"})
        arguments = run.call_args.args[0]
        command = arguments[-1]
        self.assertLess(command.index("flock"), command.index("nvidia-smi"))
        self.assertLess(command.index("-ge 7168"), command.index("http://"))
        self.assertNotIn("synthetic private payload", command)
        self.assertIn(b"synthetic private payload", run.call_args.kwargs["input"])

    def test_classifier_rejects_labels_outside_the_given_enum(self):
        data = {"text": "fixture", "labels": ["first", "second"]}
        with patch.object(helper, "request", return_value={"message": {"content": '{"label":"third"}'}}):
            with self.assertRaises(ValueError):
                helper.classify("fixture", data)
