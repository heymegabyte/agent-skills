"""Exercise the local RTK collector and both aggregate paths with synthetic records."""

from contextlib import closing
import importlib.util
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "rtk-metrics.py"
SPEC = importlib.util.spec_from_file_location("metrics_totals", SCRIPT)
metrics = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(metrics)


class MetricsTotals(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def fleet(self, entry, adapter):
        path = self.root / "record.json"
        path.write_text(json.dumps({
            "runId": "demo", "compute": [entry],
            "rtkReceipts": [{"harness": "opencode", "adapterObservations": adapter}],
        }))
        return metrics.summarize_fleet_records([path])

    def journal(self, entry, trace="a" * 32):
        path = self.root / "journal.sqlite"
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE receipts(sequence INTEGER PRIMARY KEY, stream TEXT, payload TEXT)")
            for stream, extra in [("langfuse", entry), ("eight-pillar", {})]:
                body = json.dumps({"traceId": trace, "adapterSha256": "b" * 64, **extra}, ensure_ascii=False)
                db.execute("INSERT INTO receipts(stream, payload) VALUES (?, ?)", (stream, body))
            db.commit()
        path.chmod(0o600)
        return metrics.summarize_telemetry_journal(path)

    def test_partial_usage_survives_round_trip(self):
        tokens = {"input": 8, "output": 2, "total": 10, "reasoning": 0, "cache": {"read": 0, "write": 0}}
        events = [{"type": "step_finish", "part": {"id": str(i), "sessionID": "sample",
                                                  "tokens": tokens if i == 0 else {}}} for i in range(3)]
        adapter, usage = metrics.collect_events(events + [events[0]])
        entry = {"runId": "demo", "runtime": "opencode", "rtkProviderUsage": usage}
        self.assertEqual((usage["observed_steps"], usage["steps_missing_usage"]), (1, 2))
        fleet = self.fleet(entry, adapter)
        self.assertEqual(fleet["opencode_provider_step_coverage"],
                         {"runs_observed": 1, "steps": 3, "steps_missing_usage": 2})
        self.assertEqual(fleet["opencode_provider_usage"], {"runs": 1, **usage})
        self.assertEqual(self.journal(entry)["opencode_provider_usage"], {"runs_observed": 1, "totals": usage})
        for changed in ({"observed_steps": 0}, {"steps_missing_usage": True}):
            self.assertIsNone(metrics.validated_opencode_usage({**entry, "rtkProviderUsage": {**usage, **changed}}))

    def test_impossible_command_partition_is_unknown(self):
        for total, missing in [(0, 1), (1, 1), (1, 2)]:
            with self.subTest(total=total, missing=missing):
                result = self.fleet({}, {"bash_tool_events": total, "missing_receipts": missing,
                                         "classifications": {"filtered": min(total, 1)}})
                self.assertEqual(result["confirmed_eligible_commands"], 0)
                self.assertEqual(result["observed_missing_receipts"], 0)
                self.assertEqual(result["runs_with_unknown_bash_coverage"], 1)
                self.assertEqual(result["runs_with_zero_observed_bash_events"], 0)

    def test_native_errors_and_classifications_must_fit_together(self):
        adapter = {"bash_tool_events": 2, "native_bash_errors_without_receipt": 1,
                   "native_truncated_bash_events": 1, "classifications": {"filtered": 1}}
        result = self.fleet({}, adapter)
        self.assertEqual(result["confirmed_eligible_commands"], 1)
        self.assertEqual(result["native_truncated_bash_events"], 1)
        self.assertEqual(result["observed_native_bash_errors_without_receipt"], 1)
        result = self.fleet({}, {**adapter, "bash_tool_events": 1})
        self.assertEqual(result["runs_with_unknown_bash_coverage"], 1)
        self.assertEqual(result["confirmed_eligible_commands"], 0)
        self.assertEqual(result["observed_native_bash_errors_without_receipt"], 0)

    def test_family_breakdown_cannot_exceed_unqualified_commands(self):
        result = self.fleet({}, {"bash_tool_events": 1, "classifications": {"unqualified": 1},
                                 "unqualified_by_raw_bytes": [
                                     {"family": family, "commands": 1, "raw_bytes": 10}
                                     for family in ("git", "rg")]})
        self.assertEqual(result["unqualified_by_raw_bytes"], [])
        self.assertEqual(result["classifications"]["unqualified"], 1)

    def test_journal_byte_limit_counts_multibyte_data(self):
        with self.assertRaises(ValueError):
            self.journal({"padding": "界" * 350000})

    def test_zero_trace_is_not_a_pair(self):
        result = self.journal({}, trace="0" * 32)
        self.assertEqual(result["retained_rows"], 2)
        self.assertEqual(result["paired_gateway_traces"], 0)
