import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const server = `#!/usr/bin/env python3
import json, sys
from pathlib import Path

def send(message):
    print(json.dumps({"jsonrpc": "2.0", **message}), flush=True)

assert json.loads(input())["method"] == "initialize"
send({"id": 1, "result": {"protocolVersion": "2025-03-26", "capabilities": {"tools": {}}}})
assert json.loads(input())["method"] == "notifications/initialized"
assert json.loads(input())["method"] == "tools/call"
response = json.loads(Path("response.json").read_text())
if response.pop("ping", False):
    send({"method": "notifications/message", "params": {"level": "info", "data": "Busy"}})
    send({"method": "ping", "id": 2})
    assert json.loads(input()) == {"jsonrpc": "2.0", "id": 2, "result": {}}
send(response)
`;

const client = `
import runpy, sys
from pathlib import Path
script = Path(sys.argv[1])
sys.path.insert(0, str(script.parent))
references = runpy.run_path(str(script))["references"]
try:
    report = references(Path.cwd(), Path.cwd(), str(Path.cwd() / "worker"), {})
except (RuntimeError, ValueError):
    print("rejected")
else:
    print(sum(report.values()))
`;

function verify(t, response, expected = 'rejected') {
  const cwd = mkdtempSync(join(tmpdir(), 'rename-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'worker'), server, { mode: 0o700 });
  writeFileSync(join(cwd, 'response.json'), JSON.stringify({ id: 2, ...response }));
  const script = join(import.meta.dirname, '../bin/serena-task-rename.py');
  const result = spawnSync('python3', ['-B', '-c', client, script], {
    cwd,
    encoding: 'utf8',
    timeout: 8000,
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  assert.equal(result.stdout.trim(), expected);
}

const valid = { content: [{ type: 'text', text: '{}' }], structuredContent: { result: '{}' } };

test('Serena handles a simultaneous ping with the same ID and preserves caller multiplicity', (t) => {
  const call = { name_path: 'caller' };
  const result = JSON.stringify({ 'client.py': { Function: [call, call] } });
  verify(
    t,
    {
      ping: true,
      result: { content: [{ type: 'text', text: result }], structuredContent: { result } },
    },
    '2',
  );
});

test('Serena permits empty reference sets', (t) => verify(t, { result: valid }, '0'));

for (const [name, response] of Object.entries({
  version: { jsonrpc: '1.0', result: valid },
  mixed: { method: 'ping', result: valid },
  errorFlag: { result: { ...valid, isError: 'false' } },
  text: { result: { ...valid, content: [{ type: 'text', text: 42 }] } },
  nullGroups: { result: { ...valid, structuredContent: null } },
  objectResult: { result: { ...valid, structuredContent: { result: {} } } },
  blankCaller: {
    result: {
      ...valid,
      structuredContent: { result: '{"a.py":{"Function":[{"name_path":" "}]}}' },
    },
  },
})) {
  test(`Serena rejects malformed ${name} evidence cleanly`, (t) => verify(t, response));
}
