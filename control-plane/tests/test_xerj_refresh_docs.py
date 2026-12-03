"""Verify the document scope and publication boundary."""

import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "xerj_refresh_docs", Path(__file__).resolve().parents[2] / "bin" / "xerj-refresh-docs.py",
)
xerj = importlib.util.module_from_spec(spec)
spec.loader.exec_module(xerj)


class XerjRefreshTests(unittest.TestCase):
    def test_document_scope_rejects_generated_hidden_and_credential_paths(self):
        self.assertTrue(xerj.approved_path("docs/guide.md"))
        for name in ("docs/dist/output.md", "docs/.env.md", "docs/my-credentials.md", "docs/file.jsonl"):
            with self.subTest(path=name):
                self.assertFalse(xerj.approved_path(name))

    def test_snapshot_extracts_indexable_literals_from_the_committed_blob(self):
        data = b"E_CONNRESET: use --reconnect and set `network.retry_count`."
        responses = [b"rev", b"100644 blob obj\tdocs/guide.md\0", str(len(data)).encode(), data]
        with patch.object(xerj, "git", side_effect=responses):
            _, records = xerj.snapshot(Path.cwd(), ["docs"])
        self.assertEqual(records[0]["literals"], ["--reconnect", "E_CONNRESET", "network.retry_count"])

    def test_snapshot_rejects_private_key_before_network_access(self):
        responses = [b"rev", b"100644 blob obj\tdocs/guide.md\0", b"29", b"-----BEGIN PRIVATE KEY-----"]
        with patch.object(xerj, "git", side_effect=responses):
            with self.assertRaisesRegex(ValueError, "credential-like"):
                xerj.snapshot(Path.cwd(), ["docs"])

    def test_incomplete_bulk_result_does_not_verify(self):
        with patch.object(xerj, "call", side_effect=[(200, {"count": 0}), (200, {"errors": False, "items": []})]):
            with self.assertRaisesRegex(ValueError, "complete document batch"):
                xerj.stage(19320, "fixture", [{"path": "docs/guide.md", "text": "guide"}])

    def test_receipt_is_published_as_a_private_file(self):
        with tempfile.TemporaryDirectory() as temp:
            receipt = Path(temp) / "receipt.json"
            xerj.publish(receipt, {"index": "fixture"})
            self.assertEqual(receipt.read_text(), '{"index": "fixture"}')
            self.assertEqual(receipt.stat().st_mode & 0o777, 0o600)
