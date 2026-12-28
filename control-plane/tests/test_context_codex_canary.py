"""Run the optimized canary against a local pipe without launching any provider."""

import io
import json
import os
import runpy
import subprocess
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import MagicMock, patch

SCRIPT = Path(__file__).resolve().parents[1] / "context-codex-canary.py"


def replies():
    servers = [
        {
            "name": "codebase-memory",
            "tools": {
                key: {}
                for key in ["list_projects", "index_status", "check_index_coverage", "search_graph", "trace_path"]
            },
        },
        {"name": "context-mode", "tools": {key: {} for key in ["ctx_index", "ctx_search", "ctx_resume", "ctx_stats"]}},
    ]
    results = [
        {"userAgent": "fixture"},
        {"data": servers, "nextCursor": None},
        {"thread": {"id": "fixture"}},
        {"isError": False, "content": []},
        {"isError": False, "content": [{"type": "text", "text": "codex-native-marker café"}]},
        {"isError": False, "content": []},
    ]
    return [{"id": i, "result": value} for i, value in enumerate(results)] + [
        {"id": 6, "error": {"code": -32602, "message": "Tool ctx_execute is disabled for MCP server context-mode"}}
    ]


class Canary(unittest.TestCase):
    def probe(self, messages):
        read_fd, write_fd = os.pipe()
        with os.fdopen(write_fd, "wb") as writer:
            for message in messages:
                writer.write(json.dumps(message).encode() + b"\n")
        child = MagicMock()
        child.__enter__.return_value = child
        child.wait.return_value = 0
        child.stdin = io.BytesIO()
        argv = [str(SCRIPT), "--cbm", str(SCRIPT), "--context-server", str(SCRIPT)]
        with (
            os.fdopen(read_fd, "rb", buffering=0) as child.stdout,
            patch.object(sys, "argv", argv),
            patch.object(subprocess, "check_output", return_value=sys.executable),
            patch.object(subprocess, "Popen", return_value=child),
            redirect_stdout(io.StringIO()) as output,
        ):
            exec(compile(SCRIPT.read_bytes(), str(SCRIPT), "exec", optimize=1), {"__name__": "__main__"})
        child.wait.assert_called_once_with(timeout=10)
        return output.getvalue()

    def test_valid_probe_with_notification(self):
        self.assertIn("Codex refused ctx_execute", self.probe([{"method": "notice"}, *replies()]))

    def test_optional_flag_must_be_boolean_when_present(self):
        rows = replies()
        del rows[4]["result"]["isError"]
        self.assertIn("Codex refused ctx_execute", self.probe(rows))
        for flag in (None, 0, "false"):
            with self.subTest(flag=flag), self.assertRaisesRegex(RuntimeError, "MCP tool failed"):
                rows[4]["result"]["isError"] = flag
                self.probe(rows)

    def test_optimized_checks(self):
        for case in ("duplicate", "tools_error", "pagination", "marker", "failure", "denial", "boolean", "ambiguous"):
            with self.subTest(case=case):
                rows = replies()
                listing = rows[1]["result"]
                if case == "duplicate":
                    listing["data"].append(listing["data"][0])
                elif case == "tools_error":
                    listing["data"][0]["toolsError"] = "unavailable"
                elif case == "pagination":
                    listing["nextCursor"] = "more"
                elif case == "marker":
                    rows[4]["result"]["content"][0]["type"] = "image"
                elif case == "failure":
                    rows[5]["result"]["isError"] = True
                elif case == "denial":
                    rows[6]["error"]["message"] = "unrelated private error"
                elif case == "boolean":
                    rows[0]["id"] = False
                else:
                    rows[6]["result"] = {}
                with self.assertRaises(RuntimeError) as caught:
                    self.probe(rows)
                self.assertNotIn("private", str(caught.exception))

    def test_partial_and_oversized_frames(self):
        module = runpy.run_path(str(SCRIPT))
        read = module["read_frame"]
        with patch("time.monotonic", return_value=0), patch("select.select", return_value=([], [], [])):
            with self.assertRaises(TimeoutError):
                read(None, bytearray(b"{"), 1)
            with self.assertRaisesRegex(RuntimeError, "too large"):
                read(None, bytearray(module["MAX_FRAME"]), 1)

    def test_notifications_share_deadline(self):
        module = runpy.run_path(str(SCRIPT))
        with (
            patch("time.monotonic", side_effect=[0, 1, 2, 31]),
            patch("select.select", return_value=([1], [], [])),
            patch("os.read", return_value=b'{"method":"notice"}\n{"id":0,"result":{}}\n'),
            self.assertRaises(TimeoutError),
        ):
            module["probe"](MagicMock(), SCRIPT.parent)
