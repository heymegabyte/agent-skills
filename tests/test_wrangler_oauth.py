"""Synthetic config only. No provider access."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

READER = Path(__file__).resolve().parents[1] / 'bin/wrangler-oauth-scope.py'


class Scope(unittest.TestCase):
    def run_reader(self, data, fmt='json', valid=True):
        result = subprocess.run([sys.executable, '-IB', str(READER), fmt],
                                input=data if isinstance(data, bytes) else data.encode(),
                                capture_output=True, timeout=5)
        self.assertNotIn(b'CANARY', result.stdout + result.stderr)
        if valid:
            self.assertEqual((result.returncode, result.stderr), (0, b''))
            return json.loads(result.stdout)
        self.assertEqual((result.returncode, result.stdout), (2, b''))
        self.assertEqual(result.stderr, b'Unverified Wrangler configuration\n')

    def test_environments(self):
        expected = [
            dict(environment=None, variables=['GOOGLE_CLIENT_ID'], required=[]),
            dict(environment='default', variables=[], required=['GOOGLE_CLIENT_SECRET']),
            dict(environment='prod', variables=['AUTH_GITHUB_ID'], required=['OAUTH_KEY']),
        ]
        self.assertEqual(self.run_reader(r'''{
            // "vars": {"GOOGLE_CANARY":"ignored"},
            "vars": {"GOOGLE_CLIENT_ID":"\\\"//", "nested":{"GOOGLE_CANARY":"x"}},
            "env": {
                "prod": {"vars":{"AUTH_GITHUB_ID":"CANARY"},
                         "secrets":{"required":["OTHER","GOOGLE_CANARY.invalid","OAUTH_KEY",]},},
                /* order */ "default":{"secrets":{"required":["GOOGLE_CLIENT_SECRET"]}}
            },
        }''', 'jsonc'), expected)
        self.assertEqual(self.run_reader('''
            vars = { "GOOGLE_CLIENT_ID" = "CANARY" }
            [other]
            GOOGLE_CANARY = "unused"
            [env.prod.vars]
            "AUTH_GITHUB_ID" = "ignored"
            [env.prod.secrets]
            required = [
              "OAUTH_KEY",
            ]
            [env.default]
            secrets = { required = ["GOOGLE_CLIENT_SECRET"] }
        ''','toml'), expected)

    def test_comment_endings(self):
        for line_break in ('\r', '\n', '\r\n'):
            data = '{// comment' + line_break + '"vars":{"GOOGLE_ID":"CANARY"},\n"name":"x"}// end'
            self.assertEqual(self.run_reader(data, 'jsonc')[0]['variables'], ['GOOGLE_ID'])

    def test_module_load(self):
        import runpy
        module = runpy.run_path(str(READER))
        self.assertEqual(module['inventory'](b'{}', 'json')[0]['environment'], None)

    def test_empty(self):
        for data, fmt in [('{}','json'), ('\ufeff{/**/}', 'jsonc'), ('# empty','toml')]:
            self.assertEqual(self.run_reader(data, fmt), [dict(environment=None, variables=[], required=[])])

    def test_reject(self):
        for data in ('[]','{"vars":{},"vars":{}}','{"env":[]}','{"env":{"":{}}}',
                     '{"env":{"prod":null}}','{"vars":null}','{"secrets":[]}',
                     '{"secrets":{"required":["GOOGLE_CLIENT_ID",2]}}',
                     '{"secrets":{"required":[""]}}', '{"secrets":{"required":"CANARY"}}','{"vars":{"x":NaN}}',
                     '{"vars":{},}', b'\xffCANARY', b'{}' + b' ' * 2097151, '['*2000):
            with self.subTest(length=len(data)):
                self.run_reader(data, valid=False)
        for fmt, data in [('yaml','{}'),('jsonc','{/*CANARY'),('jsonc','{,}'),
                          ('jsonc','{"env":{},,}'),('jsonc','{"x":"CANARY}'),
                          ('toml','[vars]\n[vars]'),('toml','[env.prod]\nvars="CANARY"')]:
            with self.subTest(fmt=fmt):
                self.run_reader(data, fmt, False)


if __name__ == '__main__':
    unittest.main()
