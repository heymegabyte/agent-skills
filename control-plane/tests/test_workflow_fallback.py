"""Verify the fallback publisher at its command-line entry point."""

from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).resolve().parents[2] / "bin" / "workflow-fallback.py"


class WorkflowFallbackTests(unittest.TestCase):
    def invoke(self, workspace, tier, reason):
        return subprocess.run(
            [sys.executable, str(SCRIPT), "ruflo", tier, reason, "--workspace", workspace],
            capture_output=True, text=True,
        )

    def test_concurrent_publication(self):
        with TemporaryDirectory() as workspace, ThreadPoolExecutor(8) as workers:
            results = list(workers.map(
                lambda i: self.invoke(workspace, "direct_agent_loop", f"fixture {i}"),
                range(32),
            ))
            self.assertTrue(all(result.returncode == 0 for result in results))
            journal = Path(workspace) / ".ruflo" / "fallbacks.jsonl"
            events = [json.loads(line) for line in journal.read_text().splitlines()]
            self.assertEqual(len(events), 32)
            self.assertEqual(
                {result.stdout.strip() for result in results}, {event["banner"] for event in events},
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
        with TemporaryDirectory(prefix='workflow-consumers-') as temporary:
            workspace = Path(temporary).resolve()
            env = dict(os.environ)
            journal = workspace / '.ruflo' / 'fallbacks.jsonl'
            (workspace / '.gitignore').write_text('.ruflo/fallbacks.jsonl\n')
            (workspace / 'module.py').write_text('def sample():\n    return 1\n')
            (workspace / 'evidence.log').write_text('fixture evidence\n')
            (workspace / 'package.json').write_text('{"scripts":{"verify":"node --version"}}')
            mocked = workspace / 'mocked-bin'
            mocked.mkdir()
            (mocked / 'ssh').write_text('#!/bin/sh\nexit 255\n')
            (mocked / 'ssh').chmod(0o700)
            env['PATH'] = f'{mocked}{os.pathsep}{env["PATH"]}'

            def git(*args):
                return subprocess.check_output(['git', *args], cwd=workspace, env=env)

            git('init', '-q')
            git('add', '.')
            git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture')
            commit = git('rev-parse', 'HEAD').decode().strip()
            with socket.socket() as blocked:
                blocked.bind(('127.0.0.1', 0))
                port = str(blocked.getsockname()[1])
                cases = [
                    ('ruflo', 'direct_agent_loop', 'ruflo-task-start.py', '', 0,
                     ['--task-id', 'fixture', '--ruflo-entry', 'unavailable.mjs']),
                    ('serena', 'codebase_memory_or_rg', 'serena-task-rename.py', '', 75,
                     ['--base', commit, '--path', 'module.py', '--owned-path', 'module.py', '--symbol', 'sample',
                      '--new-name', 'renamed', '--uvx', str(workspace / 'unavailable-uvx'), '--check', sys.executable, '-V']),
                    ('codebase_memory', 'broader_test_suite', 'context-graph-test-run.py', '{}', 0,
                     ['--broader-script', 'verify']),
                    ('context_mode', 'bounded_read', 'context-evidence.py', '', 0,
                     ['--server', 'unavailable.mjs', '--file', 'evidence.log']),
                    ('cognee', 'xerj_or_local_docs', 'cognee-memory.py', 'fixture', 75,
                     ['recall', '--store', str(workspace / 'unavailable-store'), '--dataset', 'fixture']),
                    ('xerj', 'rg_or_cognee', 'xerj-query.py', '{"query":"fixture"}', 75,
                     ['keyword', '--scope', 'fixture', '--port', port]),
                    ('rtx', 'cloud_llm', 'rtx-task-route.py', '', 0,
                     ['--host', 'omen.megabyte.space', '--model', 'fixture', '--fallback', 'cloud_llm']),
                ]
                for position, (service, tier, entry, stdin, status, args) in enumerate(cases, 1):
                    with self.subTest(service=service):
                        result = subprocess.run([
                            sys.executable, SCRIPT.with_name(entry), '--workspace', str(workspace), *args,
                        ], input=stdin, cwd=workspace, env=env, text=True, capture_output=True, timeout=90)
                        if service == 'codebase_memory' and result.returncode == 0:
                            receipt = json.loads(result.stdout.splitlines()[-1])
                            self.addCleanup(shutil.rmtree, receipt['logs'])
                        self.assertEqual(result.returncode, status, result.stderr or result.stdout)
                        rows = [json.loads(line) for line in journal.read_text().splitlines()]
                        self.assertEqual(len(rows), position)
                        row = rows[-1]
                        self.assertEqual((row['service'], row['next_tier']), (service, tier))
                        rendered = [line for stream in (result.stdout, result.stderr) for line in stream.splitlines()
                                    if line.startswith('[FALLBACK:')]
                        self.assertEqual(rendered, [row['banner']])
                        print(rendered[0], flush=True)
