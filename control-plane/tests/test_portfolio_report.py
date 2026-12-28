import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('portfolio_report', Path(__file__).resolve().parents[1] / 'portfolio-health.py')
health = importlib.util.module_from_spec(spec)
spec.loader.exec_module(health)


class PortfolioReportTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.logs = Path(directory.name)

    def receipt(self, index, identifier):
        path = self.logs / str(index)
        path.mkdir()
        (path / 'run.json').write_text(json.dumps({
            'project': 'org/a.b', 'runId': identifier, 'status': 'failure',
            'startedAt': '2026-01-02T00:00:00Z',
        }))

    def report(self, rows):
        with patch.object(health, 'command', side_effect=[json.dumps(rows), 'active']):
            return health.project_health({'repository': 'org/a.b'}, self.logs)

    def github(self, number, state):
        return {'databaseId': number, 'status': state, 'createdAt': '2026-01-01T00:00:00Z'}

    def test_multiple_turns_do_not_evict_authoritative_result(self):
        self.receipt(0, 'org--a.b-42-1')
        self.receipt(1, 'org--a.b-42-2-55')
        for index in range(2, 15):
            self.receipt(index, f'org--a.b-42-3-55-{index:032x}')
        report = self.report([dict(self.github(42, 'completed'), conclusion='success')])
        self.assertEqual([run['runId'] for run in report['recentRuns']], ['42'])
        self.assertEqual(report['failureStreak'], 0)

    def test_suffix_collision_cannot_discard_other_turns(self):
        ids = ['org--a.b-local-42-1', 'org--a.b-71-42-1', 'org--axb-42-1']
        for index, identifier in enumerate(ids):
            self.receipt(index, identifier)
        report = self.report([self.github(42, 'success')])
        self.assertCountEqual([run['runId'] for run in report['recentRuns']], ids + ['42'])

    def test_unobserved_workflow_retains_local_turns(self):
        for index in range(2):
            self.receipt(index, f'org--a.b-42-3-55-{index:032x}')
        self.assertEqual(self.report([])['failureStreak'], 2)

    def test_unsupported_observations_are_skipped(self):
        for field, value in [('databaseId', None), ('databaseId', True), ('databaseId', 0), ('databaseId', 'bad'),
                             ('status', ['success']), ('createdAt', '2026-01-01'),
                             ('createdAt', '0001-01-01T00:00:00+04:00')]:
            with self.subTest(field=field, value=value):
                row = self.github(42, 'success')
                row[field] = value
                self.assertEqual(self.report([row])['recentRuns'], [])

    def test_statuses_and_offset_order(self):
        rows = [dict(self.github(i + 1, status), createdAt=f'2026-01-01T0{i}:00:00Z')
                for i, status in enumerate(['failure', 'stale', 'startup_failure', 'pending', 'requested'])]
        rows.append(dict(self.github(6, 'failure'), createdAt='2026-01-01T07:00:00+04:30'))
        report = self.report(rows)
        self.assertEqual([run['runId'] for run in report['recentRuns']], ['5', '4', '6', '3', '2', '1'])
        self.assertEqual(report['failureStreak'], 2)

    def test_disappearing_receipt(self):
        (self.logs / 'turn').mkdir()
        (self.logs / 'turn' / 'run.json').symlink_to('removed')
        self.assertEqual(self.report([])['recentRuns'], [])
