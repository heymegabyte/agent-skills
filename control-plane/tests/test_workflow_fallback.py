"""Verify the fallback publisher at its command-line entry point."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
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
