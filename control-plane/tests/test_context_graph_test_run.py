"""Check admissible test paths in a revision-bound test plan."""

import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

entrypoint = Path(__file__).resolve().parents[2] / "bin" / "context-graph-test-run.py"
with patch.object(sys, "path", [str(entrypoint.parent), *sys.path]):
    spec = importlib.util.spec_from_file_location("context_graph_test_run", entrypoint)
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)


class ContextGraphTestRunTests(unittest.TestCase):
    def test_inherited_git_coordinates_cannot_validate_a_foreign_commit(self):
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp).resolve() / "repo"
            other = workspace.parent / "other"
            heads = []
            for directory in (workspace, other):
                subprocess.run(["git", "init", "-q", directory], check=True)
                git = ["git", "-C", directory]
                subprocess.run(
                    [
                        *git,
                        "-c",
                        "user.name=Test",
                        "-c",
                        "user.email=test@example.invalid",
                        "commit",
                        "--allow-empty",
                        "-qm",
                        directory.name,
                    ],
                    check=True,
                )
                heads.append(subprocess.check_output([*git, "rev-parse", "HEAD"], text=True).strip())
            test = workspace / "valid.test.ts"
            test.touch()
            binding = {"worktreeRoot": str(workspace), "commit": heads[1]}
            payload = {"testPlan": {"worktree": binding, "directTests": [test.name]}}
            with patch.dict(os.environ, GIT_DIR=str(other / ".git"), GIT_WORK_TREE=str(other)):
                self.assertEqual(runner.select_tests(workspace, payload), [])
                binding["commit"] = heads[0]
                self.assertEqual(runner.select_tests(workspace, payload), [str(test)])
                self.assertEqual(os.environ["GIT_WORK_TREE"], str(other))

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
            (workspace / "alias.test.ts").symlink_to(workspace / "source.ts")
            plan = {
                "worktree": {"worktreeRoot": str(workspace), "commit": "head"},
                "directTests": ["valid.test.ts", "valid.test.ts"],
            }
            payload = {"testPlan": plan}
            with patch.object(runner.subprocess, "check_output", return_value="head"):
                self.assertEqual(runner.select_tests(workspace, payload), [str(test)])
                for invalid in (
                    "../outside.test.ts",
                    "source.ts",
                    "link.test.ts",
                    "alias.test.ts",
                    "missing.test.ts",
                    str(test),
                    None,
                    "valid.test.ts\n",
                    "a\0.test.ts",
                ):
                    with self.subTest(invalid=invalid):
                        plan["directTests"] = ["valid.test.ts", invalid]
                        self.assertEqual(runner.select_tests(workspace, payload), [])
            plan["directTests"] = ["valid.test.ts"]
            with patch.object(runner.subprocess, "check_output", return_value="different"):
                self.assertEqual(runner.select_tests(workspace, payload), [])

    def test_partial_plan_runs_only_the_broader_script_and_blank_script_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp).resolve()
            subprocess.run(["git", "init", "-q"], cwd=workspace, check=True)
            subprocess.run(
                [
                    "git",
                    "-c",
                    "user.name=Test",
                    "-c",
                    "user.email=test@example.org",
                    "-c",
                    "commit.gpgsign=false",
                    "commit",
                    "--allow-empty",
                    "-qm",
                    "fixture",
                ],
                cwd=workspace,
                check=True,
            )
            head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=workspace, text=True).strip()
            (workspace / "valid.test.mjs").write_text("import 'node:test';")
            evidence = json.dumps(
                {
                    "testPlan": {
                        "worktree": {"worktreeRoot": str(workspace), "commit": head},
                        "directTests": ["valid.test.mjs", "missing.test.mjs"],
                    }
                }
            )
            for script in ("node --version", "   "):
                (workspace / "package.json").write_text(json.dumps({"scripts": {"verify": script}}))
                result = subprocess.run(
                    [sys.executable, str(entrypoint), "--workspace", str(workspace), "--broader-script", "verify"],
                    input=evidence,
                    text=True,
                    capture_output=True,
                    timeout=30,
                    env={**os.environ, "TMPDIR": temp},
                )
                with self.subTest(script=script):
                    if not script.strip():
                        self.assertEqual(result.returncode, 2)
                        self.assertIn("broader npm script", result.stderr)
                        self.assertFalse(result.stdout)
                        continue
                    self.assertEqual(result.returncode, 0, result.stderr)
                    self.assertIn("broader_test_suite", result.stdout)
                    report = json.loads(result.stdout.splitlines()[-1])
                    self.assertEqual(report["statuses"], {"broader": 0})
                    self.assertTrue((Path(report["logs"]) / "broader.log").read_text().strip())
