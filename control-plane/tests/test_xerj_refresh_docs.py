"""Verify the document scope and publication boundary."""

import importlib.util
import os
import subprocess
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

    def test_snapshot_uses_selected_repository_and_original_objects(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            selected = root / "selected"
            other = root / "other"

            def git(folder, *args):
                return subprocess.check_output(
                    ["git", "-C", str(folder), *args],
                    text=True,
                    env={"HOME": temp, "PATH": os.environ["PATH"], "GIT_CONFIG_NOSYSTEM": "1"},
                ).strip()

            for folder in (selected, other):
                folder.mkdir()
                git(folder, "init", "-q")
                (folder / "guide.md").write_text(folder.name)
                git(folder, "add", "guide.md")
                git(
                    folder, "-c", "user.name=fixture", "-c", "user.email=test@example.invalid", "commit", "-qm", "guide"
                )
            with patch.dict(os.environ, GIT_DIR=str(other / ".git"), GIT_WORK_TREE=str(other)):
                with self.subTest("inherited hook environment"):
                    self.assertEqual(xerj.snapshot(selected, ["guide.md"])[1][0]["text"], "selected")
            blob = git(selected, "rev-parse", "HEAD:guide.md")
            (selected / "guide.md").write_text("substitute")
            alternate = git(selected, "hash-object", "-w", "guide.md")
            git(selected, "replace", blob, alternate)
            self.assertEqual(git(selected, "cat-file", "blob", blob), "substitute")
            self.assertEqual(xerj.snapshot(selected, ["guide.md"])[1][0]["text"], "selected")

    def test_matching_counts_cannot_hide_partial_results(self):
        for flags in (
            {"timed_out": True},
            {"terminated_early": True},
            {"_shards": {"failed": 1}},
            {"_shards": {"failed": False}},
            {"_shards": None},
            {"error": "failed"},
        ):
            with (
                self.subTest(flags=flags),
                patch.object(xerj, "call", side_effect=[(200, {"count": 0}), (200, {"count": 0, **flags})]),
            ):
                with self.assertRaises(ValueError):
                    xerj.stage(19320, "fixture", [])

    def test_only_one_successful_action_per_item(self):
        action = {"_index": "fixture", "_id": xerj.sha256(b"a.md").hexdigest(), "status": 201}
        for item in ({"index": action, "delete": {}}, {"index": {**action, "_shards": {"failed": 1}}}):
            replies = [(200, {"count": 0}), (200, {"errors": False, "items": [item]}), (200, {"count": 1})]
            with (
                self.subTest(item=item),
                patch.object(xerj, "call", side_effect=replies),
                self.assertRaises(ValueError),
            ):
                xerj.stage(19320, "fixture", [{"path": "a.md"}])

    def test_ambiguous_json_is_rejected_and_connection_closed(self):
        for raw in (b'{"count":1,"count":0}', b'{"_shards":{"failed":1,"failed":0}}', b'{"count":0,"extra":NaN}'):
            with self.subTest(raw=raw), patch.object(xerj, "HTTPConnection") as connection:
                response = connection.return_value.getresponse.return_value
                response.status = 200
                response.read.return_value = raw
                with self.assertRaises(ValueError):
                    xerj.call(19320, "GET", "/fixture/_count")
                connection.return_value.close.assert_called_once()

    def test_oversized_receipt_cannot_displace_a_prior_generation(self):
        with tempfile.TemporaryDirectory() as temp:
            receipt = Path(temp) / "receipt"
            receipt.write_bytes(b"prior")
            args = [
                "xerj",
                "--port",
                "19320",
                "--prefix",
                "guide",
                "--receipt",
                str(receipt),
                *[f"docs/{i:04}.md" for i in range(700)],
            ]
            with (
                patch("sys.argv", args),
                patch("sys.stderr"),
                patch("builtins.print"),
                patch.object(xerj, "snapshot", return_value=("a" * 40, [])),
                patch.object(xerj, "git", return_value=b"a" * 40),
                patch.object(xerj, "stage") as stage,
                self.assertRaises(SystemExit),
            ):
                xerj.main()
            stage.assert_not_called()
            self.assertEqual(receipt.read_bytes(), b"prior")

    def test_failed_preflight_and_unacknowledged_creation_stop_before_writes(self):
        for replies in ([(200, {"error": "failed"})], [(404, {}), (200, {"acknowledged": False})]):
            with patch.object(xerj, "call", side_effect=replies) as request, self.assertRaises(ValueError):
                xerj.stage(19320, "fixture", [{"path": "a.md"}])
            self.assertEqual(request.call_count, len(replies))

    def test_workspace_alias_change_preserves_prior_receipt_even_for_same_revision(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            original, other, alias = root / "first", root / "second", root / "workspace"
            original.mkdir()
            other.mkdir()
            alias.symlink_to(original)
            receipt = root / "receipt"
            receipt.write_bytes(b"prior")

            def redirect(*args):
                alias.unlink()
                alias.symlink_to(other)

            args = [
                "xerj",
                "--workspace",
                str(alias),
                "--port",
                "19320",
                "--prefix",
                "guide",
                "--receipt",
                str(receipt),
                "docs",
            ]
            with (
                patch("sys.argv", args),
                patch("sys.stderr"),
                patch.object(xerj, "stage", side_effect=redirect),
                patch.object(xerj, "snapshot", return_value=("a" * 40, [])) as snapshot,
                patch.object(xerj, "git", return_value=b"a" * 40),
                self.assertRaises(SystemExit),
            ):
                xerj.main()
            snapshot.assert_called_once_with(original.resolve(), ["docs"])
            self.assertEqual(receipt.read_bytes(), b"prior")
