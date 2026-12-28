"""Exercise the local RTK collector and both aggregate paths with synthetic records."""

import importlib.util
import json
import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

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
        path.write_text(
            json.dumps(
                {
                    "runId": "demo",
                    "compute": [entry],
                    "rtkReceipts": [{"harness": "opencode", "adapterObservations": adapter}],
                }
            )
        )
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
        events = [
            {"type": "step_finish", "part": {"id": str(i), "sessionID": "sample", "tokens": tokens if i == 0 else {}}}
            for i in range(3)
        ]
        adapter, usage = metrics.collect_events([*events, events[0]])
        entry = {"runId": "demo", "runtime": "opencode", "rtkProviderUsage": usage}
        self.assertEqual((usage["observed_steps"], usage["steps_missing_usage"]), (1, 2))
        fleet = self.fleet(entry, adapter)
        self.assertEqual(
            fleet["opencode_provider_step_coverage"], {"runs_observed": 1, "steps": 3, "steps_missing_usage": 2}
        )
        self.assertEqual(fleet["opencode_provider_usage"], {"runs": 1, **usage})
        self.assertEqual(self.journal(entry)["opencode_provider_usage"], {"runs_observed": 1, "totals": usage})
        for changed in ({"observed_steps": 0}, {"steps_missing_usage": True}):
            self.assertIsNone(metrics.validated_opencode_usage({**entry, "rtkProviderUsage": {**usage, **changed}}))

    def test_impossible_command_partition_is_unknown(self):
        for total, missing in [(0, 1), (1, 1), (1, 2)]:
            with self.subTest(total=total, missing=missing):
                result = self.fleet(
                    {},
                    {
                        "bash_tool_events": total,
                        "missing_receipts": missing,
                        "classifications": {"filtered": min(total, 1)},
                    },
                )
                self.assertEqual(result["confirmed_eligible_commands"], 0)
                self.assertEqual(result["observed_missing_receipts"], 0)
                self.assertEqual(result["runs_with_unknown_bash_coverage"], 1)
                self.assertEqual(result["runs_with_zero_observed_bash_events"], 0)

    def test_native_errors_and_classifications_must_fit_together(self):
        adapter = {
            "bash_tool_events": 2,
            "native_bash_errors_without_receipt": 1,
            "native_truncated_bash_events": 1,
            "classifications": {"filtered": 1},
        }
        result = self.fleet({}, adapter)
        self.assertEqual(result["confirmed_eligible_commands"], 1)
        self.assertEqual(result["native_truncated_bash_events"], 1)
        self.assertEqual(result["observed_native_bash_errors_without_receipt"], 1)
        result = self.fleet({}, {**adapter, "bash_tool_events": 1})
        self.assertEqual(result["runs_with_unknown_bash_coverage"], 1)
        self.assertEqual(result["confirmed_eligible_commands"], 0)
        self.assertEqual(result["observed_native_bash_errors_without_receipt"], 0)

    def test_family_breakdown_cannot_exceed_unqualified_commands(self):
        result = self.fleet(
            {},
            {
                "bash_tool_events": 1,
                "classifications": {"unqualified": 1},
                "unqualified_by_raw_bytes": [
                    {"family": family, "commands": 1, "raw_bytes": 10} for family in ("git", "rg")
                ],
            },
        )
        self.assertEqual(result["unqualified_by_raw_bytes"], [])
        self.assertEqual(result["classifications"]["unqualified"], 1)

    def test_journal_byte_limit_counts_multibyte_data(self):
        with self.assertRaises(ValueError):
            self.journal({"padding": "界" * 350000})

    def test_zero_trace_is_not_a_pair(self):
        result = self.journal({}, trace="0" * 32)
        self.assertEqual(result["retained_rows"], 2)
        self.assertEqual(result["paired_gateway_traces"], 0)

    def test_duplicate_identity_requires_equivalent_observations(self):
        tokens = {"input": 2, "output": 1, "total": 3, "reasoning": 0, "cache": {"read": 0, "write": 0}}
        part = {"sessionID": "private-session", "id": "private-id", "tokens": tokens}
        event = {"type": "step_finish", "part": part}
        replay = dict(event, timestamp=100, part=dict(reversed(list(part.items()))))
        self.assertEqual(metrics.collect_events([event, replay]), metrics.collect_events([event]))
        for other in [
            dict(event, part=dict(part, tokens=dict(tokens, input=20))),
            dict(event, part=dict(part, tokens=dict(tokens, output=True))),
            dict(event, type="tool_use"),
        ]:
            for pair in ([event, other], [other, event]):
                with self.assertRaisesRegex(ValueError, "^conflicting duplicate event$"):
                    metrics.collect_events(pair)

    def test_conflicting_receipts_and_routes_are_not_counted(self):
        part = {"sessionID": "s", "id": "p", "tool": "bash", "state": {"metadata": {"exit": 0}}}
        event = {"type": "tool_use", "part": part}
        other = dict(event, part=dict(part, state={"metadata": {"exit": 1}}))
        with self.assertRaisesRegex(ValueError, "conflicting duplicate"):
            metrics.collect_events([event, other])
        step = {"type": "step_finish", "part": part, "native_route": ("provider", "model")}
        with self.assertRaisesRegex(ValueError, "conflicting duplicate"):
            metrics.collect_events([step, dict(step, native_route=("provider", "other"))], include_children=True)
        distinct = dict(event, part=dict(part, sessionID="other"))
        observations, _ = metrics.collect_events([event, distinct], include_children=True)
        self.assertEqual(observations["bash_tool_events"], 2)

    def test_event_reader_rejects_ambiguous_fields_even_inside_chunks(self):
        path = self.root / "events"
        path.touch(mode=0o600)
        row = '{"type":"step_finish","part":{"id":"private","id":"other","sessionID":"session"}}'
        path.write_text(row)
        with self.assertRaisesRegex(ValueError, "^duplicate event field$"):
            list(metrics.read_events(path))
        path.write_text(json.dumps({"stream": "stdout", "chunk": "launcher notice\n" + row}))
        with self.assertRaisesRegex(ValueError, "^duplicate event field$"):
            list(metrics.read_paperclip_opencode_log(path))

    def test_metric_dimensions_must_agree(self):
        for values in ([], [1, 2]):
            with self.assertRaisesRegex(ValueError, "inconsistent metric dimensions"):
                metrics._counter_map(("count",), values)
        self.assertEqual(metrics._counter_map(("count",), [0]), {"count": 0})

    def test_fleet_denies_ambiguous_identities_and_counters(self):
        path = self.root / "record.json"
        for raw in (
            '{"runId":"private","runId":"visible"}',
            r'{"runId":"x","compute":[{"runId":"private","run\u0049d":"x"}]}',
            '{"runId":"x","compute":[{"events":[{"usage":{"input_tokens":1,"input_tokens":2}}]}]}',
            '{"runId":"x","value":NaN}',
            '{"runId":"x","value":1e999}',
            '{"runId":"   "}',
        ):
            with self.subTest(raw=raw):
                path.write_text(raw)
                with self.assertRaises(ValueError):
                    metrics.summarize_fleet_records([path])

    def test_journal_denies_repeated_trace(self):
        path = self.root / "journal.sqlite"
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE receipts(sequence INTEGER PRIMARY KEY, stream TEXT, payload TEXT)")
            payload = '{"traceId":"private","traceId":"' + "a" * 32 + '"}'
            db.execute("INSERT INTO receipts(stream, payload) VALUES ('langfuse', ?)", (payload,))
            db.commit()
        path.chmod(0o600)
        with self.assertRaisesRegex(ValueError, "^duplicate event field$"):
            metrics.summarize_telemetry_journal(path)

    def test_codex_cannot_replace_command_exit(self):
        for retained in (True, False):
            item = {
                "type": "CommandExecution" if retained else "command_execution",
                "status": "completed",
                "exit_code": 0,
            }
            event = {"type": "item.completed", "item": item}
            if retained:
                event = {"type": "event_msg", "payload": {"type": "item_completed", "item": item}}
            valid = json.dumps(event)
            conflict = valid.replace('"exit_code": 0', '"exit_code": 1, "exit_code": 0')
            with self.subTest(retained=retained):
                result = metrics.collect_codex_commands([conflict, valid], retained=retained)
                counts = result["command_observations"] if retained else result
                self.assertEqual(counts["completed_command_events"], 1)

    def test_claude_conflicting_usage_cannot_replace_a_counter(self):
        session = "12345678-1234-1234-1234-123456789012"
        (self.root / "rtk-claude-recovery" / session).mkdir(parents=True, mode=0o700)
        path = self.root / (session + ".jsonl")
        usage = dict.fromkeys(metrics.CLAUDE_USAGE_FIELDS, 1)
        valid = json.dumps({"type": "assistant", "sessionId": session, "message": {"id": "a", "usage": usage}})
        conflict = valid.replace('"id": "a"', '"id": "b"').replace(
            '"input_tokens": 1', '"input_tokens": 9, "input_tokens": 1'
        )
        path.write_text(conflict + "\n" + valid + "\n")
        path.chmod(0o600)
        result = metrics.retained_claude_usage(self.root, path)
        self.assertEqual(result["totals"], usage)
        self.assertEqual(result["malformed_rows"], 1)

    def test_cli_suppresses_partial_totals_and_private_diagnostics(self):
        import subprocess
        import sys

        good = self.root / "valid.json"
        good.write_text('{"runId":"good","latency":1.25}')
        bad = self.root / "invalid.json"
        bad.write_text('{"runId":"private-marker","runId":"other"}')
        cmd = [sys.executable, str(SCRIPT), "--fleet-record", str(good)]
        self.assertEqual(json.loads(subprocess.check_output(cmd))["runs"], 1)
        result = subprocess.run([*cmd, "--fleet-record", str(bad)], capture_output=True)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(result.stdout, b"")
        self.assertNotIn(b"private-marker", result.stderr)
        self.assertNotIn(b"Traceback", result.stderr)
