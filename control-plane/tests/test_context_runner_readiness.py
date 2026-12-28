import json
import os
import platform
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PROBE = ROOT / "control-plane/context-runner-readiness.py"
PINS = runpy.run_path(str(ROOT / "bootstrap/stage-context-tools.py"))


class RunnerEvidence(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        prefix = self.home / ".local/share/emdash-context-tools"
        _, digest = PINS["CBM_ARTIFACTS"][(platform.system(), platform.machine())]
        self.graph = prefix / f"codebase-memory-{PINS['CBM_VERSION']}-{digest[:16]}/codebase-memory-mcp"
        self.server = prefix / f"context-mode-{PINS['CONTEXT_VERSION']}-{PINS['CONTEXT_SHA256'][:16]}/server.mjs"
        self.graph.parent.mkdir(parents=True)
        self.server.parent.mkdir(parents=True)
        self.index = {"structuredContent": {"status": "indexed", "project": "runner_probe"}}
        self.search = {
            "structuredContent": {
                "cols": ["name", "label", "lines", "in", "out"],
                "groups": [{"file": "marker.ts", "rows": [["runnerContextMarker", "Function", "1-1", 0, 0]]}],
            }
        }
        self.init = {
            "protocolVersion": "2025-03-26",
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "context-mode", "version": "dev"},
        }
        self.stats = {"content": [{"type": "text", "text": "ctx_stats: 0% kept out all-time, 0% this session."}]}

    def launch(self, *args, change=""):
        self.graph.write_text(
            "#!/usr/bin/env python3\nimport json, sys\n"
            f'print(json.dumps({self.index!r} if sys.argv[-2] == "index_repository" else {self.search!r}))\n'
        )
        self.graph.chmod(0o700)
        self.server.write_text(
            """
import { createInterface } from 'node:readline';
const replies = """
            + json.dumps([None, self.init, self.stats])
            + """;
for await (const line of createInterface({input: process.stdin})) {
  const {id} = JSON.parse(line);
  if (!id) continue;
  const reply = {jsonrpc: '2.0', id, result: replies[id]};
  """
            + change
            + """
  console.log(JSON.stringify(reply));
}
"""
        )
        return subprocess.run(
            [sys.executable, "-B", PROBE, *args],
            timeout=12,
            env={"HOME": str(self.home), "PATH": os.environ["PATH"]},
            capture_output=True,
            text=True,
        )

    def degraded(self, stage, *args, change=""):
        result = self.launch(*args, change=change)
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertNotIn("private-marker", result.stdout + result.stderr)
        receipt = json.loads(result.stdout)
        self.assertEqual((receipt["state"], receipt["stage"]), ("degraded", stage))

    def test_valid_fixture(self):
        result = self.launch()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)["state"], "verified")

    def test_index_error_overrides_status(self):
        self.index["isError"] = True
        self.degraded("graph-index")

    def test_search_requires_exact_row(self):
        self.search["structuredContent"]["groups"][0]["file"] = "elsewhere.ts"
        self.degraded("graph-search")
        self.search["structuredContent"] = {"message": "runnerContextMarker"}
        self.degraded("graph-search")

    def test_overflowing_rpc_number(self):
        self.degraded(
            "context-initialize",
            change="""console.log(JSON.stringify(reply).replace('"result":','"x":1e999,"result":'));continue;""",
        )

    def test_invalid_protocol_and_id(self):
        for change in ["reply.id = true", "reply.jsonrpc = '1.0'", "reply.error = {message:'private-marker'}"]:
            with self.subTest(change=change):
                self.degraded("context-initialize", change=change)

    def test_capability_negotiation(self):
        self.init["capabilities"] = {}
        self.degraded("context-initialize")

    def test_stats_require_meaningful_text(self):
        self.stats["content"][0]["text"] = "private-marker"
        self.degraded("context-stats")

    def test_bad_envelope_has_safe_receipt(self):
        self.degraded("context-initialize", change="console.log('null'); break;")

    def test_untrusted_receipt_never_selects_executable(self):
        receipt = self.home / "rtk.json"
        receipt.write_text(
            json.dumps(
                {
                    "binary": {
                        "state": "installed",
                        "edition": "rtk-oss",
                        "path": "/nonexistent/rtk",
                        "version": "old",
                    }
                }
            )
        )
        self.degraded("rtk-provenance", "--rtk-readiness", receipt)

    def test_stats_diagnostic_is_not_a_measurement(self):
        self.stats["content"][0]["text"] = "ctx_stats: unknown field"
        self.degraded("context-stats")

    def test_notifications_and_duplicate_keys(self):
        change = "console.log(JSON.stringify({jsonrpc:'2.0',method:'notifications/message',params:{}}));"
        self.assertEqual(self.launch(change=change).returncode, 0)
        self.degraded(
            "context-initialize",
            change="""
          console.log(JSON.stringify(reply).replace('"id":1', '"id":0,"id":1')); break;
        """,
        )

    def test_early_stats_cannot_satisfy_later_request(self):
        self.degraded(
            "context-initialize",
            change="""
          if (id === 1) {
            const stats = {jsonrpc: '2.0', id: 2, result: replies[2]};
            console.log([reply, stats].map(value => JSON.stringify(value)).join('\\n'));
            continue;
          }
        """,
        )

    def test_oversized_frame(self):
        self.degraded("context-initialize", change="reply.padding = 'a'.repeat(1024 * 1024);")

    def test_early_stats_prefix_cannot_satisfy_later_request(self):
        self.degraded(
            "context-stats",
            change=r"""
          if (id === 1) {
            process.stdout.write(JSON.stringify(reply) + '\n{"jsonrpc":"2.0","id":2,');
          } else {
            console.log('"result":' + JSON.stringify(reply.result) + '}');
          }
          continue;
        """,
        )

    def test_split_notification_can_finish_before_the_actual_stats(self):
        result = self.launch(
            change=r"""
          if (id === 1) {
            process.stdout.write(JSON.stringify(reply) + '\n{"jsonrpc":"2.0",');
            continue;
          }
          console.log('"method":"notifications/message","params":{}}');
        """
        )
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_stats_cannot_hide_malformed_items_or_an_error(self):
        good = self.stats
        for stats in [
            {**good, "error": "private-marker"},
            {"content": good["content"] * 2},
            {"content": [*good["content"], None]},
            {"content": [*good["content"], {"type": "text", "text": 42}]},
            {"content": [*good["content"], {"type": "text", "text": "ctx_stats: private-marker"}]},
        ]:
            with self.subTest(stats=stats):
                self.stats = stats
                self.degraded("context-stats")
