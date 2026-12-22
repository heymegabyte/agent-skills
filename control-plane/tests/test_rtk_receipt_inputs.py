import contextlib
import hashlib
import io
import json
import runpy
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
graph = runpy.run_path(str(ROOT / "rtk-opencode-graph-receipt.py"))
paper = runpy.run_path(str(ROOT / "rtk-paperclip-opencode-receipt.py"))
validate = runpy.run_path(str(ROOT / "rtk-opencode-graph-cloud.py"))["validated"]
RUN = "4f3e6640-7ba7-41d5-b3f0-732bc1840499"


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.run = self.root / RUN
        self.run.mkdir(mode=0o700)

    def paper_log(self):
        event = {
            "type": "tool_use",
            "part": {
                "tool": "bash",
                "id": "part",
                "sessionID": "session",
                "state": {"status": "completed", "metadata": {"exit": 0}},
            },
        }
        data = (json.dumps({"stream": "stdout", "chunk": json.dumps(event)}) + "\n").encode()
        log = self.run / RUN / f"{RUN}.ndjson"
        log.parent.mkdir()
        log.touch(mode=0o600)
        log.write_bytes(data)
        return {
            "run_id": RUN,
            "agent_id": RUN,
            "company_id": RUN,
            "status": "succeeded",
            "log_ref": str(log.relative_to(self.root)),
            "log_bytes": len(data),
            "log_sha256": hashlib.sha256(data).hexdigest(),
            "model_route": "deepseek/deepseek-chat",
            "start_ns": "1796217015894152384",
            "duration_ms": 10,
        }

    def test_bash_only_cloud_import(self):
        receipt = paper["project"](self.paper_log(), self.root)
        imported = validate(receipt, paperclip=True)
        self.assertEqual(imported["observations"]["bash_tool_events"], 1)
        self.assertEqual(imported["provider_usage"], {})

    def test_symlinked_parent_even_inside_root(self):
        row = self.paper_log()
        target = self.run.rename(self.root / "alias")
        self.run.symlink_to(target)
        with self.assertRaises((OSError, ValueError)):
            paper["project"](row, self.root)

    def test_exact_run(self):
        main = paper["main"]
        with (
            patch.dict(main.__globals__, load_records=lambda *_: [{"run_id": "other"}], project=lambda *_: {}),
            patch.object(sys, "argv", ["receipt", "--run-id", RUN]),
            contextlib.redirect_stdout(io.StringIO()) as out,
            contextlib.redirect_stderr(io.StringIO()),
        ):
            with self.assertRaises(SystemExit) as error:
                main()
            self.assertEqual(error.exception.code, 1)
            self.assertFalse(out.getvalue())

    def attempt(self, stamp="1796217015894152384", trace="a" * 32):
        data = {
            "runId": RUN,
            "runtime": "opencode",
            "modelRoute": "litellm/deepseek-v4-pro",
            "exitCode": 0,
            "durationSeconds": 0.0001,
            "rtkProvenance": {"policy_sha256": "b" * 64, "rtk_version": "1.2.3"},
            "rtkObservations": dict.fromkeys(graph["COUNTERS"], 0),
        }
        for name, body in [("compute", data), ("langfuse-delivery", {"traceId": trace})]:
            path = self.run / f"{name}-{stamp}.json"
            path.touch(mode=0o600)
            path.write_text(json.dumps(body))

    def test_batch_skips_duplicate_run(self):
        row = self.paper_log()
        main = paper["main"]
        with (
            patch.dict(main.__globals__, load_records=lambda *_: [row, row]),
            patch.object(sys, "argv", ["receipt", "--lookback-hours", "1"]),
            patch.object(Path, "home", return_value=self.root),
            contextlib.redirect_stdout(io.StringIO()) as out,
        ):
            log_root = self.root / ".paperclip/instances/default/data/run-logs"
            log_root.mkdir(parents=True)
            self.run.rename(log_root / RUN)
            main()
        batch = json.loads(out.getvalue())
        self.assertEqual(batch["skipped"], 1)
        self.assertEqual([item["run_id"] for item in batch["receipts"]], [RUN])

    def test_consumed_marker_and_repeated_trace_across_runs(self):
        logs = self.root / "worker-logs"
        admissions = self.root / "admissions"
        logs.mkdir()
        admissions.mkdir()
        self.attempt()
        first = self.run.rename(logs / RUN)
        marker = admissions / f"{RUN}.consumed"
        marker.touch(mode=0o600)
        self.assertEqual(len(graph["discover"](logs, 0)), 1)
        marker.write_text("unexpected")
        with self.assertRaisesRegex(ValueError, "marker"):
            graph["discover"](logs, 0)
        marker.write_bytes(b"")
        other = RUN[:-1] + "8"
        second = logs / other
        second.mkdir(mode=0o700)
        for path in first.iterdir():
            dest = second / path.name
            dest.touch(mode=0o600)
            dest.write_text(path.read_text().replace(RUN, other))
        (admissions / f"{other}.consumed").touch(mode=0o600)
        with self.assertRaisesRegex(ValueError, "duplicate"):
            graph["discover"](logs, 0)

    def test_impossible_observations(self):
        self.attempt()
        compute = next(self.run.glob("compute-*.json"))
        saved = json.loads(compute.read_text())
        local = graph["project"](self.root, RUN)[0]
        remote = paper["project"](self.paper_log(), self.root)
        for overrides in (
            {"bash_tool_events": 1, "native_truncated_bash_events": 2},
            {"bash_tool_events": 1, "missing_receipts": 2},
            {"bash_tool_events": 1, "missing_receipts": 1, "confirmed_eligible_commands": 1},
            {"bash_tool_events": 1, "missing_receipts": 1, "raw_bytes_observed": 1},
            {"presentation_ms_observed": 1},
            {"presented_bytes_observed": 1, "bash_tool_events": 1},
        ):
            counts = {**local["observations"], **overrides}
            compute.write_text(json.dumps({**saved, "rtkObservations": counts}))
            with self.subTest(source="graph", counts=overrides), self.assertRaises(ValueError):
                graph["project"](self.root, RUN)
            for row, paperclip in ((local, False), (remote, True)):
                with self.subTest(paperclip=paperclip, counts=overrides), self.assertRaises(ValueError):
                    validate({**row, "observations": counts}, paperclip=paperclip)

    def test_truncation_and_provider_only_receipts(self):
        row = paper["project"](self.paper_log(), self.root)
        counts = {**row["observations"], "native_truncated_bash_events": 1}
        self.assertEqual(validate({**row, "observations": counts}, paperclip=True)["observations"], counts)
        usage = {**dict.fromkeys(graph["USAGE"], 0), "observed_steps": 1}
        empty = dict.fromkeys(graph["COUNTERS"], 0)
        result = validate({**row, "observations": empty, "provider_usage": usage}, paperclip=True)
        self.assertEqual(result["provider_usage"], usage)

    def test_short_run_import(self):
        self.attempt()
        self.assertEqual(validate(graph["project"](self.root, RUN)[0])["duration_ms"], 1)

    def test_duplicate_trace(self):
        self.attempt()
        self.attempt("1796217015894152385")
        with self.assertRaises(ValueError):
            graph["project"](self.root, RUN)

    def test_invalid_span(self):
        self.attempt(trace="0" * 16 + "a" * 16)
        with self.assertRaises(ValueError):
            graph["project"](self.root, RUN)

    def test_duplicate_nested_keys(self):
        path = self.run / "data.json"
        path.touch(mode=0o600)
        path.write_text('{"nested":{"value":1,"value":2}}')
        with self.assertRaises(ValueError):
            graph["read_private"](path)


if __name__ == "__main__":
    unittest.main()
