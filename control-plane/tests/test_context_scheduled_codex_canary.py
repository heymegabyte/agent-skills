"""Contracts for removing only terminal, disposable Codebase Memory indexes."""

import json
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch


class DisposableGraphCleanup(unittest.TestCase):
    def setUp(self):
        source = Path(__file__).resolve().parents[1] / 'context-scheduled-codex-canary.py'
        self.cleanup = runpy.run_path(str(source))['cleanup_graph']
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.run_id = 'cbc2ebce-eec0-46f1-854d-3fa8ac61587d'
        self.outer_id = 'example--fixture-123'
        self.checkout = self.root / 'ai/worktrees/fixture' / self.outer_id
        self.name = 'fleet_' + self.run_id.replace('-', '')
        self.plan = {'graphBinary': '/test/cbm'}
        self.report = {'gatewayRunId': self.run_id, 'runId': self.outer_id, 'project': 'example/fixture',
                       'status': 'success', 'runtimeExitCode': 0, 'endedAt': '2026-12-02T12:00:00Z'}
        request = self.root / 'ai/logs' / self.outer_id / 'graph-request.json'
        request.parent.mkdir(parents=True)
        request.write_text(json.dumps({'runId': self.run_id, 'repoId': 'example/fixture',
                                       'checkout': str(self.checkout)}))
        request.chmod(0o600)
        self.rows = {self.name: str(self.checkout), 'retained-checkpoint': '/production/worktree'}
        self.calls = []
        patcher = patch.dict(self.cleanup.__globals__, execute=self.cbm)
        patcher.start()
        self.addCleanup(patcher.stop)

    def cbm(self, binary, command, quiet, output, tool, flag, value):
        self.assertEqual((binary, command, quiet, output), ('/test/cbm', 'cli', '--quiet', '--json'))
        self.calls.append(tool)
        if tool == 'list_projects':
            self.assertEqual((flag, value), ('--format', 'json'))
            return json.dumps({'structuredContent': {'projects': [
                {'name': name, 'root_path': path} for name, path in self.rows.items()
            ]}}).encode()
        self.assertEqual((tool, flag, value), ('delete_project', '--project', self.name))
        del self.rows[value]
        return b'{"isError": false}'

    def test_terminal_success_and_idempotent_retry(self):
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), 'removed')
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), 'absent')
        self.assertEqual(self.rows, {'retained-checkpoint': '/production/worktree'})
        self.assertEqual(self.calls.count('delete_project'), 1)

    def test_terminal_failure_is_eligible(self):
        report = self.report | {'status': 'failure', 'runtimeExitCode': 1, 'failureCategory': 'completion-evidence'}
        self.assertEqual(self.cleanup(self.root, self.plan, report, True), 'removed')

    def test_active_gateway_and_indeterminate_timeout_are_retained(self):
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, False), 'retained-unproven')
        report = self.report | {'status': 'failure', 'failureCategory': 'timeout'}
        self.assertEqual(self.cleanup(self.root, self.plan, report, True), 'retained-unproven')
        home = self.root / 'logs' / self.run_id / 'home-active'
        home.mkdir(parents=True)
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), 'retained-unproven')
        self.assertEqual(self.calls, [])

    def test_matching_name_with_foreign_path_is_retained(self):
        self.rows[self.name] = '/production/worktree'
        self.assertEqual(self.cleanup(self.root, self.plan, self.report, True), 'retained-mismatch')
        self.assertIn(self.name, self.rows)
        self.assertEqual(self.calls, ['list_projects'])
