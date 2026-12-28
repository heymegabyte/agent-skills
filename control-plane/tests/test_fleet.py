"""Integration tests use real git remotes/worktrees and a controlled agent process."""
import contextlib
import hashlib
import io
import json
import multiprocessing
import os
import runpy
from pathlib import Path
import subprocess
import sqlite3
import sys
import tempfile
import time
import unittest
import uuid
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import fleet


def invoke(repo, queue, ai, path):
    fleet.AI = Path(ai)
    os.environ['PATH'] = path
    with contextlib.redirect_stdout(io.StringIO()):
        queue.put(fleet.run(repo, timeout=15))


class GraphDispatchTests(unittest.TestCase):
    def test_prepared_dispatch_cli_preserves_identity_and_rejects_duplicate(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            run_id = str(uuid.uuid4())
            sdk = root / 'sdk.mjs'
            sdk.write_text("""
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
export async function callGatewayFromCli(method, options, params) {
  assert.equal(method, 'agent');
  assert.equal(options.expectUrl, 'ws://127.0.0.1:36785');
  assert.equal(params.message, 'fixture prompt');
  assert.equal(params.agentId, 'graph');
  assert.ok(!('model' in params));
  const record = JSON.parse(await readFile(new URL(params.idempotencyKey + '.json', import.meta.url)));
  assert.equal(record.sessionKey, params.sessionKey);
  return { runId: params.idempotencyKey, status: 'ok' };
}
""")
            prompt = root / 'prompt.md'
            prompt.write_text('fixture prompt')
            request = root / 'request.json'
            request.write_text(json.dumps({
                'gatewaySdk': str(sdk), 'gatewayUrl': 'ws://127.0.0.1:36785',
                'admissionRoot': str(root), 'promptPath': str(prompt), 'agentId': 'graph', 'timeoutSec': 15,
                'admission': {
                    'runId': run_id, 'sessionKey': 'agent:graph:' + run_id, 'statePath': str(root / 'state.json'),
                    'checkout': str(root / 'workspace'), 'durableRunId': 'fixture', 'dispatchId': 'fixture',
                    'leaseId': 'fixture', 'checkpointId': 'fixture', 'repoId': 'fixture', 'taskId': 'fixture',
                    'attempt': 1, 'expiresAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 60)),
                },
            }))
            command = [sys.executable, '-B', str(fleet.ROOT / 'control-plane/fleet.py'),
                       'dispatch-graph', '--request', str(request)]
            accepted = subprocess.run(command, capture_output=True, text=True, timeout=10)
            self.assertEqual(accepted.returncode, 0, accepted.stderr)
            self.assertEqual(json.loads(accepted.stdout), {'runId': run_id, 'status': 'ok'})
            duplicate = subprocess.run(command, capture_output=True, text=True, timeout=10)
            self.assertEqual(duplicate.returncode, 1)
            self.assertEqual(duplicate.stdout, '')
            self.assertIn('EEXIST', duplicate.stderr)


class RtkReceiptTests(unittest.TestCase):
    def test_telemetry_journal_counts_only_unique_gateway_pairs(self):
        with tempfile.TemporaryDirectory() as directory:
            journal = Path(directory) / 'telemetry.sqlite'
            usage = {'observed_steps': 1, 'steps_missing_usage': 0, 'input': 100,
                     'output': 9, 'reasoning': 0, 'total': 109, 'cache_read': 12, 'cache_write': 0}
            codex = {'completed_command_events': 3, 'explicit_rtk_eligible': 1, 'raw_eligible': 1,
                     'exact_output': 1, 'failed_or_declined': 0, 'unknown': 0}
            codex_usage = {'input_tokens': 20, 'cached_input_tokens': 10, 'cache_write_input_tokens': 0,
                           'output_tokens': 3, 'reasoning_output_tokens': 1}
            estimates = {'tracked_commands': 2, 'estimated_input_tokens': 50, 'estimated_output_tokens': 10,
                         'estimated_tokens_saved': 40, 'tracked_time_ms': 3, 'oversized_excluded': 1}
            with contextlib.closing(sqlite3.connect(journal)) as db:
                db.execute("CREATE TABLE receipts (sequence INTEGER PRIMARY KEY, stream TEXT, payload TEXT)")
                for group, extra in (
                    ('a', {'runtime': 'opencode', 'runId': 'fixture-a', 'rtkProviderUsage': usage,
                           'rtkObservations': {'confirmed_eligible_commands': 2,
                                               'raw_bytes_observed': 900, 'presented_bytes_observed': 80}}),
                    ('b', {'runtime': 'codex', 'runId': 'fixture-b',
                           'codexCommandObservations': codex, 'codexProviderUsage': codex_usage,
                           'rtkCodexEstimates': estimates,
                           'rtkObservations': {'confirmed_eligible_commands': 0}}),
                    ('c', {'runtime': 'opencode', 'runId': 'fixture-c', 'rtkProviderUsage': usage,
                           'rtkObservations': {'confirmed_eligible_commands': 8}}),
                ):
                    first = {'traceId': group * 32, 'adapterSha256': 'd' * 64,
                             'name': 'private-journal-marker'} | extra
                    db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)",
                               ('langfuse', json.dumps(first)))
                    db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)",
                               ('eight-pillar', json.dumps({'traceId': group * 32})))
                db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)",
                           ('langfuse', json.dumps({'traceId': 'c' * 32})))
                db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)",
                           ('langfuse', json.dumps({'traceId': 'e' * 32})))
                db.commit()
            journal.chmod(0o600)
            command = [sys.executable, str(Path(fleet.__file__).with_name('rtk-metrics.py')),
                       '--telemetry-journal', str(journal)]
            result = subprocess.check_output(command, text=True)
            self.assertNotIn('private-journal-marker', result)
            self.assertNotIn('a' * 32, result)
            self.assertEqual(json.loads(result), {
                'schema_version': 1, 'source': 'retained-gateway-telemetry-journal',
                'retained_rows': 8, 'gateway_traces': 3, 'paired_gateway_traces': 2,
                'gateway_traces_without_unique_pair': 1, 'traces_with_eligible_observations': 2,
                'confirmed_eligible_commands': 2, 'traces_with_byte_observations': 1,
                'observed_bytes': {'raw_bytes_observed': 900, 'presented_bytes_observed': 80},
                'opencode_provider_usage': {'runs_observed': 1, 'totals': usage},
                'codex_command_observations': {'runs_observed': 1, 'runs_without_observations': 1,
                                               'eligible_commands': 2, 'counts': codex},
                'codex_provider_usage': {'runs_observed': 1, 'totals': codex_usage},
                'codex_native_estimates': {'runs_observed': 1, 'totals': estimates},
            })
            with contextlib.closing(sqlite3.connect(journal)) as db:
                for trace in ('f' * 32, '1' * 32):
                    row = {'traceId': trace, 'adapterSha256': 'd' * 64, 'runtime': 'opencode',
                           'runId': 'duplicate-run', 'rtkProviderUsage': usage}
                    db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)", ('langfuse', json.dumps(row)))
                    db.execute("INSERT INTO receipts (stream,payload) VALUES (?,?)",
                               ('eight-pillar', json.dumps({'traceId': trace})))
                db.commit()
            result = json.loads(subprocess.check_output(command, text=True))
            self.assertEqual(result['paired_gateway_traces'], 4)
            self.assertEqual(result['opencode_provider_usage'], {'runs_observed': 1, 'totals': usage})
            journal.chmod(0o644)
            self.assertEqual(subprocess.run(command, capture_output=True).returncode, 1)

    def test_native_opencode_metrics_include_only_selected_session_tree(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            binary = root / 'rtk'
            binary.write_text('#!/bin/sh\nprintf "rtk 1.2.1\\n"\n')
            binary.chmod(0o700)
            database = root / 'opencode.db'
            with contextlib.closing(sqlite3.connect(database)) as db:
                db.executescript("""
                    CREATE TABLE session(id TEXT PRIMARY KEY, parent_id TEXT);
                    CREATE TABLE part(id TEXT, session_id TEXT, message_id TEXT, data TEXT);
                    CREATE TABLE message(id TEXT, session_id TEXT, data TEXT);
                    INSERT INTO session VALUES ('parent', NULL), ('child', 'parent'),
                        ('grandchild', 'child'), ('unrelated', NULL), ('step-only', NULL);
                """)
                state = {
                    'status': 'completed', 'output': 'private-fixture',
                    'metadata': {'emdashRtk': {'classification': 'filtered',
                                              'rawBytes': 100, 'presentedBytes': 10,
                                              'presentationMs': 1}},
                }
                for sid in ('child', 'grandchild', 'unrelated'):
                    state['metadata']['exit'] = {'child': 17, 'grandchild': True, 'unrelated': 0}[sid]
                    db.execute('INSERT INTO part VALUES (?, ?, ?, ?)', (
                        sid, sid, None, json.dumps({'type': 'tool', 'tool': 'bash', 'state': state}),
                    ))
                db.execute('INSERT INTO part VALUES (?, ?, ?, ?)', (
                    'unfinished', 'child', None,
                    json.dumps({'type': 'tool', 'tool': 'bash', 'state': {'status': 'running'}}),
                ))
                for status in ('error', 'completed'):
                    db.execute('INSERT INTO part VALUES (?, ?, ?, ?)', (
                        status, 'child', None, json.dumps({
                            'type': 'tool', 'tool': 'bash',
                            'state': {'status': status, 'metadata': None},
                        }),
                    ))
                for sid, model in (('parent', 'primary'), ('child', 'secondary'), ('unrelated', 'outside')):
                    db.execute('INSERT INTO message VALUES (?, ?, ?)', (
                        sid, sid, json.dumps({'providerID': 'provider', 'modelID': model}),
                    ))
                    db.execute('INSERT INTO part VALUES (?, ?, ?, ?)', (
                        'step-' + sid, sid, sid, json.dumps({'type': 'step-finish'}),
                    ))
                db.commit()
            metrics = Path(fleet.__file__).with_name('rtk-metrics.py')
            command = [sys.executable, str(metrics), '--rtk', str(binary),
                       '--run', 'test', '--profile', 'default', '--harness', 'opencode',
                       '--model-route', 'example', '--project', 'fixture',
                       '--opencode-session-db', str(database), '--opencode-root-session']
            output = subprocess.check_output([*command, 'parent'], text=True)
            missing = subprocess.run([*command, 'missing'], capture_output=True, text=True)
            doctor = runpy.run_path(str(metrics.with_name('rtk-doctor.py')))
            probe = doctor['inspect_opencode_session']
            self.assertEqual(probe(database, 'parent')['filtered_commands'], 2)
            self.assertEqual(probe(database, 'parent')['state'], 'verified')
            self.assertEqual(probe(database, 'missing'), {'state': 'unavailable'})
            self.assertEqual(probe(database, 'step-only')['state'], 'no-filtered-evidence')
        self.assertEqual(missing.returncode, 1)
        self.assertNotIn('private-fixture', output)
        result = json.loads(output)
        self.assertEqual(result['source'], 'opencode-native-session-tree')
        observations = result['adapter_observations']
        self.assertEqual(observations['provider_step_events'], 2)
        self.assertEqual(observations['provider_steps_missing_usage'], 2)
        self.assertIsNone(result['actual_provider_usage'])
        self.assertEqual(observations['bash_tool_events'], 4)
        self.assertEqual(observations['confirmed_eligible_commands'], 2)
        self.assertEqual(observations['raw_bytes_observed'], 200)
        self.assertEqual(observations['observed_model_routes'], [
            {'provider': 'provider', 'model': 'primary', 'steps': 1},
            {'provider': 'provider', 'model': 'secondary', 'steps': 1},
        ])
        self.assertEqual(observations['steps_missing_model_route'], 0)
        self.assertEqual(observations['unfinished_bash_parts'], 1)
        self.assertEqual(observations['native_bash_exit_counts'], {'17': 1})
        self.assertEqual(observations['bash_events_missing_native_exit'], 3)
        self.assertEqual(observations['native_bash_errors_without_receipt'], 1)
        self.assertEqual(observations['missing_receipts'], 1)


    def test_summary_reports_sanitized_cli_attempts_and_preserves_unknowns(self):
        counters = {'acceptedReply': 0, 'rejectedReply': 3, 'deadline': 1, 'rateLimited': 1}
        report = {'project': 'owner/repo', 'status': 'failure', 'objective': 'Verify fallback',
                  'runId': 'job', 'machine': 'host', 'runner': 'local', 'startedAt': '2026-11-30'}
        report['compute'] = [
            {'runtime': 'deepseek-http-fallback', 'exitCode': 0, 'cliAttemptOutcomes': counters},
            {'runtime': 'legacy', 'exitCode': 0},
            {'runtime': 'invalid', 'exitCode': 1, 'cliAttemptOutcomes': counters | {'deadline': True}},
        ]
        summary = fleet.markdown(report)
        self.assertIn('| deepseek-http-fallback | 0 | []; 0 commands | 0 accepted, 3 rejected, 1 deadline, 1 rate-limited |', summary)
        self.assertIn('| legacy | 0 | []; 0 commands | Unknown |', summary)
        self.assertIn('| invalid | 1 | []; 0 commands | Unknown |', summary)

    def test_summary_shows_receipt_coverage_without_conflating_zero_and_unknown(self):
        report = {'project': 'owner/repo', 'status': 'failure', 'objective': 'Verify receipts',
                  'runId': 'job', 'machine': 'host', 'runner': 'local', 'startedAt': '2026-11-30'}
        self.assertIn('Bash coverage is unknown', fleet.markdown(report))
        report['rtkReceipts'] = [
            {'harness': 'claude', 'adapterObservations': {
                'observed_completed_bash_payloads': 31, 'confirmed_eligible_commands': 0,
                'classifications': {'exact': 17, 'unqualified': 14},
                'raw_bytes_observed': 184455, 'presented_bytes_observed': 184455,
            }},
            {'adapterObservations': {}, 'actualProviderUsage': {'input': 42}},
        ]
        summary = fleet.markdown(report)
        self.assertIn('| Claude | 31 | 0 | 0 | Unknown | Unknown | Unknown | 184,455 | 184,455 |', summary)
        self.assertIn('| OpenCode | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown | Unknown |', summary)

    def test_summary_displays_only_bound_consistent_codex_command_counts(self):
        counts = {'completed_command_events': 9, 'explicit_rtk_eligible': 1, 'raw_eligible': 1,
                  'exact_output': 6, 'failed_or_declined': 0, 'unknown': 1}
        entry = {'runtime': 'codex', 'runId': 'job', 'codexCommandObservations': counts}
        report = {'project': 'owner/repo', 'status': 'success', 'objective': 'Verify receipts',
                  'runId': 'job', 'machine': 'host', 'runner': 'local', 'startedAt': '2026-12-02'}
        valid = fleet.markdown(dict(report, compute=[entry]))
        self.assertIn('| 9 | 1 | 1 | 6 | 0 | 1 |', valid)
        self.assertNotIn('Bash coverage is unknown', valid)
        malformed = dict(entry, codexCommandObservations=counts | {'exact_output': True})
        for entries in ([dict(entry, runId='foreign')], [entry, entry], [malformed]):
            self.assertIn('Bash coverage is unknown', fleet.markdown(dict(report, compute=entries)))

    def test_summary_preserves_backend_failure_evidence_without_duplicate_rows(self):
        failure = {'bash_tool_events': 1, 'observed_completed_bash_payloads': 0,
                   'observed_native_bash_failures': 1, 'confirmed_eligible_commands': 0}
        report = {'project': 'owner/repo', 'status': 'failure', 'objective': 'Verify failure',
                  'runId': 'job', 'machine': 'host', 'runner': 'local', 'startedAt': '2026-11-30',
                  'compute': [{'runId': 'job', 'runtime': 'claude-deepseek', 'rtkObservations': failure}]}
        row = '| Claude | 1 | 0 | Unknown | 1 | Unknown | Unknown | Unknown | Unknown |'
        backend = fleet.markdown(report)
        self.assertIn('Backend observations only', backend)
        self.assertIn(row, backend)
        self.assertNotIn('Bash coverage is unknown', backend)
        matched = report['compute'][0]
        foreign = dict(matched, runId='unrelated')
        missing = {key: value for key, value in matched.items() if key != 'runId'}
        for entries in ([foreign], [missing], [matched, matched]):
            self.assertIn('Bash coverage is unknown', fleet.markdown(dict(report, compute=entries)))
        self.assertIn(row, fleet.markdown(dict(report, compute=[foreign, matched])))
        report['rtkReceipts'] = [{'harness': 'claude', 'adapterObservations': failure}]
        summary = fleet.markdown(report)
        self.assertEqual(summary.count(row), 1)
        self.assertNotIn('Backend observations only', summary)

    def test_finalizer_restores_summary_from_saved_rtk_receipt(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            step_summary = output / 'step-summary.md'
            record = {'runId': 'test', 'project': 'owner/repo', 'status': 'failure',
                      'objective': 'Check RTK', 'machine': 'fixture', 'runner': 'test',
                      'startedAt': '2026-11-30T00:00:00Z', 'rtkReceipts': [
                          {'harness': 'claude', 'adapterObservations': {
                              'observed_completed_bash_payloads': 1,
                              'confirmed_eligible_commands': 1,
                              'classifications': {'filtered': 1},
                          }},
                      ]}
            run_file = output / 'run.json'
            run_file.write_text(json.dumps(record))
            env = os.environ | {'FLEET_OUTPUT': directory, 'GITHUB_STEP_SUMMARY': str(step_summary)}
            command = [sys.executable, str(Path(fleet.__file__).with_name('finalize.py'))]
            subprocess.run(command, env=env, check=True)
            summary = (output / 'summary.md').read_text()
            self.assertIn('| Claude | 1 | 1 | 1 |', summary)
            self.assertEqual(step_summary.read_text(), summary)
            self.assertEqual(json.loads(run_file.read_text()), record)
            subprocess.run(command, env=env, check=True)
            self.assertEqual(step_summary.read_text(), summary)

    def test_fleet_metrics_attribute_cli_attempt_counts_only_to_unique_matching_runs(self):
        zero = {'acceptedReply': 0, 'rejectedReply': 0, 'deadline': 0, 'rateLimited': 0}
        fallback = zero | {'rejectedReply': 2, 'deadline': 1}
        cases = [
            [{'runId': '0', 'cliAttemptOutcomes': zero}],
            [{'runId': '1', 'runtime': 'deepseek-http-fallback', 'cliAttemptOutcomes': fallback}],
            [{'runId': 'different', 'runtime': 'deepseek-http-fallback', 'cliAttemptOutcomes': fallback}],
            [{'runId': '3', 'runtime': 'deepseek-http-fallback', 'cliAttemptOutcomes': fallback}, {'runId': '3'}],
            [{'runId': '4', 'runtime': 'deepseek-http-fallback'}],
            [{'runId': '5', 'cliAttemptOutcomes': fallback | {'rateLimited': True}}],
        ]
        with tempfile.TemporaryDirectory() as directory:
            command = [sys.executable, str(Path(fleet.__file__).with_name('rtk-metrics.py'))]
            for index, compute in enumerate(cases):
                path = Path(directory) / f'{index}.json'
                path.write_text(json.dumps({'runId': str(index), 'compute': compute}))
                command.extend(['--fleet-record', str(path)])
            report = json.loads(subprocess.check_output(command))
        self.assertEqual(report['backend_runtime_observations'], {
            'runs_observed': 2, 'runs_unknown': 4, 'observed_http_fallback_runs': 2,
        })
        self.assertEqual(report['cli_attempt_observations'], {
            'runs_observed': 2, 'runs_unknown': 4, 'observed_http_fallback_runs': 1,
            'outcomes': fallback,
        })

    def test_fleet_metrics_report_http_fallback_usage_without_bash_coverage(self):
        usage = {'prompt_tokens': 14, 'completion_tokens': 2, 'total_tokens': 16,
                 'prompt_cache_hit_tokens': 8, 'prompt_cache_miss_tokens': 6}
        runtime = 'deepseek-http-fallback'
        with tempfile.TemporaryDirectory() as directory:
            command = [sys.executable, str(Path(fleet.__file__).with_name('rtk-metrics.py'))]
            for index, events in enumerate((
                [{'usage': usage, 'text': 'private diagnostic'}],
                [{'usage': usage | {'total_tokens': 17}}],
                [{'usage': usage}, {'usage': usage}],
            )):
                path = Path(directory) / f'fallback-{index}.json'
                run = str(index)
                path.write_text(json.dumps({'runId': run, 'compute': [
                    {'runId': run, 'runtime': runtime, 'events': events},
                ]}))
                command.extend(['--fleet-record', str(path)])
            output = subprocess.check_output(command, text=True)
        report = json.loads(output)
        self.assertEqual(report['http_fallback_provider_usage'], {
            'runs_observed': 1, 'runs_unknown': 2, 'totals': usage,
        })
        self.assertEqual(report['runs_with_unknown_bash_coverage'], 3)
        self.assertNotIn('private diagnostic', output)

    def test_fleet_metrics_distinguish_unknown_coverage_from_observed_zero(self):
        def adapter(**fields):
            return {'adapterObservations': fields}

        cases = [
            [],
            [{'adapterObservations': {}, 'actualProviderUsage': {'input': 40}}],
            [adapter(bash_tool_events=0, native_bash_errors_without_receipt=0)],
            [adapter(bash_tool_events=0), None],
            [dict(adapter(observed_completed_bash_payloads=2), harness='claude')],
            [adapter(bash_tool_events=4, missing_receipts=1, native_bash_errors_without_receipt=1,
                     native_truncated_bash_events=2,
                     classifications={'filtered': 1, 'exact': 1},
                     unqualified_by_raw_bytes=1)],
            [adapter(bash_tool_events=2**53)],
            [adapter(bash_tool_events=1, native_truncated_bash_events=2, native_bash_errors_without_receipt=2,
                     classifications={'unqualified': 1},
                     unqualified_by_raw_bytes=[{'family': 'rg', 'commands': 1, 'raw_bytes': 80}]),
             {'actualProviderUsage': {'input': 40}}],
        ]
        with tempfile.TemporaryDirectory() as directory:
            metrics = Path(__file__).resolve().parents[1] / 'rtk-metrics.py'
            command = [sys.executable, str(metrics)]
            for index, receipts in enumerate(cases):
                record = Path(directory) / f'{index}.json'
                record.write_text(json.dumps({
                    'runId': str(index), 'rtkReceipts': receipts,
                    'compute': [{'runId': str(index), 'rtkObservations': {
                        'observed_completed_bash_payloads': 36,
                        'confirmed_eligible_commands': 0 if index != 1 else 37,
                    }}],
                }))
                command.extend(['--fleet-record', str(record)])
            result = json.loads(subprocess.check_output(command))

        expected = {
            'runs': 8,
            'runs_without_adapter_receipts': 2,
            'runs_with_zero_observed_bash_events': 1,
            'runs_with_unknown_bash_coverage': 4,
            'runs_without_bash_observations': 3,
            'runs_with_partial_bash_coverage': 1,
            'backend_only_observations': {
                'runs': 1, 'completed_bash_payloads': 36, 'confirmed_eligible_commands': 0,
                'observed_native_bash_failures': 0,
            },
            'runs_with_classified_output': 2,
            'observed_missing_receipts': 1,
            'observed_native_bash_errors_without_receipt': 1,
            'runs_with_native_bash_error_counts': 2,
            'native_truncated_bash_events': 2,
            'confirmed_eligible_commands': 1,
            'unqualified_by_raw_bytes': [{'family': 'rg', 'commands': 1, 'raw_bytes': 80}],
        }
        self.assertEqual({key: result[key] for key in expected}, expected)

    def test_fleet_metrics_attributes_only_unambiguous_same_run_claude_usage(self):
        usage = {'input_tokens': 20, 'output_tokens': 5,
                 'cache_read_input_tokens': 80, 'cache_creation_input_tokens': 0}

        def compute(run, usage_events, runtime='claude-deepseek'):
            return {'runId': run, 'runtime': runtime,
                    'events': [{'usage': sample} for sample in usage_events]}

        records = {
            'valid': [compute('valid', [usage]), compute('foreign', [usage])],
            'second': [compute('second', [usage])],
            'direct': [compute('direct', [usage], 'claude')],
            'foreign': [compute('different', [usage])],
            'duplicate': [compute('duplicate', [usage])] * 2,
            'ambiguous': [compute('ambiguous', [usage, usage])],
            'invalid': [compute('invalid', [dict(usage, input_tokens=True)])],
            'mixed': [compute('mixed', [usage], 'opencode'), compute('mixed', [usage])],
        }
        with tempfile.TemporaryDirectory() as directory:
            command = [sys.executable, str(Path(fleet.__file__).with_name('rtk-metrics.py'))]
            for run, entries in records.items():
                path = Path(directory) / f'{run}.json'
                path.write_text(json.dumps({'runId': run, 'compute': entries}))
                command.extend(['--fleet-record', str(path)])
            result = json.loads(subprocess.check_output(command))
        self.assertEqual(result['claude_provider_usage_by_runtime'], {
            'claude': {'runs': 1, **usage},
            'claude-deepseek': {'runs': 2, **{name: count * 2 for name, count in usage.items()}},
        })
        self.assertEqual(result['confirmed_eligible_commands'], 0)

    def test_fleet_metrics_attributes_only_unambiguous_same_run_opencode_usage(self):
        usage = {'observed_steps': 2, 'steps_missing_usage': 0, 'input': 30,
                 'output': 4, 'reasoning': 0, 'total': 40, 'cache_read': 6, 'cache_write': 0}

        def compute(run, values, runtime='opencode'):
            return {'runId': run, 'runtime': runtime, 'rtkProviderUsage': values}

        with tempfile.TemporaryDirectory() as directory:
            metrics = Path(fleet.__file__).with_name('rtk-metrics.py')
            command = [sys.executable, str(metrics)]
            for name, entries in (
                ('success', [compute('success', usage), compute('foreign', usage)]),
                ('mismatch', [compute('different', usage)]),
                ('duplicate', [compute('duplicate', usage)] * 2),
                ('invalid', [compute('invalid', dict(usage, cache_read=True))]),
                ('other', [compute('other', usage, 'claude-deepseek'), compute('other', usage)]),
            ):
                path = Path(directory) / f'{name}.json'
                coverage = {'provider_step_events': 3, 'provider_steps_missing_usage': 3}
                receipts = [{'adapterObservations': coverage}] if name == 'mismatch' else []
                if name == 'duplicate':
                    receipts = [{'adapterObservations': coverage}] * 2
                if name == 'invalid':
                    receipts = [{'adapterObservations': dict(coverage, provider_steps_missing_usage=4)}]
                path.write_text(json.dumps({'runId': name, 'compute': entries, 'rtkReceipts': receipts}))
                command.extend(['--fleet-record', str(path)])
            result = json.loads(subprocess.check_output(command))
        self.assertEqual(result['opencode_provider_usage'], {'runs': 1, **usage})
        self.assertEqual(result['opencode_provider_step_coverage'], {
            'runs_observed': 1, 'steps': 3, 'steps_missing_usage': 3,
        })
        self.assertEqual(result['confirmed_eligible_commands'], 0)

    def test_fleet_metrics_count_claude_failures_once_across_receipt_and_compute_sources(self):
        failure = {'bash_tool_events': 1, 'observed_completed_bash_payloads': 0,
                   'observed_native_bash_failures': 1, 'confirmed_eligible_commands': 0}
        with tempfile.TemporaryDirectory() as directory:
            metrics = Path(fleet.__file__).with_name('rtk-metrics.py')
            command = [sys.executable, str(metrics)]
            for name, receipts, observation in (
                ('both', [{'harness': 'claude', 'adapterObservations': failure}], failure),
                ('compute', [], failure),
                ('invalid', [], dict(failure, observed_native_bash_failures=2)),
                ('foreign', [], failure),
                ('duplicate', [], failure),
                ('missing', [], failure),
            ):
                path = Path(directory) / f'{name}.json'
                entry = {'rtkObservations': observation}
                if name != 'missing':
                    entry['runId'] = 'unrelated' if name == 'foreign' else name
                path.write_text(json.dumps({'runId': name, 'rtkReceipts': receipts,
                                            'compute': [entry] * (2 if name == 'duplicate' else 1)}))
                command.extend(['--fleet-record', str(path)])
            result = json.loads(subprocess.check_output(command))
        self.assertEqual(result['observed_claude_native_bash_failures'], 1)
        self.assertEqual(result['backend_only_observations']['observed_native_bash_failures'], 1)
        self.assertEqual(result['backend_only_observations']['runs'], 2)
        self.assertEqual(result['runs_with_zero_observed_bash_events'], 0)
        self.assertEqual(result['confirmed_eligible_commands'], 0)

    def test_fleet_metrics_keeps_codex_observed_denominator_separate(self):
        counts = {
            'completed_command_events': 8, 'explicit_rtk_eligible': 2, 'raw_eligible': 1,
            'exact_output': 2, 'failed_or_declined': 1, 'unknown': 2,
        }
        usage = {'input_tokens': 200, 'cached_input_tokens': 160, 'cache_write_input_tokens': 0,
                 'output_tokens': 13, 'reasoning_output_tokens': 1}
        estimates = {'tracked_commands': 2, 'estimated_input_tokens': 100, 'estimated_output_tokens': 10,
                     'estimated_tokens_saved': 90, 'tracked_time_ms': 1, 'oversized_excluded': 0}
        metrics = Path(fleet.__file__).with_name('rtk-metrics.py')
        with tempfile.TemporaryDirectory() as directory:
            command = [sys.executable, str(metrics)]
            for run, binding, receipt, runtime, provider, estimate in (
                ('valid', 'valid', counts, 'codex-1', usage, estimates),
                ('foreign', 'different-run', counts, 'codex', usage, estimates),
                ('malformed', 'malformed', counts | {'completed_command_events': 9},
                 'codex', {'input_tokens': 123}, estimates | {'oversized_excluded': 3}),
                ('legacy', 'legacy', None, 'deepseek-http-fallback', usage, None),
            ):
                record = Path(directory) / f'{run}.json'
                record.write_text(json.dumps({
                    'runId': run, 'compute': [{
                        'runId': binding, 'runtime': runtime, 'codexCommandObservations': receipt,
                        'codexProviderUsage': provider, 'rtkCodexEstimates': estimate,
                    }],
                }))
                command.extend(['--fleet-record', str(record)])
            output = json.loads(subprocess.check_output(command))
        self.assertEqual(output['codex_command_observations'], {
            'runs_observed': 1, 'runs_without_observations': 3, 'eligible_commands': 3,
            'counts': counts,
        })
        self.assertEqual(output['confirmed_eligible_commands'], 0)
        self.assertEqual(output['codex_provider_usage'], {'runs_observed': 1, 'totals': usage})
        self.assertEqual(output['codex_native_estimates'], {'runs_observed': 1, 'totals': estimates})

    def test_fleet_metrics_counts_native_persistence_without_inflating_eligibility(self):
        with tempfile.TemporaryDirectory() as directory:
            record = Path(directory) / 'run.json'
            record.write_text(json.dumps({'runId': 'test', 'rtkReceipts': [
                {'harness': 'claude', 'adapterObservations': {
                    'observed_completed_bash_payloads': 2,
                    'classifications': {'native_persisted': 1, 'filtered': 1},
                    'persisted_filtered_payloads': 1,
                }},
                {'harness': 'opencode', 'adapterObservations': {
                    'classifications': {'native_persisted': 9}, 'persisted_filtered_payloads': 9,
                }},
            ]}))
            metrics = Path(fleet.__file__).with_name('rtk-metrics.py')
            output = json.loads(subprocess.check_output(
                [sys.executable, str(metrics), '--fleet-record', str(record)],
            ))
        self.assertEqual(output['runs_with_classified_output'], 1)
        self.assertEqual(output['native_persisted_payloads'], 1)
        self.assertEqual(output['persisted_filtered_payloads'], 1)
        self.assertEqual(output['confirmed_eligible_commands'], 1)

    def test_claude_receipts_publish_only_valid_counters(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            recovery = root / 'rtk-claude-recovery'
            recovery.mkdir(mode=0o700)
            path = recovery / 'observations.jsonl'
            filtered = {'classification': 'filtered', 'raw_bytes': 400, 'presented_bytes': 40,
                        'presentation_ms': 5, 'private': 'raw secret'}
            rows = [filtered, dict(filtered, classification='exact', presented_bytes=400),
                    dict(filtered, classification='private'), dict(filtered, presented_bytes=401)]
            path.write_text('\n'.join([*(json.dumps(row) for row in rows), 'malformed']))
            path.chmod(0o600)
            self.assertEqual(fleet.collect_rtk_receipts(root, 'job'), [{
                'harness': 'claude',
                'adapterObservations': {
                    'observed_completed_bash_payloads': 2, 'confirmed_eligible_commands': 1,
                    'classifications': {'filtered': 1, 'exact': 1},
                    'raw_bytes_observed': 800, 'presented_bytes_observed': 440,
                    'presentation_ms_observed': 10,
                },
                'actualProviderUsage': None,
            }])
            binary = root / 'rtk'
            binary.write_text('#!/bin/sh\nprintf "rtk 1.2.1\\n"\n')
            binary.chmod(0o700)
            command = [
                sys.executable, str(Path(fleet.__file__).with_name('rtk-metrics.py')),
                '--rtk', str(binary), '--claude-run-dir', str(root), '--run', 'job',
                '--profile', 'fixture', '--harness', 'claude', '--model-route', 'example',
                '--project', 'test',
            ]
            output = subprocess.check_output(command, text=True)
            self.assertNotIn('raw secret', output)
            report = json.loads(output)
            self.assertEqual(report['source'], 'claude-retained-observations')
            doctor = runpy.run_path(str(Path(fleet.__file__).with_name('rtk-doctor.py')))
            probe = doctor['inspect_claude_run']
            self.assertEqual(probe(root)['state'], 'verified')
            self.assertEqual(probe(root)['filtered_commands'], 1)
            self.assertEqual(probe(root / 'missing'), {'state': 'unavailable'})
            prior = path.read_text()
            path.write_text(json.dumps(dict(filtered, classification='exact', presented_bytes=400)))
            self.assertEqual(probe(root)['state'], 'no-filtered-evidence')
            path.write_text(prior)
            self.assertEqual(report['adapter_observations']['confirmed_eligible_commands'], 1)
            self.assertIsNone(report['actual_provider_usage'])
            session = '12345678-1234-1234-1234-123456789abc'
            (recovery / session).mkdir(mode=0o700)
            transcript = root / f'{session}.jsonl'
            usage = {'input_tokens': 10, 'output_tokens': 3,
                     'cache_read_input_tokens': 20, 'cache_creation_input_tokens': 0}
            def row(identity, counters, session_id=session):
                return {'type': 'assistant', 'sessionId': session_id,
                        'message': {'id': identity, 'usage': counters, 'content': 'private transcript marker'}}
            transcript.write_text('\n'.join([
                json.dumps(row('message-1', usage)), json.dumps(row('message-1', usage)),
                json.dumps(row('message-2', usage)), json.dumps(row('message-2', dict(usage, output_tokens=9))),
                json.dumps(row('message-3', None)), json.dumps(row('foreign', usage, 'other-session')),
                'malformed',
            ]))
            transcript.chmod(0o600)
            retained_command = [*command, '--claude-transcript', str(transcript)]
            output = subprocess.check_output(retained_command, text=True)
            self.assertNotIn('private transcript marker', output)
            self.assertNotIn('message-1', output)
            self.assertEqual(json.loads(output)['actual_provider_usage'], {
                'scope': 'retained-claude-session', 'run_linkage': 'caller-supplied',
                'observed_messages': 3, 'messages_missing_usage': 2, 'malformed_rows': 1, 'totals': usage,
            })
            transcript.chmod(0o644)
            self.assertEqual(subprocess.run(retained_command, capture_output=True).returncode, 1)
            path.chmod(0o644)
            self.assertEqual(fleet.collect_rtk_receipts(root, 'job'), [])
            self.assertEqual(subprocess.run(command, capture_output=True).returncode, 1)

    def test_claude_hook_ranks_unqualified_families_without_exporting_arguments(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            recovery = root / 'rtk-claude-recovery'
            adapter = Path(fleet.__file__).with_name('rtk-claude.py')
            env = os.environ.copy()
            env.pop('EMDASH_RTK_STORE', None)
            env.pop('RTK_DISABLED', None)
            env.update(EMDASH_RTK_CLAUDE_RECEIPTS='1', EMDASH_RTK_POLICY_SHA256='a' * 64,
                       EMDASH_RTK_VERSION='1.2.1',
                       EMDASH_RTK_RUN_ID='12345678-1234-1234-1234-123456789abc',
                       EMDASH_RTK_RUN_SOURCE='paperclip-process')
            for command, output in [('rg --count private-argument fixture', 'abc'),
                                    ('pnpm exec wrangler private-argument', 'abcdef'),
                                    ('sed -n private-argument fixture', 'abcd')]:
                payload = {
                    'hook_event_name': 'PostToolUse', 'tool_name': 'Bash',
                    'session_id': '00000000-0000-0000-0000-000000000000',
                    'tool_input': {'command': command},
                    'tool_response': {'stdout': output, 'stderr': '', 'interrupted': False, 'isImage': False},
                }
                result = subprocess.run(
                    [sys.executable, str(adapter), '--rtk', '/unused/rtk', '--store-root', str(recovery)],
                    input=json.dumps(payload), text=True, capture_output=True, env=env, check=True,
                )
                self.assertEqual(result.stdout, '')
            receipt = fleet.collect_rtk_receipts(root, 'job')[0]
            self.assertEqual(receipt['adapterObservations']['unqualified_by_raw_bytes'], [
                {'family': 'wrangler', 'commands': 1, 'raw_bytes': 6},
                {'family': 'sed', 'commands': 1, 'raw_bytes': 4},
                {'family': 'rg', 'commands': 1, 'raw_bytes': 3},
            ])
            self.assertNotIn('private-argument', (recovery / 'observations.jsonl').read_text())
            self.assertNotIn('private-argument', json.dumps(receipt))

            self.assertEqual(receipt['provenance'], {'policy_sha256': 'a' * 64, 'rtk_version': '1.2.1'})
            self.assertEqual(receipt['runBinding'], {'launcher_run_id': env['EMDASH_RTK_RUN_ID'],
                                                     'launcher_run_source': 'paperclip-process'})
            observations = recovery / 'observations.jsonl'
            row = json.loads(observations.read_text().splitlines()[0])
            row['rtk_version'] = '1.3.0'
            row['launcher_run_id'] = '12345678-1234-1234-1234-123456789def'
            with observations.open('a') as stream:
                stream.write(json.dumps(row) + '\n')
            mixed = fleet.collect_rtk_receipts(root, 'job')[0]
            self.assertEqual(mixed['provenance'], {'policy_sha256': 'a' * 64})
            self.assertNotIn('runBinding', mixed)
            self.assertEqual(mixed['adapterObservations']['observed_completed_bash_payloads'], 4)

    def test_claude_native_failures_are_observed_without_diagnostics_or_eligibility(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            recovery = root / 'rtk-claude-recovery'
            adapter = Path(fleet.__file__).with_name('rtk-claude.py')
            env = dict(os.environ, EMDASH_RTK_CLAUDE_RECEIPTS='1')
            env.pop('EMDASH_RTK_STORE', None)
            env.pop('RTK_DISABLED', None)
            event = {
                'hook_event_name': 'PostToolUseFailure', 'tool_name': 'Bash',
                'session_id': '00000000-0000-0000-0000-000000000000',
                'tool_use_id': 'private-tool-id', 'tool_input': {'command': 'private-command'},
                'error': 'Exit code 17 and private-result',
            }
            for status in (False, True, None):
                result = subprocess.run(
                    [sys.executable, str(adapter), '--store-root', str(recovery)],
                    input=json.dumps(dict(event, is_interrupt=status)), text=True,
                    capture_output=True, env=env, check=True,
                )
                self.assertEqual(result.stdout, '')
            self.assertNotIn('private-', (recovery / 'observations.jsonl').read_text())
            observed = fleet.collect_rtk_receipts(root, 'job')[0]['adapterObservations']
            self.assertEqual(observed, {
                'observed_completed_bash_payloads': 0, 'bash_tool_events': 3,
                'observed_native_bash_failures': 3, 'observed_native_bash_interruptions': 1,
                'native_bash_failures_missing_interrupt_status': 1,
                'native_bash_failures_missing_exit_status': 3,
                'confirmed_eligible_commands': 0, 'classifications': {},
            })

    def test_claude_persisted_result_requires_private_matching_session_file(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            session = '00000000-0000-0000-0000-000000000001'
            project = root / 'config/projects/project'
            native = project / session / 'tool-results'
            native.mkdir(parents=True)
            output = native / 'fixture.txt'
            raw = b'fixture:1:needle ' + b'x' * 37000 + b'\nfixture:2:needle\n'
            output.write_bytes(raw)
            output.chmod(0o600)
            fake_rtk = root / 'rtk'
            fake_rtk.write_text('#!/bin/sh\ncat >/dev/null\nprintf "short preview"\n')
            fake_rtk.chmod(0o700)
            adapter = Path(fleet.__file__).with_name('rtk-claude.py')
            recovery = root / 'rtk-claude-recovery'
            env = os.environ | {'CLAUDE_CONFIG_DIR': str(root / 'config'),
                                'EMDASH_RTK_CLAUDE_RECEIPTS': '1'}
            env.pop('EMDASH_RTK_STORE', None)
            env.pop('RTK_DISABLED', None)
            response = {'stdout': raw[:30000].decode(), 'stderr': '', 'interrupted': False,
                        'isImage': False, 'persistedOutputPath': str(output),
                        'persistedOutputSize': len(raw)}
            event = {'hook_event_name': 'PostToolUse', 'tool_name': 'Bash', 'session_id': session,
                     'transcript_path': str(project / (session + '.jsonl')),
                     'tool_input': {'command': 'rg -nH -- needle fixture'}, 'tool_response': response}

            def invoke():
                return subprocess.run(
                    [sys.executable, str(adapter), '--rtk', str(fake_rtk), '--store-root', str(recovery)],
                    input=json.dumps(event), text=True, capture_output=True, env=env, check=True,
                ).stdout

            updated = json.loads(invoke())['hookSpecificOutput']['updatedToolOutput']
            self.assertIn('short preview', updated['stdout'])
            self.assertNotIn('persistedOutputPath', updated)
            self.assertTrue(any(f.is_file() and f.read_bytes() == raw for f in recovery.rglob('*')))
            self.assertEqual(output.read_bytes(), raw)
            event['tool_input']['command'] = 'git status --porcelain'
            self.assertEqual(invoke(), '')
            observations = fleet.collect_rtk_receipts(root, 'job')[0]['adapterObservations']
            self.assertEqual(observations['native_persisted_payloads'], 1)
            self.assertEqual(observations['persisted_filtered_payloads'], 1)
            self.assertEqual(observations['confirmed_eligible_commands'], 1)
            self.assertEqual(observations['raw_bytes_observed'], len(raw))
            self.assertNotIn(str(output), (recovery / 'observations.jsonl').read_text())
            event['tool_input']['command'] = 'rg -nH -- needle fixture'
            event['transcript_path'] = str(project / 'different.jsonl')
            self.assertEqual(invoke(), '')
            event['transcript_path'] = str(project / (session + '.jsonl'))
            output.chmod(0o644)
            self.assertEqual(invoke(), '')
            output.chmod(0o600)
            real_output = output.with_name('original.txt')
            output.rename(real_output)
            output.symlink_to(real_output)
            self.assertEqual(invoke(), '')
            output.unlink()
            os.link(real_output, output)
            self.assertEqual(invoke(), '')

    def test_only_matching_run_counters_are_exported(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            item = {
                'schema_version': 1, 'run': 'job', 'source': 'opencode-tool-events',
                'policy_sha256': 'a' * 64, 'rtk_version': '1.2.1',
                'unrecognized_provenance': 'private-label',
                'adapter_observations': {'raw_bytes_observed': 200, 'presented_bytes_observed': 30,
                                         'bash_tool_events': 2, 'native_bash_exit_counts': {'17': 1},
                                         'provider_step_events': 2, 'provider_steps_missing_usage': 2,
                                         'bash_events_missing_native_exit': 1,
                                         'native_bash_errors_without_receipt': 1,
                                         'missing_receipts': True, 'private': 'raw text',
                                         'classifications': {'filtered': 1, 'private': 9},
                                         'unqualified_by_raw_bytes': [
                                             {'family': 'nx', 'raw_bytes': 20, 'commands': 1},
                                             {'family': 'git', 'raw_bytes': 50, 'commands': 2},
                                             {'family': 'rg', 'raw_bytes': 30, 'commands': 1},
                                             {'family': 'tail', 'raw_bytes': 25, 'commands': 1},
                                             {'family': 'private', 'raw_bytes': 99, 'commands': 1},
                                         ]},
                'actual_provider_usage': {'input': 42, 'total': 60, 'output': -1},
            }
            for name, content in (
                ('matched', json.dumps(item)),
                ('foreign', json.dumps(dict(item, run='other'))),
                ('malformed', 'invalid'),
            ):
                folder = root / ('rtk-open-code-' + name)
                folder.mkdir()
                (folder / 'rtk-metrics.json').write_text(content)
            self.assertEqual(fleet.collect_rtk_receipts(root, 'job'), [{
                'adapterObservations': {
                    'raw_bytes_observed': 200, 'presented_bytes_observed': 30,
                    'bash_tool_events': 2, 'native_bash_exit_counts': {'17': 1},
                    'provider_step_events': 2, 'provider_steps_missing_usage': 2,
                    'bash_events_missing_native_exit': 1, 'native_bash_errors_without_receipt': 1,
                    'classifications': {'filtered': 1},
                    'unqualified_by_raw_bytes': [
                        {'family': 'git', 'raw_bytes': 50, 'commands': 2},
                        {'family': 'rg', 'raw_bytes': 30, 'commands': 1},
                        {'family': 'tail', 'raw_bytes': 25, 'commands': 1},
                        {'family': 'nx', 'raw_bytes': 20, 'commands': 1},
                    ],
                },
                'actualProviderUsage': {'input': 42, 'total': 60},
                'provenance': {'policy_sha256': 'a' * 64, 'rtk_version': '1.2.1'},
            }])

            matched = root / 'rtk-open-code-matched' / 'rtk-metrics.json'
            matched.write_text(json.dumps(dict(item, policy_sha256='private-label', rtk_version='rtk 1.2.1')))
            self.assertNotIn('provenance', fleet.collect_rtk_receipts(root, 'job')[0])
            for exits in ({'private': 1}, {'17': True}, {'256': 1}, {'17': 2}):
                bad = dict(item['adapter_observations'], native_bash_exit_counts=exits)
                matched.write_text(json.dumps(dict(item, adapter_observations=bad)))
                adapter = fleet.collect_rtk_receipts(root, 'job')[0]['adapterObservations']
                self.assertNotIn('native_bash_exit_counts', adapter)
                self.assertEqual(adapter['native_bash_errors_without_receipt'], 1)



class FleetIntegration(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.old_ai = fleet.AI
        fleet.AI = self.root / 'ai'
        self.old_path = os.environ['PATH']
        self.bin = self.root / 'bin'
        self.bin.mkdir()
        executable = self.bin / 'openclaw'
        executable.write_text('''#!/usr/bin/env python3
import json,os,pathlib,subprocess,time
p=pathlib.Path(os.environ['AI_RUN_WORKSPACE']);log=pathlib.Path(os.environ['AI_RUN_LOG_DIR'])
start=time.time()
if os.environ.get('FLEET_TEST_TIMEOUT'):
 (log/'compute-controlled.json').write_text(json.dumps({
  'runId':os.environ['AI_RUN_ID'],'exitCode':124,'runtime':'claude-deepseek',
 }))
 raise SystemExit(1)
if os.environ.get('FLEET_TEST_OUTER_TIMEOUT'):
 checkpoint = pathlib.Path(os.environ['AI_FLEET_REPORT'])
 if os.environ['FLEET_TEST_OUTER_TIMEOUT'] == 'malformed':
  checkpoint.write_text('{')
 else:
  checkpoint.write_text(json.dumps({'completionState':'in_progress','majorActions':['Checkpointed a completed observation']}))
 (log/'compute-incomplete.json').write_text('{')
 (log/'compute-controlled.json').write_text(json.dumps({
  'runId':os.environ['AI_RUN_ID'],'exitCode':124,'runtime':'claude-deepseek',
  'failureCount':1,'failures':['private-timeout-diagnostic'],
  'cliAttemptOutcomes':{'acceptedReply':0,'rejectedReply':0,'rateLimited':0,'deadline':1},
 }))
 time.sleep(60)
 raise SystemExit(1)
if os.environ.get('FLEET_TEST_NOOP'):
 if os.environ['FLEET_TEST_NOOP']=='empty-commit':
  subprocess.run(['git','-c','user.name=FleetTest','-c','user.email=test@example.invalid','commit','--allow-empty','-m','Empty fixture'],cwd=p,check=True,stdout=subprocess.DEVNULL)
 pathlib.Path(os.environ['AI_FLEET_REPORT']).write_text(json.dumps({'majorActions':['  '] if os.environ['FLEET_TEST_NOOP']=='empty-commit' else [],'tests':[],'warnings':[],'nextActions':[]}))
 (log/'test-agent-interval.json').write_text(json.dumps([start,time.time()]))
 raise SystemExit(0)
filename=os.environ.get('FLEET_TEST_FILENAME','agent-change.txt')
(p/filename).write_text(os.environ['AI_RUN_ID'])
if os.environ.get('FLEET_TEST_FAIL'):
 receipt=log/'rtk-open-code-controlled'
 receipt.mkdir(mode=0o700)
 raw=receipt/'events.jsonl'
 raw.write_text('private-transcript-marker')
 raw.chmod(0o600)
 (log/'compute-controlled.json').write_text(json.dumps({
  'runId':os.environ['AI_RUN_ID'],'exitCode':17,'runtime':'opencode',
  'failures':['private-compute-diagnostic'],
  'events':[{'command':'private-compute-command','exitCode':17},{'usage':{'input_tokens':12}}],
 }))
 (receipt/'rtk-metrics.json').write_text(json.dumps({
  'schema_version':1,'source':'opencode-tool-events','run':os.environ['AI_RUN_ID'],
  'adapter_observations':{'raw_bytes_observed':400,'presented_bytes_observed':40},
 }))
 raise SystemExit(17)
time.sleep(.7)
subprocess.run(['git','add','--',filename],cwd=p,check=True,stdout=subprocess.DEVNULL)
subprocess.run(['git','-c','user.name=FleetTest','-c','user.email=test@example.invalid','commit','-m','test: verified slice'],cwd=p,check=True,stdout=subprocess.DEVNULL)
if os.environ.get('FLEET_TEST_ORPHAN'):
 subprocess.run(['git','checkout','--orphan','unrelated'],cwd=p,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 subprocess.run(['git','-c','user.name=FleetTest','-c','user.email=test@example.invalid','commit','-m','test: unrelated history'],cwd=p,check=True,stdout=subprocess.DEVNULL)
pathlib.Path(os.environ['AI_FLEET_REPORT']).write_text(json.dumps({**({'completionState':'in_progress'} if os.environ.get('FLEET_TEST_IN_PROGRESS') else {}),'majorActions':['Committed a controlled test slice'],'tests':([{'command':'controlled failing check','status':'failed'}] if os.environ.get('FLEET_TEST_BAD_CHECK') else json.loads(os.environ.get('FLEET_TEST_CHECKS', '[]'))),'warnings':[],'nextActions':[]}))
(log/'test-agent-interval.json').write_text(json.dumps([start,time.time()]))
''')
        executable.chmod(0o755)
        os.environ['PATH'] = str(self.bin) + ':' + self.old_path
        self.projects = [p['repository'] for p in fleet.manifest()['projects'][:2]]
        for repository in self.projects:
            local = fleet.AI / 'repos' / repository.split('/')[-1]
            bare = self.root / (repository.split('/')[-1] + '.git')
            subprocess.run(['git', 'init', '--bare', '-b', 'main', str(bare)], capture_output=True, check=True)
            subprocess.run(['git', 'clone', str(bare), str(local)], capture_output=True, check=True)
            (local / 'README.md').write_text('Controlled test repository\n')
            subprocess.run(['git', 'add', 'README.md'], cwd=local, check=True)
            subprocess.run(['git', '-c', 'user.name=FleetTest', '-c', 'user.email=test@example.invalid', 'commit', '-m', 'test: seed'], cwd=local, capture_output=True, check=True)
            subprocess.run(['git', 'push', 'origin', 'main'], cwd=local, capture_output=True, check=True)

    def tearDown(self):
        fleet.AI = self.old_ai
        os.environ['PATH'] = self.old_path
        for key in ('FLEET_TEST_FAIL','FLEET_TEST_BAD_CHECK','FLEET_TEST_ORPHAN','FLEET_TEST_NOOP','FLEET_TEST_TIMEOUT','FLEET_TEST_CHECKS','FLEET_TEST_IN_PROGRESS'):
            os.environ.pop(key, None)
        self.temp.cleanup()

    @patch.dict(os.environ, {'GITHUB_RUN_ID': '123456789', 'GITHUB_RUN_ATTEMPT': '1'})
    def test_scheduled_graph_dispatch_verifies_bundle_before_push(self):
        root = self.root.resolve()
        for name in ['admissions', 'durable', 'worker-logs']:
            (root / name).mkdir()
        graph = root / 'cbm'
        graph.write_text("""#!/usr/bin/env python3
import json, os, sys
data = json.loads(sys.argv[-1])
tool = sys.argv[-2]
if tool == 'index_repository':
 out = {'status':'indexed'}
elif tool == 'index_status':
 out = {'status':'ready','project':data['project'],'root_path':os.getcwd()}
else:
 out = {'project':data['project'],'metadata': {'generation':'fixture','generation_matches':True,'hash_records_complete':True},
        'path_has_more':False,'paths':[{'requested_path':p,'freshness':'metadata_match','status':'no_recorded_issue'} for p in data['paths']]}
print(json.dumps({'isError':False,'structuredContent':out}))
""")
        graph.chmod(0o700)
        sdk = root / 'sdk.mjs'
        sdk.write_text("""
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
export function callGatewayFromCli(method, options, params) {
  const record = JSON.parse(readFileSync(new URL('admissions/' + params.idempotencyKey + '.json', import.meta.url)));
  if (!record.checkpointId || record.sessionKey !== params.sessionKey) throw Error('missing verified admission');
  const expected = { 'strict-graph': 'opencode-deepseek',
    'claude-graph': 'claude-deepseek', 'incomplete-graph': 'codex', graph: 'codex',
    'terminal-graph': 'codex', 'transport-graph': 'codex' }[params.agentId];
  if (record.model !== expected || 'model' in params) throw Error('incorrect admission routing');
  if (['terminal-graph','transport-graph','foreign-terminal-graph'].includes(params.agentId)) {
    const {runId,taskId,checkpointId,repoId,checkout} = record;
    const logs = fileURLToPath(new URL('worker-logs/' + runId, import.meta.url));
    mkdirSync(logs);
    writeFileSync(join(logs, 'agent-report.json'), JSON.stringify({completionState:'in_progress'}));
    writeFileSync(new URL('admissions/' + runId + '.graph-receipt.json', import.meta.url),
      JSON.stringify({taskId,checkpointId,repoId,checkout}));
    if (params.agentId !== 'transport-graph') {
      const scoped = params.agentId === 'terminal-graph' ? checkpointId : 'foreign';
      writeFileSync(new URL('admissions/' + runId + '.terminal.json', import.meta.url),
        JSON.stringify({runId,taskId,checkpointId:scoped,repoId,checkout,exitCode:37}));
    }
    throw Error('Coordinator lost the turn result');
  }

  const logs = fileURLToPath(new URL('worker-logs/' + params.idempotencyKey, import.meta.url));
  const clone = fileURLToPath(new URL('worker-clone-' + params.idempotencyKey, import.meta.url));
  mkdirSync(logs);
  execFileSync('git', ['clone','--quiet',record.checkout,clone]);
  const git = (...args) => execFileSync('git', ['-C', clone, ...args], {encoding:'utf8'}).trim();
  const base = git('rev-parse','HEAD');
  writeFileSync(join(clone,'agent-change.txt'),'verified graph worker change ' + params.idempotencyKey);
  git('add','agent-change.txt');
  git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','graph bundle');
  git('bundle','create',join(logs,'worker.bundle'),'HEAD','^'+base);
  writeFileSync(join(logs,'agent-report.json'), JSON.stringify({
    majorActions:['Committed worker change'], tests:[],
    ...(params.agentId === 'incomplete-graph' ? {completionState:'in_progress'} : {}),
  }));
  writeFileSync(join(logs,'compute-fixture.json'), JSON.stringify({runId:params.idempotencyKey,exitCode:0,contextGraphCalls:{completed:1,failed:0}}));
  if (expected === 'opencode-deepseek') {
    const metrics = join(logs, 'rtk-open-code-fixture');
    mkdirSync(metrics, {mode: 0o700});
    writeFileSync(join(metrics, 'rtk-metrics.json'), JSON.stringify({
      schema_version: 1, source: 'opencode-tool-events', run: record.runId,
      adapter_observations: {raw_bytes_observed: 400, presented_bytes_observed: 40},
    }));
  }
  if (expected === 'claude-deepseek') {
    const recovery = join(logs, 'rtk-claude-recovery');
    mkdirSync(recovery, {mode: 0o700});
    writeFileSync(join(recovery, 'observations.jsonl'), JSON.stringify({
      launcher_run_id: record.runId, launcher_run_source: 'fleet-request',
      classification: 'filtered', raw_bytes: 400, presented_bytes: 40, presentation_ms: 3,
    }) + '\\n', {mode: 0o600});
  }

  const {taskId,checkpointId,repoId,checkout}=record;
  writeFileSync(new URL('admissions/' + params.idempotencyKey + '.graph-receipt.json', import.meta.url),
    JSON.stringify({taskId,checkpointId,repoId,checkout}));
  return {runId: params.idempotencyKey,status:'ok'};
}
""")
        plan = {'graphBinary': str(graph), 'graphVersion': 'fixture', 'paths': ['README.md'],
                'ownedPaths': ['agent-change.txt'], 'checks': [['git', 'ls-files', '--error-unmatch', 'agent-change.txt']],
                'admissionRoot': str(root / 'admissions'), 'stateRoot': str(root / 'durable'),
                'logRoot': str(root / 'worker-logs'), 'gatewaySdk': str(sdk),
                'gatewayUrl': 'ws://127.0.0.1:36785', 'agentId': 'graph'}
        repository = self.projects[0]
        local = fleet.AI / 'repos' / repository.split('/')[-1]
        remote = lambda: subprocess.check_output(['git', '-C', str(local), 'ls-remote', 'origin', 'refs/heads/main'])
        initial = remote()
        unverified_sdk = root / 'unverified-sdk.mjs'
        unverified_sdk.write_text(sdk.read_text().replace('.graph-receipt.json', '.untrusted-receipt.json'))
        with contextlib.redirect_stdout(io.StringIO()):
            unverified = fleet.run(repository, output=root / 'unverified', timeout=30, runtime='codex',
                                   graph_plan={**plan, 'gatewaySdk': str(unverified_sdk)})
        self.assertNotEqual(unverified, 0)
        self.assertEqual(remote(), initial)
        with contextlib.redirect_stdout(io.StringIO()):
            denied = fleet.run(repository, output=root / 'denied', timeout=30, runtime='codex',
                               graph_plan={**plan, 'checks': [['git', 'ls-files', '--error-unmatch', 'missing.txt']]})
        self.assertNotEqual(denied, 0)
        self.assertEqual(remote(), initial)
        with contextlib.redirect_stdout(io.StringIO()):
            incomplete = fleet.run(repository, output=root / 'incomplete', timeout=30, runtime='codex',
                                   graph_plan={**plan, 'agentId': 'incomplete-graph'})
        saved = json.loads((root / 'incomplete' / 'run.json').read_text())
        self.assertNotEqual(incomplete, 0)
        self.assertEqual(saved['runtimeExitCode'], 0)
        self.assertEqual(remote(), initial)
        retained = saved['retainedContext']
        evidence = Path(retained['evidencePath'])
        verification = root / 'retained-verification.json'
        verification.write_text(json.dumps({**retained, 'repoId': repository}))
        command = ['node', '--experimental-strip-types',
                   str(fleet.ROOT / 'control-plane/openclaw-fleet/scheduled-graph.mjs'),
                   'verify-retained', str(verification)]
        verified = json.loads(subprocess.check_output(command, timeout=10))
        self.assertEqual(verified['checkpointId'], retained['checkpointId'])
        self.assertEqual(verified['evidenceSha256'], hashlib.sha256(evidence.read_bytes()).hexdigest())
        evidence.write_bytes(evidence.read_bytes() + b' ')
        tampered = subprocess.run(command, capture_output=True, text=True, timeout=10)
        self.assertNotEqual(tampered.returncode, 0)
        self.assertIn('evidence digest mismatch', tampered.stderr)
        evidence.write_bytes(evidence.read_bytes()[:-1])
        (Path(retained['checkout']) / 'README.md').write_text('Changed after checkpoint')
        stale = subprocess.run(command, capture_output=True, text=True, timeout=10)
        self.assertNotEqual(stale.returncode, 0)
        self.assertIn('worktree', stale.stderr.lower())
        for agent, worker_outcome in [('terminal-graph', 'terminal'), ('transport-graph', 'indeterminate'),
                                      ('foreign-terminal-graph', 'indeterminate')]:
            with self.subTest(worker_outcome=worker_outcome), contextlib.redirect_stdout(io.StringIO()):
                failed = fleet.run(repository, output=root / agent, timeout=30, runtime='codex',
                                   graph_plan={**plan, 'agentId': agent})
            observed = json.loads((root / agent / 'run.json').read_text())
            self.assertNotEqual(failed, 0)
            self.assertEqual(observed['runtimeExitCode'], 1)
            self.assertEqual(observed['workerOutcome'], worker_outcome)
            self.assertEqual(remote(), initial)
            if worker_outcome == 'terminal':
                self.assertEqual(observed['workerExitCode'], 37)
                handoff = observed['retainedContext']
                state = json.loads(Path(handoff['statePath']).read_text())
                context = state['checkpoints'][-1]['context']
                self.assertIn('The coordinator did not receive a complete result', context['uncertainties'])
                data = Path(handoff['evidencePath']).read_bytes()
                self.assertEqual(json.loads(data)['completionState'], 'in_progress')
                self.assertEqual(context['evidence'][0]['sha256'], hashlib.sha256(data).hexdigest())
                worker_admission = root / 'admissions'
                run_id = observed['gatewayRunId']
                record = worker_admission / f'{run_id}.terminal.json'
                marker = json.loads(record.read_text())
                self.assertIsNotNone(fleet.graph_worker_terminal(worker_admission, run_id, repository, Path(marker['checkout'])))
                record.write_text(json.dumps({**marker, 'checkpointId': 'foreign'}))
                self.assertIsNone(fleet.graph_worker_terminal(worker_admission, run_id, repository, Path(marker['checkout'])))
            else:
                self.assertNotIn('workerExitCode', observed)
                self.assertNotIn('retainedContext', observed)
                self.assertIn('Reconcile the original graph admission', observed['nextActions'][-1])
        output = root / 'result'
        with contextlib.redirect_stdout(io.StringIO()):
            code = fleet.run(repository, output=output, timeout=30, runtime='opencode',
                             graph_plan={**plan, 'model': 'opencode-deepseek', 'agentId': 'strict-graph'})
        report = json.loads((output / 'run.json').read_text())
        self.assertEqual(code, 0, report)
        self.assertEqual(report['files'], ['agent-change.txt'])
        self.assertEqual(report['resultCommit'], report['bundleVerification']['testedCommit'])
        self.assertEqual(report['rtkReceipts'][0]['adapterObservations']['raw_bytes_observed'], 400)
        self.assertEqual(report['actionsUrl'], f'https://github.com/{repository}/actions/runs/123456789')
        with contextlib.redirect_stdout(io.StringIO()):
            claude = fleet.run(repository, output=root / 'claude-result', timeout=30, runtime='claude',
                               graph_plan={**plan, 'model': 'claude-deepseek', 'agentId': 'claude-graph'})
        claude_report = json.loads((root / 'claude-result' / 'run.json').read_text())
        self.assertEqual(claude, 0, claude_report)
        self.assertEqual(claude_report['resultCommit'], claude_report['bundleVerification']['testedCommit'])
        receipt = claude_report['rtkReceipts'][0]
        self.assertEqual(receipt['runBinding']['launcher_run_id'], claude_report['gatewayRunId'])
        self.assertEqual(receipt['adapterObservations']['classifications'], {'filtered': 1})
        worker_logs = root / 'worker-logs' / claude_report['gatewayRunId']
        self.assertEqual(fleet.collect_rtk_receipts(worker_logs, 'wrong-run', graph_worker=True), [])

        run_ids = {json.loads((root / folder / 'run.json').read_text())['runId']
                   for folder in ('unverified', 'denied', 'result', 'claude-result')}
        self.assertEqual(len(run_ids), 4)

    def run_publication(self, intercept=None):
        repo = self.projects[0]
        local = fleet.AI / 'repos' / repo.split('/')[-1]
        command = fleet.command
        def remote():
            return command(['git', 'ls-remote', 'origin', 'refs/heads/main'], local).split()[0]
        before = remote()
        with patch.object(fleet, 'command', side_effect=intercept or command), contextlib.redirect_stdout(io.StringIO()):
            code = fleet.run(repo, timeout=15)
        record = json.loads(next((fleet.AI / 'logs').glob('*/run.json')).read_text())
        return code, record, before, remote()

    def test_empty_commit_with_blank_action_does_not_publish(self):
        with patch.dict(os.environ, {'FLEET_TEST_NOOP': 'empty-commit'}):
            code, record, before, after = self.run_publication()
        self.assertNotEqual(record['resultCommit'], before)
        self.assertEqual(after, before)
        self.assertEqual(code, 1)
        self.assertEqual(record['failureCategory'], 'no-op')

    def test_whitespace_and_cancellation_block_publication(self):
        checks = [{'command': 'unit', 'status': '  Canceled  '}]
        with patch.dict(os.environ, {'FLEET_TEST_CHECKS': json.dumps(checks)}):
            code, record, before, after = self.run_publication()
        self.assertEqual((code, after), (1, before))
        self.assertEqual(record['failureCategory'], 'completion-evidence')

    def test_missing_tracking_ref_uses_fetched_main(self):
        local = fleet.AI / 'repos' / self.projects[0].split('/')[-1]
        fleet.command(['git', 'config', '--unset-all', 'remote.origin.fetch'], local)
        fleet.command(['git', 'update-ref', '-d', 'refs/remotes/origin/main'], local)
        code, record, before, after = self.run_publication()
        self.assertEqual(code, 0, record['failures'])
        self.assertEqual(record['baseCommit'], before)
        self.assertEqual(record['resultCommit'], after)
        self.assertEqual(record['observedMain'], after)

    def test_changing_head_does_not_publish_unreviewed_commit(self):
        command = fleet.command
        def move_head(args, cwd=None, **kwargs):
            if args[:2] == ['git', 'push']:
                command(['git', '-c', 'user.name=FleetTest', '-c', 'user.email=test@example.invalid',
                         'commit', '--allow-empty', '-m', 'Concurrent change'], cwd)
            return command(args, cwd, **kwargs)
        code, record, _, after = self.run_publication(move_head)
        self.assertEqual(after, record['resultCommit'])
        self.assertEqual(record['publication'], 'verified')
        self.assertEqual(code, 1)
        self.assertTrue(any((fleet.AI / 'worktrees').glob('*/*/.git')))

    def test_publication_readback_must_match(self):
        command = fleet.command
        def wrong_tip(args, cwd=None, **kwargs):
            if args[:2] == ['git', 'ls-remote']:
                return 'a' * 40 + '\trefs/heads/main'
            return command(args, cwd, **kwargs)
        code, record, _, after = self.run_publication(wrong_tip)
        self.assertEqual(after, record['resultCommit'])
        self.assertEqual(code, 1)
        self.assertEqual(record['publication'], 'unverified')
        self.assertEqual(record['observedMain'], 'a' * 40)
        self.assertTrue(any((fleet.AI / 'worktrees').glob('*/*/.git')))
        self.assertNotIn('[Result commit]', fleet.markdown(record))

    def test_publication_survives_cleanup_failure(self):
        command = fleet.command
        def busy(args, cwd=None, **kwargs):
            if args[:3] == ['git', 'worktree', 'remove']:
                raise RuntimeError('busy fixture')
            return command(args, cwd, **kwargs)
        code, record, before, after = self.run_publication(busy)
        self.assertNotEqual(before, after)
        self.assertEqual(code, 0, record['failures'])
        self.assertEqual(record['publication'], 'verified')
        self.assertEqual(record['observedMain'], after)
        self.assertTrue(any('cleanup' in item.lower() for item in record['warnings']))

    def test_post_push_changes_are_retained(self):
        command = fleet.command
        def edit(args, cwd=None, **kwargs):
            result = command(args, cwd, **kwargs)
            if args[:2] == ['git', 'push']:
                (cwd / 'later.txt').write_text('later work')
            return result
        code, record, _, after = self.run_publication(edit)
        self.assertEqual(after, record['resultCommit'])
        self.assertEqual(record['publication'], 'verified')
        self.assertEqual(code, 1)
        self.assertEqual(record['failureCategory'], 'uncommitted-work')
        self.assertEqual(next((fleet.AI / 'worktrees').glob('*/*/later.txt')).read_text(), 'later work')

    def test_uncertain_push_is_never_retried(self):
        command = fleet.command
        pushes = []
        def interrupt(args, cwd=None, **kwargs):
            result = command(args, cwd, **kwargs)
            if args[:2] == ['git', 'push']:
                pushes.append(args[-1])
                raise subprocess.TimeoutExpired('git', 180)
            return result
        code, record, _, after = self.run_publication(interrupt)
        self.assertEqual(pushes, [after + ':refs/heads/main'])
        self.assertEqual(record['publication'], 'unverified')
        self.assertEqual(code, 1)
        self.assertTrue(any((fleet.AI / 'worktrees').glob('*/*/.git')))

    def test_unusual_paths_are_one_entry_each(self):
        with patch.dict(os.environ, {'FLEET_TEST_FILENAME': ' café\nreport.txt '}):
            code, record, _, after = self.run_publication()
        self.assertEqual(code, 0, record['failures'])
        self.assertEqual(after, record['resultCommit'])
        self.assertEqual(record['files'], [' café\nreport.txt '])

    def test_publication_does_not_touch_dirty_canonical_checkout(self):
        local = fleet.AI / 'repos' / self.projects[0].split('/')[-1]
        (local / 'owner-work.txt').write_text('Unrelated uncommitted owner work')
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0], timeout=15, runtime="opencode"), 0)
        self.assertEqual((local / 'owner-work.txt').read_text(), 'Unrelated uncommitted owner work')
        records = list((fleet.AI / 'logs').glob('*/run.json'))
        record = json.loads(records[0].read_text())
        self.assertNotEqual(record['baseCommit'], record['resultCommit'])
        self.assertEqual(record['requestedRuntime'], 'opencode')
        self.assertEqual(record['files'], ['agent-change.txt'])
        self.assertEqual(record['status'], 'success')
        self.assertFalse(list((fleet.AI / 'worktrees' / local.name).iterdir()))

    def test_outer_deadline_retains_completed_compute_evidence(self):
        original_wait = subprocess.Popen.wait

        def wait(child, timeout=None):
            if child.args[0] == 'openclaw' and timeout is not None and timeout > 60:
                prompt = Path(child.args[child.args.index('--message-file') + 1])
                evidence = prompt.with_name('compute-controlled.json')
                deadline = time.monotonic() + 5
                while not evidence.exists() and time.monotonic() < deadline:
                    time.sleep(.02)
                self.assertTrue(evidence.exists())
                raise subprocess.TimeoutExpired(child.args, timeout)
            return original_wait(child, timeout=timeout)

        for repo, mode in zip(self.projects, ('valid', 'malformed')):
            with self.subTest(mode=mode):
                with patch.dict(os.environ, {'FLEET_TEST_OUTER_TIMEOUT': mode}), patch.object(subprocess.Popen, 'wait', wait):
                    with contextlib.redirect_stdout(io.StringIO()):
                        self.assertEqual(fleet.run(repo, timeout=15), 1)
                record_path = next((fleet.AI / 'logs').glob(repo.replace('/', '--') + '-*/run.json'))
                record = json.loads(record_path.read_text())
                self.assertEqual(record['failureCategory'], 'timeout')
                self.assertEqual(record['compute'][0]['cliAttemptOutcomes']['deadline'], 1)
                self.assertEqual(record['compute'][0]['failureCount'], 1)
                self.assertNotIn('private-timeout-diagnostic', record_path.read_text())
                self.assertIn('private-timeout-diagnostic', record_path.with_name('compute-controlled.json').read_text())
                if mode == 'valid':
                    self.assertEqual(record['completionState'], 'in_progress')
                    self.assertEqual(record['majorActions'], ['Checkpointed a completed observation'])
                else:
                    self.assertNotIn('completionState', record)
                    self.assertIn('Interrupted completion report was unreadable; private file retained.', record['warnings'])

    def test_backend_deadline_is_reported_when_outer_cli_returns_generic_failure(self):
        os.environ['FLEET_TEST_TIMEOUT'] = '1'
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0], timeout=15), 1)
        record_path = next((fleet.AI / 'logs').glob('*/run.json'))
        record = json.loads(record_path.read_text())
        self.assertEqual(record['status'], 'failure')
        self.assertEqual(record['failureCategory'], 'timeout')
        self.assertEqual(record['runtimeExitCode'], 1)
        self.assertEqual(record['compute'][0]['exitCode'], 124)
        self.assertIn('exceeded the turn deadline', record_path.with_name('summary.md').read_text())

    def test_failed_agent_preserves_work_and_writes_failure_receipt(self):
        os.environ['FLEET_TEST_FAIL'] = '1'
        output = self.root / 'published'
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0], timeout=15, output=output), 1)
        work = next((fleet.AI / 'worktrees' / self.projects[0].split('/')[-1]).iterdir())
        self.assertTrue((work / 'agent-change.txt').exists())
        receipt = json.loads(next((fleet.AI / 'logs').glob('*/run.json')).read_text())
        self.assertEqual(receipt['status'], 'failure')
        self.assertEqual(receipt['runtimeExitCode'], 17)
        prompt = next((fleet.AI / 'logs').glob('*/prompt.md'))
        report_path = prompt.with_name('agent-report.json')
        self.assertIn(f'Make repository changes only in {work}', prompt.read_text())
        self.assertIn('Follow emitted `rtk recall <hash>` before rerunning', prompt.read_text())
        self.assertIn('Read repository instructions separately from Git status and commits.', prompt.read_text())
        self.assertIn('Use `rtk bypass <command>` on the original invocation', prompt.read_text())
        self.assertIn('rtk-recover.py --store <Recovery store> <artifact reference>', prompt.read_text())
        self.assertIn('Run eligible human-readable shell checks as standalone commands', prompt.read_text())
        self.assertIn('Locate source with `rg -n` or a native symbol tool', prompt.read_text())
        self.assertIn('Read each relevant line range separately, expanding as needed.',
                      prompt.read_text())
        self.assertIn('Keep structured, byte-sensitive, and decision-critical evidence raw', prompt.read_text())
        self.assertIn(f'The required completion report at {report_path} is the sole run-output write',
                      prompt.read_text())
        self.assertIn(f'Before sending the final reply, write a non-secret JSON report to {report_path}',
                      prompt.read_text())
        self.assertIn('Use this absolute path or the AI_FLEET_REPORT environment variable.', prompt.read_text())
        self.assertIn('Verify the file exists at the required absolute path', prompt.read_text())
        self.assertTrue(receipt['failures'])
        self.assertEqual(receipt['rtkReceipts'], [{
            'adapterObservations': {'raw_bytes_observed': 400, 'presented_bytes_observed': 40},
            'actualProviderUsage': None,
        }])
        published = (output / 'run.json').read_text()
        self.assertEqual(json.loads(published), receipt)
        self.assertNotIn('private-transcript-marker', published)
        self.assertNotIn('private-compute-diagnostic', published)
        self.assertNotIn('private-compute-command', published)
        self.assertEqual(receipt['compute'][0]['failureCount'], 1)
        self.assertEqual(receipt['compute'][0]['events'], [
            {'command': '[private tool invocation]', 'exitCode': 17}, {'usage': {'input_tokens': 12}},
        ])
        compute = next((fleet.AI / 'logs').glob('*/compute-controlled.json')).read_text()
        self.assertIn('private-compute-diagnostic', compute)
        self.assertIn('private-compute-command', compute)
        self.assertFalse(list(output.rglob('events.jsonl')))
        private = list((fleet.AI / 'logs').glob('*/rtk-open-code-*/events.jsonl'))
        self.assertEqual(len(private), 1)
        self.assertEqual(private[0].read_text(), 'private-transcript-marker')
        summary = next((fleet.AI / 'logs').glob('*/summary.md')).read_text()
        self.assertIn('No passing-test claim', summary)
        self.assertIn('rtkReceipts', summary)
        self.assertNotIn('private-transcript-marker', summary)
        self.assertNotIn('private-compute-diagnostic', summary)
        self.assertNotIn('private-compute-command', summary)

    def parallel(self, repositories):
        queue = multiprocessing.Queue()
        children = [multiprocessing.Process(target=invoke, args=(r, queue, str(fleet.AI), os.environ['PATH'])) for r in repositories]
        for child in children:
            child.start()
        for child in children:
            child.join(20)
            self.assertFalse(child.is_alive())
            self.assertEqual(child.exitcode, 0)
        self.assertEqual([queue.get(timeout=2) for _ in children], [0, 0])
        return sorted(json.loads(p.read_text()) for p in (fleet.AI / 'logs').glob('*/test-agent-interval.json'))

    def test_same_repository_mutations_are_serialized(self):
        first, second = self.parallel([self.projects[0], self.projects[0]])
        self.assertGreaterEqual(second[0], first[1])

    def test_different_repositories_execute_concurrently(self):
        first, second = self.parallel(self.projects)
        self.assertLess(second[0], first[1])

    def test_clean_submodule_worktree_is_retained_without_false_failure(self):
        local = fleet.AI / 'repos' / self.projects[0].split('/')[-1]
        (local / '.gitmodules').write_text('# Controlled submodule fixture\n')
        subprocess.run(['git','add','.gitmodules'],cwd=local,check=True)
        subprocess.run(['git','-c','user.name=FleetTest','-c','user.email=test@example.invalid','commit','-m','test: submodule metadata'],cwd=local,capture_output=True,check=True)
        subprocess.run(['git','push','origin','main'],cwd=local,capture_output=True,check=True)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0],timeout=15),0)
        record=json.loads(next((fleet.AI/'logs').glob('*/run.json')).read_text())
        self.assertTrue(any('submodule' in w for w in record['warnings']))

    def test_in_progress_report_cannot_publish_clean_commit(self):
        os.environ['FLEET_TEST_IN_PROGRESS'] = '1'
        repo = self.projects[0]
        local = fleet.AI / 'repos' / repo.split('/')[-1]
        before = fleet.command(['git', 'ls-remote', 'origin', 'refs/heads/main'], local)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(repo, timeout=15), 1)
        self.assertEqual(fleet.command(['git', 'ls-remote', 'origin', 'refs/heads/main'], local), before)
        record = json.loads(next((fleet.AI / 'logs').glob('*/run.json')).read_text())
        self.assertEqual(record['completionState'], 'in_progress')
        self.assertEqual(record['runtimeExitCode'], 0)
        self.assertNotEqual(record['baseCommit'], record['resultCommit'])
        self.assertIn('Agent completion evidence remains in progress; no publication', record['failures'])

    def test_reported_failed_check_prevents_publication(self):
        os.environ['FLEET_TEST_BAD_CHECK'] = '1'
        local = fleet.AI / 'repos' / self.projects[0].split('/')[-1]
        before = fleet.command(['git','ls-remote','origin','refs/heads/main'],local)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0],timeout=15),1)
        self.assertEqual(before,fleet.command(['git','ls-remote','origin','refs/heads/main'],local))

    def test_numeric_exit_evidence_controls_publication(self):
        for repository, expected, status in ((self.projects[0], None, 1), (self.projects[1], 7, 0)):
            with self.subTest(expected=expected):
                check = {'command': 'controlled check', 'status': 'passed', 'exit_code': 7}
                if expected is not None:
                    check['expected_exit_code'] = expected
                os.environ['FLEET_TEST_CHECKS'] = json.dumps([check])
                local = fleet.AI / 'repos' / repository.split('/')[-1]
                before = fleet.command(['git', 'ls-remote', 'origin', 'refs/heads/main'], local)
                with contextlib.redirect_stdout(io.StringIO()):
                    self.assertEqual(fleet.run(repository, timeout=15), status)
                after = fleet.command(['git', 'ls-remote', 'origin', 'refs/heads/main'], local)
                self.assertEqual(before == after, status == 1)
                record_path = next((fleet.AI / 'logs').glob(repository.replace('/', '--') + '-*/run.json'))
                record = json.loads(record_path.read_text())
                self.assertEqual(record['tests'][0]['exit_code'], 7)
                expectation = 0 if expected is None else expected
                rendered = "failed" if status else "passed"
                self.assertIn(f'{rendered} (exit 7, expected {expectation})',
                              (record_path.parent / 'summary.md').read_text())

    def test_non_descendant_result_prevents_publication(self):
        os.environ['FLEET_TEST_ORPHAN'] = '1'
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0],timeout=15),1)
        record=json.loads(next((fleet.AI/'logs').glob('*/run.json')).read_text())
        self.assertEqual(record['failureCategory'],'commit-lineage')

    def test_noop_run_without_changes_or_major_actions_fails_red(self):
        os.environ['FLEET_TEST_NOOP'] = '1'
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(fleet.run(self.projects[0], timeout=15), 1)
        record = json.loads(next((fleet.AI / 'logs').glob('*/run.json')).read_text())
        self.assertEqual(record['status'], 'failure')
        self.assertEqual(record.get('failureCategory'), 'no-op')
        self.assertFalse(record.get('files'))
        self.assertFalse(record.get('majorActions'))

    def test_secret_redaction_and_repository_allowlist(self):
        self.assertEqual(fleet.scrub('ghp_' + 'A' * 40), '[REDACTED]')
        with self.assertRaises(ValueError):
            fleet.project('heymegabyte/agent-skills')
        with self.assertRaises(ValueError):
            fleet.project('unapproved/repository')


if __name__ == '__main__':
    unittest.main()
