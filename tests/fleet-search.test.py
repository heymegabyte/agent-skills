"""Exercise derived fleet state with a real disposable SQLite catalog."""

import io
import json
import os
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing, redirect_stdout
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "control-plane"))
import fleet


class FleetState(unittest.TestCase):
    def setUp(self):
        home = Path(self.enterContext(tempfile.TemporaryDirectory(prefix="fleet #? "))).resolve()
        self.root = home / "skills"
        self.ai = home / "ai"
        self.db = self.ai / "state/search.sqlite"
        self.root.mkdir()
        self.db.parent.mkdir(parents=True)
        self.source = self.root / "README.md"
        self.source.write_text("verified discovery")
        self.enterContext(patch.multiple(fleet, ROOT=self.root, AI=self.ai))
        self.enterContext(patch.object(fleet, "manifest", return_value={"projects": [{"repository": "org/project"}]}))

    def build(self):
        output = io.StringIO()
        with redirect_stdout(output):
            fleet.index()
        return json.loads(output.getvalue())

    def test_history_cannot_displace_other_matches_before_limit(self):
        self.source.write_text("needle " + "ordinary " * 400)
        folder = self.root / "retrospectives"
        folder.mkdir()
        for number in range(24):
            (folder / f"{number:02}.md").write_text("needle " * 5)
        self.build()
        before = self.db.read_bytes()
        results = fleet.search("needle")
        self.assertEqual(len(results), 20)
        self.assertEqual(results[0]["path"], str(self.source))
        for row in results[1:]:
            self.assertEqual(set(row), {"path", "excerpt"})
            self.assertTrue(row["excerpt"].startswith("[Historical record] "))
        history = fleet.search("needle", history_only=True)
        self.assertEqual(len(history), 20)
        self.assertEqual(results[1:], history[:19])
        self.assertEqual(self.db.read_bytes(), before)

    def test_history_scope_and_cli(self):
        records = [
            self.root / "_PCC_UPGRADE.md",
            self.root / "_REARCH_LEDGER.md",
            self.root / "_pruned-2026-05-23.md",
            self.root / "openspec/changes/archive/old/proposal.md",
            self.root / "control-plane/research/openclaw-optimization/_ideas.md",
            self.ai / "logs/run/summary.md",
        ]
        other = [
            self.ai / "repos/project/docs/_PCC_UPGRADE.md",
            self.root / "retrospectives-new/notes.md",
            self.root / "openspec/changes/archive-example/proposal.md",
        ]
        for path in records + other:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("prior guidance")
        self.build()
        output = io.StringIO()
        with (
            patch.object(sys, "argv", ["fleet.py", "search", "prior guidance", "--history-only"]),
            redirect_stdout(output),
        ):
            fleet.main()
        hits = json.loads(output.getvalue())
        self.assertEqual({row["path"] for row in hits}, set(map(str, records)))
        self.assertTrue(all(row["excerpt"] == "[Historical record] prior guidance" for row in hits))
        mixed = fleet.search("prior guidance")
        self.assertEqual({row["path"] for row in mixed[:3]}, set(map(str, other)))
        self.assertTrue(all(row["excerpt"] == "prior guidance" for row in mixed[:3]))
        self.assertFalse(fleet.search('prior" OR unknown', history_only=True))

    def test_excludes_external_files_and_linked_projects(self):
        external = self.ai / "outside"
        external.mkdir()
        (external / "AGENTS.md").write_text("externalmarker")
        (self.root / "linked.md").symlink_to(external / "AGENTS.md")
        (self.ai / "repos").mkdir()
        (self.ai / "repos/project").symlink_to(external)
        self.assertEqual(self.build()["indexed"], 1)
        self.assertEqual(fleet.search("externalmarker"), [])

    def test_dangling_and_special_files_do_not_hide_valid_siblings(self):
        (self.root / "missing.md").symlink_to(self.root / "absent")
        (self.root / "directory.md").mkdir()
        (self.root / "large.md").write_bytes(b"x" * 300001)
        self.assertEqual(self.build()["indexed"], 1)
        self.assertEqual(fleet.search("verified")[0]["path"], str(self.source))

    def test_queries_are_read_only_before_first_build(self):
        self.assertEqual(fleet.search("discovery"), [])
        self.assertFalse(self.db.exists())

    def test_private_snapshot_and_rebuild_remove_deleted_content(self):
        self.build()
        self.assertEqual(self.db.stat().st_mode & 0o077, 0)
        self.source.write_text("replacement")
        self.build()
        self.assertFalse(fleet.search("verified"))
        self.assertNotIn(b"discovery", self.db.read_bytes())
        self.assertEqual(len(fleet.search("replacement")), 1)

    def test_failed_first_build_and_refresh_never_publish(self):
        for existing in (False, True):
            if existing:
                self.build()
            out = io.StringIO()
            with (
                patch.object(fleet, "manifest", side_effect=OSError("unavailable")),
                redirect_stdout(out),
                self.assertRaises(OSError),
            ):
                fleet.index()
            self.assertEqual(self.db.exists(), existing)
            self.assertFalse(out.getvalue())
        self.assertEqual(len(fleet.search("discovery")), 1)

    def test_aliased_database_is_never_used(self):
        victim = self.ai / "owner.sqlite"
        with closing(sqlite3.connect(victim)) as db:
            db.execute("CREATE TABLE owner(value)")
        before = victim.read_bytes()
        self.db.symlink_to(victim)
        for action in [self.build, lambda: fleet.search("anything")]:
            with self.assertRaises((OSError, ValueError)):
                action()
            self.assertEqual(victim.read_bytes(), before)

    def test_report_temp_collision_and_redaction(self):
        path = self.ai / "run.json"
        owner = self.ai / "original"
        owner.write_text("unchanged")
        path.with_suffix(".tmp." + str(os.getpid())).symlink_to(owner)
        secret = 'marker"with\\escaping'
        with patch.dict(os.environ, {"EXAMPLE_API_KEY": secret}):
            fleet.atomic_json(path, {"values": [secret, "Authorization: Basic dGVzdA=="]})
        self.assertEqual(owner.read_text(), "unchanged")
        self.assertEqual(json.loads(path.read_text())["values"], ["[REDACTED]", "Authorization: Basic [REDACTED]"])
        self.assertEqual(path.stat().st_mode & 0o077, 0)

    def test_malformed_receipts_do_not_break_finalization(self):
        folder = self.ai / "rtk-open-code-test"
        folder.mkdir()
        path = folder / "rtk-metrics.json"
        data = {
            "schema_version": True,
            "source": "opencode-tool-events",
            "run": "job",
            "adapter_observations": {"bash_tool_events": 1},
        }
        for raw in [
            json.dumps(data),
            "[" * 5000 + "]" * 5000,
            json.dumps({**data, "schema_version": 1}).replace('"job"', '"other","run":"job"'),
        ]:
            path.write_text(raw)
            self.assertEqual(fleet.collect_rtk_receipts(self.ai, "job"), [])

    def test_unrelated_documents_table_survives_refresh(self):
        with closing(sqlite3.connect(self.db)) as db:
            db.execute("CREATE TABLE documents(path,content)")
        before = self.db.read_bytes()
        with self.assertRaises(ValueError):
            self.build()
        self.assertEqual(self.db.read_bytes(), before)

    def test_rebuild_does_not_publish_beside_a_transaction_journal(self):
        self.build()
        original = self.db.read_bytes()
        journal = self.db.with_name("search.sqlite-wal")
        journal.write_bytes(b"owner")
        self.source.write_text("revised")
        with self.assertRaises(ValueError):
            self.build()
        self.assertEqual(original, self.db.read_bytes())
        self.assertEqual(journal.read_bytes(), b"owner")

    def test_project_and_run_scopes_are_searchable(self):
        for rel in [
            "repos/project/AGENTS.md",
            "repos/project/CLAUDE.md",
            "repos/project/docs/topic/file.md",
            "repos/project/.claude/run-the-loop/notes.md",
            "logs/run/summary.md",
            "repos/project/private.md",
            "logs/run/private.md",
        ]:
            path = self.ai / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("hello discovery")
        self.assertEqual(self.build()["indexed"], 6)
        self.assertEqual(len(fleet.search("hello discovery")), 5)
        self.assertEqual(fleet.search('hello" OR unknown'), [])
        self.assertFalse(fleet.search("  "))

    def test_structured_header_values_are_not_exported(self):
        actual = fleet.safe_json({"Authorization": "Bearer confidential", "other": {"authorization": "Basic hidden"}})
        self.assertEqual(actual, {"Authorization": "[REDACTED]", "other": {"authorization": "[REDACTED]"}})

    def test_graph_evidence_rejects_linked_terminal_and_duplicate_checkout(self):
        fields = {"taskId": "task", "checkpointId": "point", "repoId": "org/project", "checkout": str(self.root)}
        (self.ai / "job.json").write_text(json.dumps({"runId": "job", **fields}))
        terminal = self.ai / "end"
        terminal.write_text(json.dumps({"runId": "job", **fields, "exitCode": 0}))
        (self.ai / "job.terminal.json").symlink_to(terminal)
        self.assertIsNone(fleet.graph_worker_terminal(self.ai, "job", "org/project", self.root))
        (self.ai / "job.graph-receipt.json").write_text('{"checkout":"elsewhere",' + json.dumps(fields)[1:])
        self.assertIsNone(fleet.graph_call_evidence(self.ai, "job", "codex", "org/project", self.root))

    def test_repository_lock_preserves_owner_files(self):
        lock = self.ai / "lease"
        lock.write_bytes(b"owner")
        with fleet.lease_file(lock):
            self.assertEqual(lock.read_bytes(), b"owner")
        alias = self.ai / "alias"
        alias.symlink_to(lock)
        with self.assertRaises(OSError):
            fleet.lease_file(alias)
        self.assertEqual(lock.read_bytes(), b"owner")

    def test_invalid_job_identifiers_cannot_create_run_paths(self):
        with (
            patch.object(fleet, "project", return_value={"enabled": True}),
            patch.dict(os.environ, {"GITHUB_RUN_ID": "bad/../../path"}),
        ):
            with self.assertRaises(ValueError):
                fleet.run("org/project")
        self.assertFalse((self.ai / "logs").exists())

    def test_existing_reader_finishes_against_the_previous_snapshot(self):
        self.build()
        with closing(fleet.open_index(self.db)) as old:
            self.assertEqual(old.execute("SELECT content FROM documents").fetchone()[0], "verified discovery")
            self.source.write_text("updated")
            self.build()
            self.assertEqual(old.execute("SELECT content FROM documents").fetchone()[0], "verified discovery")
        self.assertTrue(fleet.search("updated"))
        self.assertFalse(fleet.search("discovery"))

    def test_read_access_time_does_not_invalidate_snapshot(self):
        self.build()
        original = self.db.stat()
        values = list(original)
        values[7] = original.st_atime + 60
        observed = os.stat_result(values)
        genuine = Path.lstat
        reads = 0

        def metadata(path):
            nonlocal reads
            if path == self.db:
                reads += 1
                if reads == 1:
                    prior = list(original)
                    return os.stat_result(prior)
                return observed
            return genuine(path)

        with patch.object(Path, "lstat", metadata):
            self.assertEqual(self.build()["indexed"], 1)


if __name__ == "__main__":
    unittest.main()
