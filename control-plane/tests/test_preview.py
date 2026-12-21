"""Unit tests for the Worker version-preview helper (idea #4). Fixture = REAL `wrangler versions
upload` output captured live on megabyte-os-mcp-server (fire-17)."""

import json
import sys
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from subprocess import CompletedProcess, TimeoutExpired
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import preview

REAL_OUTPUT = """Total Upload: 8.60 KiB / gzip: 3.49 KiB
Uploaded megabyte-os-mcp-server (1.53 sec)
Worker Version ID: 2bc5c85e-43c7-47e6-81fa-4ae32d46c63c
Version Preview URL: https://2bc5c85e-megabyte-os-mcp-server.manhattan.workers.dev
Version Preview Alias URL: https://fire17-megabyte-os-mcp-server.manhattan.workers.dev
"""


class PreviewParse(unittest.TestCase):
    def test_parses_real_wrangler_output(self):
        parsed = preview.parse_stdout(REAL_OUTPUT)
        self.assertEqual(parsed["versionId"], "2bc5c85e-43c7-47e6-81fa-4ae32d46c63c")
        self.assertEqual(parsed["previewUrl"], "https://2bc5c85e-megabyte-os-mcp-server.manhattan.workers.dev")
        self.assertEqual(parsed["aliasUrl"], "https://fire17-megabyte-os-mcp-server.manhattan.workers.dev")

    def test_no_preview_urls_is_safe(self):
        parsed = preview.parse_stdout("Worker Version ID: abc-123\n")
        self.assertEqual(parsed["versionId"], "abc-123")
        self.assertIsNone(parsed["previewUrl"])
        self.assertIsNone(parsed["aliasUrl"])

    def test_empty_output_is_safe(self):
        parsed = preview.parse_stdout("")
        self.assertIsNone(parsed["versionId"])
        self.assertIsNone(parsed["previewUrl"])
        self.assertIsNone(parsed["aliasUrl"])


class PreviewUpload(unittest.TestCase):
    def upload(self, text=REAL_OUTPUT, code=0, stderr="", alias="fire17"):
        with patch.object(preview.subprocess, "run", return_value=CompletedProcess([], code, text, stderr)) as run:
            report = preview.upload_preview("worker", alias)
            run.assert_called_once_with(
                ["npx", "--no-install", "wrangler", "versions", "upload", "--preview-alias", alias],
                cwd="worker",
                capture_output=True,
                text=True,
                timeout=300,
            )
        return report

    def test_success_and_disabled_urls(self):
        report = self.upload()
        self.assertTrue(report["reviewReady"])
        self.assertEqual(report["reviewUrl"], preview.parse_stdout(REAL_OUTPUT)["aliasUrl"])
        disabled = self.upload(REAL_OUTPUT.split("Version Preview URL")[0])
        self.assertTrue(disabled["ok"])
        self.assertFalse(disabled["reviewReady"])
        self.assertIsNone(disabled["reviewUrl"])

    def test_failed_command_discards_links_and_raw_errors(self):
        report = self.upload(code=1, stderr="private-log-token")
        self.assertFalse(report["ok"])
        self.assertIsNone(report["reviewUrl"])
        self.assertNotIn("private-log-token", str(report))

    def test_bad_version_url_prevents_alias_selection(self):
        for before, after in [
            ("https://", "http://"),
            ("2bc5c85e-megabyte", "11111111-megabyte"),
            ("workers.dev", "workers.dev.example.org"),
            ("workers.dev", "workers.dev/?secret=1"),
            ("https://", "https://user@"),
            ("https://", "https://\n"),
        ]:
            with self.subTest(after=after):
                report = self.upload(REAL_OUTPUT.replace(before, after, 1))
                self.assertFalse(report["reviewReady"])
                self.assertIsNone(report["reviewUrl"])
                self.assertIsNone(report["previewUrl"])

    def test_mismatched_alias_falls_back_to_version(self):
        for replacement in ["wrong-megabyte", "fire17-other"]:
            report = self.upload(REAL_OUTPUT.replace("fire17-megabyte", replacement))
            self.assertIsNone(report["aliasUrl"])
            self.assertEqual(report["reviewUrl"], preview.parse_stdout(REAL_OUTPUT)["previewUrl"])
        self.assertIsNone(self.upload(REAL_OUTPUT.replace("manhattan", "other", 1))["aliasUrl"])

    def test_incomplete_or_conflicting_ids(self):
        self.assertIsNone(preview.parse_stdout("Worker Version ID: \nVersion Preview URL: value")["versionId"])
        self.assertFalse(self.upload(stderr="Worker Version ID: different")["ok"])
        self.assertFalse(self.upload(REAL_OUTPUT.replace("Worker Version ID:", "diagnostic Worker Version ID:"))["ok"])

    def test_invalid_alias_and_timeout(self):
        with patch.object(preview.subprocess, "run", side_effect=TimeoutExpired("private-token", 300)) as run:
            self.assertFalse(preview.upload_preview("worker", "--bad")["ok"])
            run.assert_not_called()
            report = preview.upload_preview("worker")
            self.assertFalse(report["reviewReady"])
            self.assertNotIn("private-token", str(report))

    def test_cli_status_and_json(self):
        for status in [0, 1]:
            out = StringIO()
            with (
                patch.object(sys, "argv", ["preview.py", "--dir", "worker"]),
                patch.object(preview.subprocess, "run", return_value=CompletedProcess([], status, REAL_OUTPUT, "")),
                redirect_stdout(out),
            ):
                self.assertEqual(preview.main(), status)
            report = json.loads(out.getvalue())
            self.assertEqual(report["reviewReady"], status == 0)
            self.assertIsNone(report["aliasUrl"])


if __name__ == "__main__":
    unittest.main()
