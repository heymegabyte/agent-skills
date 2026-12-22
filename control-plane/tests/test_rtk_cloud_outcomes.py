"""Offline transport and private state tests for both graph collectors."""

import io
import json
import runpy
import sqlite3
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

ROOT = Path(__file__).resolve().parents[1]
CLOUD = runpy.run_path(str(ROOT / "rtk-opencode-graph-cloud.py"))
CODEX = runpy.run_path(str(ROOT / "rtk-codex-graph-cloud.py"))
TRACE = "a" * 32
ROW = {
    "trace_id": TRACE,
    "run_id": "00000000-0000-0000-0000-000000000001",
    "start_ns": "1796217015894152384",
    "duration_ms": 20,
    "exit_code": 0,
    "policy_sha256": "b" * 64,
    "rtk_version": "1.0.0",
    "model_route": CLOUD["ROUTE"],
    "observations": dict.fromkeys(CLOUD["SCHEMA"]["COUNTERS"], 0),
    "provider_usage": None,
}


class CloudTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("CREATE TABLE attempts (trace TEXT PRIMARY KEY)")
        self.row = CLOUD["validated"](ROW)
        self.send = CLOUD["deliver"]

    def test_bad_lookups_are_not_permission_to_submit(self):
        for data in (None, False, 0, {}, "", [None], [False]):
            request = MagicMock(side_effect=[{"data": data}, {}])
            with self.subTest(data=data), patch.dict(self.send.__globals__, cloud_request=request):
                with self.assertRaises(ValueError):
                    self.send([self.row], {}, self.db, False)
                request.assert_called_once()
                self.assertEqual(self.db.total_changes, 0)

    def test_preview_readback_and_encoding_failure_do_not_create_claims(self):
        lookup = MagicMock(return_value=False)
        with patch.dict(self.send.__globals__, observation_exists=lookup):
            with self.assertRaises(ValueError):
                self.send([self.row], {}, self.db, False, encode=MagicMock(side_effect=ValueError()))
            self.assertEqual(self.db.total_changes, 0)
            self.db.execute("INSERT INTO attempts VALUES (?)", (TRACE,))
            self.assertEqual(self.send([self.row], {}, self.db, True), {"pending_readback": 1})
            lookup.return_value = True
            self.assertEqual(self.send([self.row], {}, self.db, True), {"already_present": 1})
            self.assertEqual(self.db.total_changes, 1)

    def test_invalid_acknowledgements_preserve_only_one_attempt(self):
        for value in (False, -1, 0.5, "0.0", 1, "1", " 0", None):
            self.db.execute("DELETE FROM attempts")
            request = MagicMock(return_value={"partialSuccess": {"rejectedSpans": value}})
            with (
                self.subTest(value=value),
                patch.dict(self.send.__globals__, observation_exists=lambda *_: False, cloud_request=request),
            ):
                with self.assertRaises(ValueError):
                    self.send([self.row], {}, self.db, False)
                for preview in (True, False):
                    self.assertEqual(self.send([self.row], {}, self.db, preview), {"pending_readback": 1})
                request.assert_called_once()

    @staticmethod
    def response(status, body):
        response = MagicMock()
        response.__enter__.return_value.status = status
        response.__enter__.return_value.read.return_value = body
        return response

    def test_partial_lookup_cannot_authorize_delivery(self):
        with patch("urllib.request.build_opener") as build:
            transport = build.return_value.open
            transport.side_effect = [self.response(206, b'{"data":[]}'), self.response(200, b"{}")]
            with self.assertRaisesRegex(ValueError, "status"):
                self.send([self.row], {}, self.db, False)
            transport.assert_called_once()
            self.assertEqual(self.db.total_changes, 0)

    def test_deferred_export_remains_pending_without_replay(self):
        with patch("urllib.request.build_opener") as build:
            transport = build.return_value.open
            lookup = self.response(200, b'{"data":[]}')
            transport.side_effect = [lookup, self.response(202, b"{}"), lookup, lookup]
            with self.assertRaisesRegex(ValueError, "status"):
                self.send([self.row], {}, self.db, False)
            self.assertFalse(self.db.in_transaction)
            for preview in (True, False):
                self.assertEqual(self.send([self.row], {}, self.db, preview), {"pending_readback": 1})
            self.assertEqual(transport.call_count, 4)

    def test_wire_json_rejects_duplicate_names_and_nonfinite_numbers(self):
        opener = MagicMock()
        with patch("urllib.request.build_opener", return_value=opener):
            for raw in (
                b'{"data":[{}],"data":[]}',
                b'{"nested":{"count":1,"count":0}}',
                b'{"x":NaN}',
                b'{"x":Infinity}',
                b'{"x":1e500}',
                b"[]",
            ):
                opener.open.return_value.__enter__.return_value.status = 200
                opener.open.return_value.__enter__.return_value.read.return_value = raw
                with self.subTest(raw=raw), self.assertRaises(ValueError):
                    CLOUD["cloud_request"]({}, "/readback")

    def test_zero_span_ids_are_invalid(self):
        for module in (CLOUD, CODEX):
            with self.subTest(module=module["__file__"]), self.assertRaisesRegex(ValueError, "span"):
                module["validated"]({**ROW, "trace_id": "0" * 16 + "a" * 16})

    def test_preview_reads_claims_without_creating_files_or_following_links(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "collector"
            with CLOUD["attempts"](path, True) as state:
                self.assertIsNone(state)
            self.assertFalse(path.exists())
            with CLOUD["attempts"](path, False) as db:
                db.execute("INSERT INTO attempts VALUES (?)", (TRACE,))
                db.commit()
            before = {p.name: p.read_bytes() for p in path.iterdir()}
            with CLOUD["attempts"](path, True) as db:
                with self.assertRaises(sqlite3.OperationalError):
                    db.execute("DELETE FROM attempts")
                self.assertEqual(db.execute("SELECT trace FROM attempts").fetchone(), (TRACE,))
            self.assertEqual(before, {p.name: p.read_bytes() for p in path.iterdir()})
            file = path / "attempts.db"
            file.rename(path / "real")
            file.symlink_to("real")
            for preview in (True, False):
                with self.assertRaises(ValueError), CLOUD["attempts"](path, preview):
                    self.fail("followed database link")

    def test_response_shape_and_warnings(self):
        check = CLOUD["check_acknowledgement"]
        for success in ({}, {"partialSuccess": {}}, {"partialSuccess": {"rejectedSpans": "0"}}):
            self.assertFalse(check(success))
        for malformed in (
            {"success": False},
            {"partialSuccess": None},
            {"partial_success": {}},
            {"partialSuccess": {"errorMessage": False}},
            {"partialSuccess": {"other": 0}},
        ):
            with self.subTest(malformed=malformed), self.assertRaises(ValueError):
                check(malformed)
        warning = {"partialSuccess": {"rejectedSpans": 0, "errorMessage": "private-marker"}}
        with patch.dict(self.send.__globals__, observation_exists=lambda *_: False, cloud_request=lambda *_: warning):
            self.assertEqual(self.send([self.row], {}, self.db, False), {"submitted_with_warning": 1})

    def test_invalid_page_cannot_indicate_absence(self):
        lookup = CLOUD["observation_exists"]
        for extra in ({"error": "private-marker"}, {"meta": {"nextCursor": "more"}}, {"meta": None}):
            with patch.dict(lookup.__globals__, cloud_request=lambda *_, extra=extra: {"data": [], **extra}):
                with self.assertRaises(ValueError):
                    lookup({}, TRACE)

    def test_both_cli_previews_use_their_private_journals(self):
        keys = CODEX["READER"]["COUNTS"]
        counts = dict.fromkeys(keys, 0)
        counts[keys[0]] = counts[keys[1]] = 1
        codex = {**ROW, "observations": counts}
        for module, name, args in (
            (CODEX, "codex", ["--check-only"]),
            (CLOUD, "omen", ["--check-only", "--since-ns", "0"]),
        ):
            with self.subTest(profile=name), TemporaryDirectory(prefix="telemetry ?#") as directory:
                root = Path(directory) / ".local/state" / ("emdash-" + name + "-rtk-cloud")
                with CLOUD["attempts"](root, False) as db:
                    db.execute("INSERT INTO attempts VALUES (?)", (TRACE,))
                    db.commit()
                stdout = io.StringIO()
                fake_input = MagicMock(buffer=io.BytesIO(json.dumps([codex]).encode()))
                lookup = MagicMock(return_value={"data": []})
                with (
                    patch.object(sys, "argv", ["test", *args]),
                    patch.object(sys, "stdin", fake_input),
                    patch.object(Path, "home", return_value=Path(directory)),
                    patch("os.umask"),
                    patch("subprocess.check_output", return_value=b"fixture"),
                    patch.dict(module["main"].__globals__, pull=lambda _: [self.row]),
                    patch.dict(module.get("CLOUD", CLOUD)["deliver"].__globals__, cloud_request=lookup),
                    redirect_stdout(stdout),
                ):
                    module["main"]()
                self.assertEqual(json.loads(stdout.getvalue())["pending_readback"], 1)
                lookup.assert_called_once()
                self.assertEqual(len(lookup.call_args.args), 2)
