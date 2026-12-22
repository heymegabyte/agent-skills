"""Exercise workflow boundaries with synthetic private paths and no live jobs."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

BIN = Path(__file__).resolve().parents[2] / "bin"
PRIVATE = "PRIVATE_FIXTURE"


class WorkflowCliTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix=PRIVATE)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.missing = self.root / PRIVATE

    def invoke(self, script, *args, workspace=None, data=b""):
        return subprocess.run(
            [sys.executable, "-B", BIN / script, "--workspace", workspace or self.root, *args],
            input=data,
            capture_output=True,
            timeout=10,
        )

    def rejected(self, result, status=2):
        self.assertEqual(result.returncode, status)
        self.assertEqual(result.stdout, b"")
        self.assertTrue(result.stderr)
        self.assertNotIn(PRIVATE.encode(), result.stderr)
        self.assertNotIn(b"Traceback", result.stderr)

    def test_workspace_errors_do_not_disclose_paths(self):
        for script, args in [
            ("context-evidence.py", ["--file", "input"]),
            ("context-graph-test-run.py", ["--broader-script", "verify"]),
            ("ruflo-task-start.py", ["--task-id", "test", "--node", "missing-test-node"]),
        ]:
            with self.subTest(script=script):
                self.rejected(self.invoke(script, *args, workspace=self.missing))
        self.assertFalse((self.root / ".ruflo").exists())

    def test_bad_artifacts_and_captured_files_are_rejected_before_dispatch(self):
        loop = self.root / "loop"
        loop.symlink_to(loop)
        for args in [
            ["--file", self.missing],
            ["--file", loop],
            ["--url", "https://example.org/", "--captured-file", self.missing],
            ["--url", "https://example.org:" + PRIVATE],
            ["--file", "missing", "--timeout", PRIVATE],
            ["--file", "missing", "--" + PRIVATE],
        ]:
            with self.subTest(args=args):
                self.rejected(self.invoke("context-evidence.py", *args))
        self.assertFalse((self.root / ".ruflo").exists())

    def test_repeated_selectors_and_abbreviations_cannot_choose_an_artifact(self):
        path = self.root / "sample.txt"
        path.write_text("sample")
        for args in [
            ["--file", self.missing, "--file", path],
            ["--workspace", self.root, "--file", path],
            ["--fi", path],
            ["--file", path, "--query", "   "],
        ]:
            with self.subTest(args=args):
                self.rejected(self.invoke("context-evidence.py", "--server", self.missing, *args))
        self.assertFalse((self.root / ".ruflo").exists())

    def test_package_and_journal_failures_remain_private(self):
        self.rejected(self.invoke("context-graph-test-run.py", "--broader-script", "verify"))
        (self.root / ".ruflo").write_text("occupied")
        result = self.invoke("workflow-fallback.py", "ruflo", "direct_agent_loop", "test")
        self.rejected(result, 1)
        self.assertIn(b"Fallback journal unavailable", result.stderr)

    def test_command_flags_and_repeated_queries_are_preserved(self):
        result = self.invoke(
            "context-evidence.py",
            "--server",
            self.missing,
            "--query",
            "first",
            "--query",
            "second",
            "--run",
            sys.executable,
            "-c",
            "import sys; print(' '.join(sys.argv[1:]))",
            "--workspace",
            "child",
            "--file",
            "value",
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--workspace child --file value", json.dumps(json.loads(result.stdout)))

    def test_journal_rejects_ambiguous_or_private_options(self):
        for args in [
            [PRIVATE],
            ["ruflo", "direct_agent_loop", "test", "--workspace", self.root],
            ["ruflo", "direct_agent_loop", "test", "--fil", PRIVATE],
        ]:
            self.rejected(self.invoke("workflow-fallback.py", *args))
        self.assertFalse((self.root / ".ruflo").exists())

    def test_invalid_package_and_revision_do_not_echo_the_workspace(self):
        for package in [PRIVATE, "[]", '{"scripts":{"verify":"exit 1"}}']:
            (self.root / "package.json").write_text(package)
            self.rejected(self.invoke("context-graph-test-run.py", "--broader-script", "verify", data=b"{}"))
