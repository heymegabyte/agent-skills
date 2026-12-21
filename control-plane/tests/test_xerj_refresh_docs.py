"""Verify the document scope and publication boundary."""

import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "xerj_refresh_docs",
    Path(__file__).resolve().parents[2] / "bin" / "xerj-refresh-docs.py",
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

    def test_acknowledgement_binds_each_item_to_the_generation(self):
        records = [{"path": "docs/a.md"}, {"path": "docs/b.md"}]
        items = [
            {"index": {"_index": "fixture", "_id": xerj.sha256(record["path"].encode()).hexdigest(), "status": 201}}
            for record in records
        ]
        items[1]["index"]["status"] = 200

        def check(batch, count=2):
            results = [(200, {"count": 0}), (200, {"errors": False, "items": batch}), (200, {"count": count})]
            with patch.object(xerj, "call", side_effect=results):
                xerj.stage(19320, "fixture", records)

        check(items)
        for invalid in [items[::-1], [items[0]] * 2, "xx", None, [None, None]]:
            with self.subTest(batch=invalid), self.assertRaises(ValueError):
                check(invalid)
        for patch_item in [{"status": 404}, {"status": 201.0}, {"_index": "other"}, {"error": "failed"}]:
            with self.subTest(change=patch_item), self.assertRaises(ValueError):
                check([items[0], {"index": {**items[1]["index"], **patch_item}}])
        with self.assertRaises(ValueError):
            check(items, 2.0)
        with patch.object(xerj, "call", return_value=(200, {"count": False})):
            with self.assertRaises(ValueError):
                xerj.stage(19320, "fixture", [])

    def test_generation_identity_includes_workspace_and_corpus(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            args = ["xerj", "--port", "19320", "--prefix", "guide", "--receipt", str(root / "index"), "docs"]

            def run(workspace, content):
                with (
                    patch("sys.argv", [*args, "--workspace", str(workspace)]),
                    patch("builtins.print"),
                    patch.object(xerj, "snapshot", return_value=("rev", [{"path": "docs/a.md", "text": content}])),
                    patch.object(xerj, "git", return_value=b"rev"),
                    patch.object(xerj, "stage") as stage,
                ):
                    self.assertEqual(xerj.main(), 0)
                    return stage.call_args.args[1]

            original = run(root, "first")
            self.assertEqual(original, run(root, "first"))
            self.assertNotEqual(original, run(root / "another", "first"))
            self.assertNotEqual(original, run(root, "second"))

    def test_failed_write_preserves_existing_receipt(self):
        with tempfile.TemporaryDirectory() as temp:
            receipt = Path(temp) / "index"
            receipt.write_bytes(b"prior receipt")
            args = ["xerj", "--port", "19320", "--prefix", "guide", "--receipt", str(receipt), "docs"]
            replies = [(200, {"count": 0}), (200, {"errors": False, "items": [{"index": {"status": 500}}]})]
            with (
                patch("sys.argv", args),
                patch("sys.stderr"),
                patch.object(xerj, "call", side_effect=replies),
                patch.object(xerj, "snapshot", return_value=("rev", [{"path": "docs/a.md"}])),
            ):
                with self.assertRaises(SystemExit) as failure:
                    xerj.main()
            self.assertEqual(failure.exception.code, 1)
            self.assertEqual(receipt.read_bytes(), b"prior receipt")
