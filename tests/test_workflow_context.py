"""Offline workflow evidence tests using a real stdio subprocess."""

import importlib.util
import io
import json
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path

MODULE = Path(__file__).resolve().parents[1] / "bin" / "workflow_context.py"
spec = importlib.util.spec_from_file_location("workflow_context", MODULE)
context = importlib.util.module_from_spec(spec)
spec.loader.exec_module(context)

SERVER = r"""
import { createInterface } from 'node:readline';
const mode = new URL(import.meta.url).pathname.split('/').pop();
const send = message => console.log(JSON.stringify({jsonrpc:'2.0', ...message}));
const text = text => ({type:'text', text});
for await (const {id, method, params, result} of stream()) {
  if (id === 'check' && result && Object.keys(result).length === 0) {
    send({id:3, result:{content:[text('after ping')]}});
    continue;
  }
  if (method === 'initialize') {
    send({id, result:{protocolVersion: mode === 'version.mjs' ? 'unknown' : params.protocolVersion,
      capabilities:{tools:{}}, serverInfo:{name:'test', version:'1'}}});
  } else if (method === 'tools/call' && params.name === 'ctx_index') {
    send({id, result:{content:[text('indexed')]}});
  } else if (method === 'tools/call') {
    send({method:'notifications/message', params:{level:'info', data:'hello'}});
    if (mode === 'ping.mjs') {
      send({id:'check', method:'ping'});
      continue;
    }
    const answer = {id, result:{content:[text('marker')]}};
    if (mode === 'bad.mjs') answer.result.content = [null];
    if (mode === 'oversize.mjs') answer.result.content = [text('x'.repeat(1200000))];
    if (mode === 'invalid.mjs') answer.jsonrpc = '1.0';
    if (mode === 'mixed.mjs') answer.error = {code:-32603, message:'failed'};
    if (mode === 'large.mjs') answer.result.content = [text('x'.repeat(80000) + '\nmarker detail')];
    if (mode === 'slow.mjs') setInterval(() => {}, 1000);
    send(answer);
  }
}
async function* stream() {
  for await (const line of createInterface({input:process.stdin})) yield JSON.parse(line);
}
"""


class WorkflowContextTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.workspace = Path(temporary.name).resolve()
        self.artifact = self.workspace / "fixture.txt"
        self.artifact.write_text("fallback copy")

    def inspect(self, mode):
        server = self.workspace / f"{mode}.mjs"
        server.write_text(SERVER)
        state = self.workspace / "private"
        with redirect_stderr(io.StringIO()):
            report = context.inspect_file(
                self.artifact, self.workspace, state, server, ["marker"], budget=32, timeout=6
            )
        self.assertEqual(list(state.iterdir()), [])
        return report

    def test_invalid_frames_use_the_original_file(self):
        for mode in ("version", "bad", "invalid", "mixed", "oversize"):
            with self.subTest(mode=mode):
                report = self.inspect(mode)
                self.assertEqual(report["route"], "bounded_read")
                self.assertEqual(report["excerpt"], "fallback copy")
                self.assertIn("bounded_read", report["fallbackBanner"])

    def test_ping_does_not_replace_the_pending_result(self):
        report = self.inspect("ping")
        self.assertEqual(report["excerpt"], "after ping")

    def test_large_frame_keeps_focused_excerpt(self):
        report = self.inspect("large")
        self.assertEqual(report["route"], "context_mode")
        self.assertIn("marker detail", report["excerpt"])
        self.assertLessEqual(len(json.dumps(report["excerpt"])) - 2, 32)
        self.assertEqual(report["notices"][0]["kind"], "output_limit")

    def test_shutdown_grace_does_not_replace_success(self):
        report = self.inspect("slow")
        self.assertEqual(report["route"], "context_mode")
        self.assertEqual(report["excerpt"], "marker")

    def test_relative_traceback_skips_vendor_and_external_frames(self):
        self.artifact.write_text(
            'Traceback (most recent call last):\n  File "src/main.py", line 7\n'
            '  File "site-packages/lib.py", line 2\n  File "../other.py", line 1\n'
            "ValueError: invalid\n"
        )
        self.assertEqual(
            context.first_diagnostic(self.artifact, self.workspace),
            {
                "kind": "failure",
                "path": "src/main.py",
                "line": 7,
                "message": "invalid",
            },
        )

    def test_deletion_uses_old_location(self):
        self.artifact.write_text("diff --git a/gone b/gone\n--- a/gone\n+++ /dev/null\n@@ -1 +0,0 @@\n-old\n")
        self.assertEqual(
            context.first_diagnostic(self.artifact, self.workspace), {"kind": "diff", "path": "gone", "line": 1}
        )


if __name__ == "__main__":
    unittest.main()
