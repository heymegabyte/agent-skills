"""Verify the fallback publisher at its command-line entry point."""

import json
import os
import shutil
import socket
import subprocess
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

SCRIPT = Path(__file__).resolve().parents[2] / "bin" / "workflow-fallback.py"


class WorkflowFallbackTests(unittest.TestCase):
    def invoke(self, workspace, tier, reason):
        return subprocess.run(
            [sys.executable, str(SCRIPT), "ruflo", tier, reason, "--workspace", workspace],
            capture_output=True,
            text=True,
        )

    def test_concurrent_publication(self):
        with TemporaryDirectory() as workspace, ThreadPoolExecutor(8) as workers:
            results = list(
                workers.map(
                    lambda i: self.invoke(workspace, "direct_agent_loop", f"fixture {i}"),
                    range(32),
                )
            )
            self.assertTrue(all(result.returncode == 0 for result in results))
            journal = Path(workspace) / ".ruflo" / "fallbacks.jsonl"
            events = [json.loads(line) for line in journal.read_text().splitlines()]
            self.assertEqual(len(events), 32)
            self.assertEqual(
                {result.stdout.strip() for result in results},
                {event["banner"] for event in events},
            )
            self.assertEqual(journal.stat().st_mode & 0o777, 0o600)

    def test_invalid_tier_and_unwritable_journal_do_not_publish(self):
        with TemporaryDirectory() as workspace:
            result = self.invoke(workspace, "rg_or_cognee", "fixture")
            self.assertEqual(result.returncode, 2)
            journal = Path(workspace) / ".ruflo" / "fallbacks.jsonl"
            self.assertFalse(journal.exists())
            journal.parent.mkdir()
            journal.symlink_to("/dev/null")
            result = self.invoke(workspace, "direct_agent_loop", "fixture")
            self.assertEqual(result.returncode, 1)
            self.assertEqual(result.stdout, "")
            self.assertIn("Fallback journal unavailable", result.stderr)

    def test_workflow_consumers_publish_one_matching_banner_per_layer(self):
        with TemporaryDirectory(prefix="workflow-consumers-") as temporary:
            workspace = Path(temporary).resolve()
            env = dict(os.environ)
            journal = workspace / ".ruflo" / "fallbacks.jsonl"
            (workspace / ".gitignore").write_text(".ruflo/fallbacks.jsonl\n")
            (workspace / "module.py").write_text("def sample():\n    return 1\n")
            (workspace / "evidence.log").write_text("fixture evidence\n")
            (workspace / "package.json").write_text('{"scripts":{"verify":"node --version"}}')
            mocked = workspace / "mocked-bin"
            mocked.mkdir()
            (mocked / "ssh").write_text("#!/bin/sh\nexit 255\n")
            (mocked / "ssh").chmod(0o700)
            env["PATH"] = f"{mocked}{os.pathsep}{env['PATH']}"

            def git(*args):
                return subprocess.check_output(["git", *args], cwd=workspace, env=env)

            git("init", "-q")
            git("add", ".")
            git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
            commit = git("rev-parse", "HEAD").decode().strip()
            with socket.socket() as blocked:
                blocked.bind(("127.0.0.1", 0))
                port = str(blocked.getsockname()[1])
                cases = [
                    (
                        "ruflo",
                        "direct_agent_loop",
                        "ruflo-task-start.py",
                        "",
                        0,
                        ["--task-id", "fixture", "--ruflo-entry", "unavailable.mjs"],
                    ),
                    (
                        "serena",
                        "codebase_memory_or_rg",
                        "serena-task-rename.py",
                        "",
                        75,
                        [
                            "--base",
                            commit,
                            "--path",
                            "module.py",
                            "--owned-path",
                            "module.py",
                            "--symbol",
                            "sample",
                            "--new-name",
                            "renamed",
                            "--uvx",
                            str(workspace / "unavailable-uvx"),
                            "--check",
                            sys.executable,
                            "-V",
                        ],
                    ),
                    (
                        "codebase_memory",
                        "broader_test_suite",
                        "context-graph-test-run.py",
                        "{}",
                        0,
                        ["--broader-script", "verify"],
                    ),
                    (
                        "context_mode",
                        "bounded_read",
                        "context-evidence.py",
                        "",
                        0,
                        ["--server", "unavailable.mjs", "--file", "evidence.log"],
                    ),
                    (
                        "cognee",
                        "xerj_or_local_docs",
                        "cognee-memory.py",
                        "fixture",
                        75,
                        ["recall", "--store", str(workspace / "unavailable-store"), "--dataset", "fixture"],
                    ),
                    (
                        "xerj",
                        "rg_or_cognee",
                        "xerj-query.py",
                        '{"query":"fixture"}',
                        75,
                        ["keyword", "--scope", "fixture", "--port", port],
                    ),
                    (
                        "rtx",
                        "cloud_llm",
                        "rtx-task-route.py",
                        "",
                        0,
                        ["--host", "omen.megabyte.space", "--model", "fixture", "--fallback", "cloud_llm"],
                    ),
                ]
                for position, (service, tier, entry, stdin, status, args) in enumerate(cases, 1):
                    with self.subTest(service=service):
                        result = subprocess.run(
                            [
                                sys.executable,
                                SCRIPT.with_name(entry),
                                "--workspace",
                                str(workspace),
                                *args,
                            ],
                            input=stdin,
                            cwd=workspace,
                            env=env,
                            text=True,
                            capture_output=True,
                            timeout=90,
                        )
                        if service == "codebase_memory" and result.returncode == 0:
                            receipt = json.loads(result.stdout.splitlines()[-1])
                            self.addCleanup(shutil.rmtree, receipt["logs"])
                        self.assertEqual(result.returncode, status, result.stderr or result.stdout)
                        rows = [json.loads(line) for line in journal.read_text().splitlines()]
                        self.assertEqual(len(rows), position)
                        row = rows[-1]
                        self.assertEqual((row["service"], row["next_tier"]), (service, tier))
                        rendered = [
                            line
                            for stream in (result.stdout, result.stderr)
                            for line in stream.splitlines()
                            if line.startswith("[FALLBACK:")
                        ]
                        self.assertEqual(rendered, [row["banner"]])
                        print(rendered[0], flush=True)

    def test_unsafe_journal_cannot_publish_or_modify_other_files(self):
        for case in ("hardlink", "partial", "invalid"):
            with self.subTest(case=case), TemporaryDirectory() as root:
                journal = Path(root) / ".ruflo" / "fallbacks.jsonl"
                journal.parent.mkdir(mode=0o700)
                original = {"hardlink": b"", "partial": b'{"reason":', "invalid": b"bad\n"}[case]
                journal.write_bytes(original)
                journal.chmod(0o600)
                if case == "hardlink":
                    os.link(journal, Path(root) / "other")
                result = self.invoke(root, "direct_agent_loop", "fixture")
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, "")
                self.assertEqual(journal.read_bytes(), original)

    def test_tail_validation_is_bounded_and_accepts_long_histories(self):
        with TemporaryDirectory() as root:
            journal = Path(root) / ".ruflo" / "fallbacks.jsonl"
            journal.parent.mkdir(mode=0o700)
            original = b'{"banner":"old"}\n' * 5000
            journal.write_bytes(original)
            journal.chmod(0o600)
            result = self.invoke(root, "direct_agent_loop", "fixture")
            self.assertEqual(result.returncode, 0)
            self.assertTrue(journal.read_bytes().startswith(original))
            self.assertEqual(json.loads(journal.read_bytes()[len(original) :])["banner"], result.stdout.strip())
            oversized = b'{"banner":"' + b"x" * 65536 + b'"}\n'
            journal.write_bytes(oversized)
            result = self.invoke(root, "direct_agent_loop", "fixture")
            self.assertEqual(result.returncode, 1)
            self.assertEqual(journal.read_bytes(), oversized)

    def test_directory_is_locked_before_first_journal_open(self):
        import fcntl
        import runpy
        from unittest.mock import patch

        publish = runpy.run_path(str(SCRIPT))["append_event"]
        real_open = os.open
        with TemporaryDirectory() as root:
            directory = Path(root) / ".ruflo"
            directory.mkdir(mode=0o700)
            probe = real_open(directory, os.O_RDONLY | os.O_DIRECTORY)
            try:
                checked = []

                def inspect(path, *args, **kwargs):
                    if path == "fallbacks.jsonl":
                        with self.assertRaises(BlockingIOError):
                            fcntl.flock(probe, fcntl.LOCK_EX | fcntl.LOCK_NB)
                        checked.append(path)
                    return real_open(path, *args, **kwargs)

                with patch.object(os, "open", side_effect=inspect):
                    publish(Path(root), b'{"banner":"fixture"}\n')
                self.assertEqual(checked, ["fallbacks.jsonl"])
                fcntl.flock(probe, fcntl.LOCK_EX | fcntl.LOCK_NB)
            finally:
                os.close(probe)

    def test_reject_ambiguous_and_nonstandard_tail_without_publishing(self):
        cases = [
            b'{"banner":"private-marker","banner":"other"}',
            rb'{"banner":"private-marker","extra":{"x":1,"\u0078":2}}',
            *(
                b'{"banner":"private-marker","data":[' + value + b"]}"
                for value in (b"NaN", b"Infinity", b"-Infinity", b"1e999", b"-1e999")
            ),
        ]
        with TemporaryDirectory() as root:
            journal = Path(root) / ".ruflo" / "fallbacks.jsonl"
            journal.parent.mkdir(mode=0o700)
            for tail in cases:
                with self.subTest(tail=tail):
                    original = b'{"banner":"prior"}\n' + tail + b"\n"
                    journal.write_bytes(original)
                    journal.chmod(0o600)
                    result = self.invoke(root, "direct_agent_loop", "fixture")
                    self.assertEqual(result.returncode, 1)
                    self.assertEqual(result.stdout, "")
                    self.assertIn("Fallback journal unavailable", result.stderr)
                    self.assertNotIn("private-marker", result.stderr)
                    self.assertEqual(journal.read_bytes(), original)
            valid = b'{"banner":"NaN","data":[{"x":0},{"x":1.25e-2}]}\n'
            journal.write_bytes(valid)
            result = self.invoke(root, "direct_agent_loop", "fixture")
            self.assertEqual(result.returncode, 0)
            self.assertTrue(journal.read_bytes().startswith(valid))
            self.assertEqual(json.loads(journal.read_bytes()[len(valid) :])["banner"], result.stdout.strip())
