import json
import runpy
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

READER = runpy.run_path(str(Path(__file__).resolve().parents[1] / "rtk-codex-graph-receipt.py"))
EXPORTER = runpy.run_path(str(Path(__file__).resolve().parents[1] / "rtk-codex-graph-cloud.py"))
RUN = "a0000000-0000-0000-0000-000000000001"
STAMP = "179622554496676561"


class CodexGraphReceiptTest(unittest.TestCase):
    def test_projects_only_bound_counters_and_rejects_foreign_graph_receipt(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            admissions = root / "admissions"
            logs = root / "logs"
            run = logs / RUN
            for path in (admissions, logs, run):
                path.mkdir(mode=0o700)

            def write(path, value):
                path.write_text(json.dumps(value))
                path.chmod(0o600)

            binding = {
                "checkout": "/private/checkout",
                "checkpointId": "checkpoint",
                "repoId": "repo",
                "taskId": "task",
            }
            write(admissions / f"{RUN}.json", {**binding, "model": "codex", "runId": RUN})
            graph = admissions / f"{RUN}.graph-receipt.json"
            write(graph, binding)
            write(admissions / f"{RUN}.terminal.json", {**binding, "runId": RUN, "exitCode": 0})
            marker = admissions / f"{RUN}.consumed"
            marker.touch(mode=0o600)
            write(run / f"langfuse-delivery-{STAMP}.json", {"traceId": "a" * 32})
            counts = dict.fromkeys(READER["COUNTS"], 0)
            counts.update(completed_command_events=2, explicit_rtk_eligible=1, exact_output=1)
            write(
                run / f"compute-{STAMP}.json",
                {
                    "runId": RUN,
                    "runtime": "codex",
                    "requestedRuntime": "codex",
                    "exitCode": 0,
                    "durationSeconds": 1.5,
                    "codexCommandObservations": counts,
                    "events": ["private tool output"],
                    "rtkCodexEstimates": dict.fromkeys(READER["METRICS"]["FIELDS"].values(), 1),
                    "rtkCodexCollector": {
                        "rtk_version": "1.3.0",
                        "policy_sha256": "a" * 64,
                        "private_path": "/private/log",
                    },
                },
            )

            (receipt,) = READER["project"](root, RUN)
            self.assertEqual(receipt["observations"], counts)
            self.assertEqual(receipt["start_ns"], "1796225544966076561")
            terminal_mtime = (admissions / f"{RUN}.terminal.json").stat().st_mtime_ns
            self.assertEqual(READER["discover"](root, terminal_mtime), [receipt])
            self.assertEqual(READER["discover"](root, terminal_mtime + 1), [])
            self.assertIsNone(receipt["provider_usage"])
            self.assertNotIn("private", json.dumps(receipt))
            payload = EXPORTER["otlp"](EXPORTER["validated"]({**receipt, "events": ["private"]}))
            self.assertNotIn(b"private", payload)
            self.assertIn(b"rtk.codex.explicit_rtk_eligible", payload)
            self.assertNotIn(b"rtk.codex_provider_usage", payload)
            self.assertIn(b"rtk.codex_native_estimates.estimated_tokens_saved", payload)
            self.assertIn(b"rtk.codex_collector.rtk_version", payload)
            self.assertEqual(receipt["collector_provenance"]["rtk_version"], "1.3.0")
            # The producer appends the unpadded decimal discriminator to Date.now().
            compute = json.loads((run / f"compute-{STAMP}.json").read_bytes())
            for millis, suffix in (
                (STAMP[:13], "0" + STAMP[13:]),
                (STAMP[:13], "00"),
                ("0" + STAMP[1:13], "1"),
                (STAMP[:13], "0"),
                (STAMP[:13], "999999"),
            ):
                with self.subTest(millis=millis, suffix=suffix):
                    attempt = millis + suffix
                    delivery = run / f"langfuse-delivery-{attempt}.json"
                    companion = run / f"compute-{attempt}.json"
                    write(delivery, {"traceId": "b" * 32})
                    write(companion, compute)
                    try:
                        if suffix in ("0", "999999"):
                            rows = READER["project"](root, RUN)
                            self.assertEqual(
                                [r["start_ns"] for r in rows],
                                sorted([receipt["start_ns"], STAMP[:13] + suffix.zfill(6)]),
                            )
                        else:
                            with self.assertRaisesRegex(ValueError, "attempt identity"):
                                READER["project"](root, RUN)
                            self.assertEqual(READER["discover"](root, 0), [])
                    finally:
                        delivery.unlink()
                        companion.unlink()

            write(admissions / f"{RUN}.json", {**binding, "model": "codex", "runId": RUN, "taskId": "foreign"})
            with self.assertRaisesRegex(ValueError, "host admission"):
                READER["project"](root, RUN)
