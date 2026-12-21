"""Check Claude observation accounting against local writer and reader contracts."""

import fcntl
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from rtk_claude_observations import collect_claude_observations

FILTERED = {"classification": "filtered", "raw_bytes": 30, "presented_bytes": 10, "presentation_ms": 5}


class ClaudeObservations(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.store = self.root / "rtk-claude-recovery"
        self.store.mkdir(mode=0o700)
        self.file = self.store / "observations.jsonl"
        self.file.touch(mode=0o600)
        self.file.write_text(json.dumps(FILTERED))

    def collect(self):
        return collect_claude_observations(self.root)

    def test_private_storage(self):
        self.store.chmod(0o755)
        self.assertIsNone(self.collect())
        self.store.chmod(0o700)
        os.link(self.file, self.root / "alias")
        self.assertIsNone(self.collect())

    def test_missing_store_is_never_created(self):
        self.file.unlink()
        self.store.rmdir()
        self.assertIsNone(self.collect())
        self.assertFalse(self.store.exists())

    def test_active_writer_is_skipped(self):
        with self.file.open("ab") as stream:
            fcntl.flock(stream, fcntl.LOCK_EX)
            self.assertIsNone(self.collect())
        self.assertIsNotNone(self.collect())

    def test_exact_journal_limit(self):
        data = self.file.read_bytes().ljust(65536)
        self.file.write_bytes(data)
        self.assertIsNotNone(self.collect())
        self.file.write_bytes(data + b" ")
        self.assertIsNone(self.collect())

    def test_ambiguous_json_is_not_a_receipt(self):
        line = json.dumps(FILTERED)
        for invalid in ['{"private":"one","private":"two",' + line[1:], '{"extra":NaN,' + line[1:]]:
            with self.subTest(invalid=invalid):
                self.file.write_text(invalid)
                self.assertIsNone(self.collect())
        self.file.write_bytes(line.encode("utf-16"))
        self.assertIsNone(self.collect())

    def test_contradictory_outcomes_do_not_count(self):
        for patch in [
            {"presented_bytes": 30},
            {"presented_bytes": 0},
            {"classification": "unchanged"},
            {"classification": "native_persisted", "persisted": True},
            {"event": "native_bash_failure"},
            {"event": "other"},
            {"persisted": "true"},
            {"raw_bytes": True},
        ]:
            with self.subTest(patch=patch):
                self.file.write_text(json.dumps(FILTERED | patch))
                self.assertIsNone(self.collect())

    def test_retains_valid_neighbors_and_only_their_binding(self):
        identity = {"launcher_run_id": "run1", "launcher_run_source": "fleet-request"}
        rows = [
            FILTERED | identity,
            FILTERED | {"event": "private", "launcher_run_id": "other"},
            dict(event="native_bash_failure", interrupted=True, **identity),
            dict(
                classification="native_persisted",
                persisted=True,
                raw_bytes=0,
                presented_bytes=0,
                presentation_ms=0,
                **identity,
            ),
        ]
        self.file.write_text("\n".join(map(json.dumps, rows)))
        receipt = self.collect()
        self.assertEqual(receipt["runBinding"], identity)
        counts = receipt["adapterObservations"]
        self.assertEqual(counts["bash_tool_events"], 3)
        self.assertEqual(counts["observed_native_bash_interruptions"], 1)
        self.assertEqual(counts["native_persisted_payloads"], 1)
        self.assertEqual(counts["raw_bytes_observed"], 30)
        self.assertIsNone(receipt["actualProviderUsage"])
