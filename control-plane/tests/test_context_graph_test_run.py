"""Check admissible test paths in a revision-bound test plan."""

import importlib.util
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch


entrypoint = Path(__file__).resolve().parents[2] / "bin" / "context-graph-test-run.py"
with patch.object(sys, 'path', [str(entrypoint.parent), *sys.path]):
    spec = importlib.util.spec_from_file_location("context_graph_test_run", entrypoint)
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)


class ContextGraphTestRunTests(unittest.TestCase):
    def test_only_matching_revision_and_contained_test_files_are_selected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            workspace = (root / "repo").resolve()
            workspace.mkdir()
            test = workspace / "valid.test.ts"
            test.touch()
            (workspace / "source.ts").touch()
            outside = root / "outside.test.ts"
            outside.touch()
            (workspace / "link.test.ts").symlink_to(outside)
            payload = {"testPlan": {"worktree": {"worktreeRoot": str(workspace), "commit": "head"},
                        "directTests": ["valid.test.ts", "../outside.test.ts", "source.ts", "link.test.ts"]}}
            with patch.object(runner.subprocess, "check_output", return_value="head"):
                self.assertEqual(runner.select_tests(workspace, payload), [str(test)])
            with patch.object(runner.subprocess, "check_output", return_value="different"):
                self.assertEqual(runner.select_tests(workspace, payload), [])
