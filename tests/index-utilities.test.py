"""Exercise the public commands with a disposable index and local tool doubles."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

BIN = Path(__file__).resolve().parents[1] / "bin"


class IndexTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.tools = self.root / "fake tools"
        self.tools.mkdir()
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env.update(
            GIT_CONFIG_NOSYSTEM="1",
            GIT_CONFIG_GLOBAL=os.devnull,
            PATH=str(self.tools) + os.pathsep + os.environ["PATH"],
            LOG=str(self.root / "observations"),
        )
        self.git("init", "-q")
        self.tool("ruff", 'cat >> "$LOG"; exit 1')
        self.tool("detect-secrets", 'printf "%s\\n" "$*" >> "$LOG"; printf "%s" "$REPORT"')
        self.tool("pip3", "exit 98")

    def tool(self, name, body):
        path = self.tools / name
        path.write_text("#!/bin/sh\n" + body + "\n")
        path.chmod(0o700)

    def git(self, *args):
        return subprocess.check_output(
            ["git", "-c", "user.name=Test", "-c", "user.email=test@example.org", *args], cwd=self.root, env=self.env
        )

    def stage(self, name, data):
        path = self.root / name
        path.write_bytes(data)
        self.git("add", "--", name)
        return path

    def check(self, tool="secret-scan", **extra):
        return subprocess.run(
            [BIN / ("emdash-" + tool)],
            cwd=self.root,
            env={**self.env, **extra},
            stdin=subprocess.DEVNULL,
            capture_output=True,
            timeout=15,
        )

    def test_partial_staging_and_odd_names(self):
        path = self.stage("- odd\n*.py", b"staged only\n")
        path.write_bytes(b"working only\n")
        before = self.git("write-tree")
        result = self.check("quick-lint")
        self.assertEqual(result.returncode, 1, result)
        self.assertEqual(Path(self.env["LOG"]).read_bytes(), b"staged only\n")
        self.assertEqual(path.read_bytes(), b"working only\n")
        self.assertEqual(self.git("write-tree"), before)

    def test_deleted_links_and_empty_selection(self):
        self.assertEqual(self.check().returncode, 0)
        path = self.stage("old.py", b"old")
        self.git("commit", "-qm", "initial")
        path.unlink()
        (self.root / "linked.py").symlink_to(self.tools / "ruff")
        self.git("add", "-u")
        self.git("add", "linked.py")
        for tool in ["quick-lint", "secret-scan"]:
            self.assertEqual(self.check(tool).returncode, 0)
        self.assertFalse(Path(self.env["LOG"]).exists())

    def test_secret_findings_and_tool_failure(self):
        self.stage("staged.txt", b"example")
        finding = {"type": "private raw text", "line_number": 7, "hashed_secret": "sensitive"}
        result = self.check(REPORT=json.dumps({"results": {"staged.txt": [finding]}}))
        self.assertEqual(result.returncode, 1)
        self.assertNotIn(b"private raw text", result.stdout + result.stderr)
        self.assertNotIn(b"sensitive", result.stdout + result.stderr)
        self.assertIn("--no-verify", Path(self.env["LOG"]).read_text())
        for bad in ["{}", "oops", '{"results":[]}', '{"results":{"path":"text"}}']:
            self.assertEqual(self.check(REPORT=bad).returncode, 2)
        self.tool("detect-secrets", """echo private >&2; echo '{"results":{}}'; exit 7""")
        result = self.check()
        self.assertEqual(result.returncode, 2)
        self.assertNotIn(b"private", result.stdout + result.stderr)

    def test_secret_scan_reads_only_index_and_cleans_up(self):
        path = self.stage("file with space.txt", b"stage-me")
        path.write_bytes(b"not-this")
        self.tool(
            "detect-secrets",
            """pwd > "$LOG"
test "$(cat 'file with space.txt')" = stage-me || exit 9
printf '%s' '{"results":{}}'""",
        )
        result = self.check()
        self.assertEqual(result.returncode, 0, result)
        self.assertFalse(Path(Path(self.env["LOG"]).read_text().strip()).exists())
        self.assertEqual(path.read_bytes(), b"not-this")

    def test_index_drift_and_tool_error(self):
        self.stage("example.py", b"initial")
        self.tool("ruff", "cat >/dev/null; printf changed > example.py; git add example.py")
        self.assertEqual(self.check("quick-lint").returncode, 2)
        self.tool("ruff", "exit 2")
        self.assertEqual(self.check("quick-lint").returncode, 2)

    def test_duplicate_results_cannot_shadow_a_finding(self):
        self.stage("example", b"public")
        result = self.check(REPORT='{"results":{"file":[{}]},"results":{}}')
        self.assertEqual(result.returncode, 2)

    def test_subdirectory_checks_the_entire_index(self):
        self.stage("first.py", b"first")
        (self.root / "nested").mkdir()
        self.stage("nested/second.py", b"second")
        self.tool("ruff", 'cat >> "$LOG"')
        result = subprocess.run(
            [BIN / "emdash-quick-lint"], cwd=self.root / "nested", env=self.env, capture_output=True, timeout=15
        )
        self.assertEqual(result.returncode, 0, result)
        self.assertEqual(Path(self.env["LOG"]).read_bytes(), b"firstsecond")

    def test_outside_git(self):
        folder = self.root / "other"
        folder.mkdir()
        for tool in ["secret-scan", "quick-lint"]:
            result = self.check(tool, GIT_DIR=str(folder))
            self.assertNotEqual(result.returncode, 0)


if __name__ == "__main__":
    unittest.main()
