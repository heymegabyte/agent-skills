import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const command = fileURLToPath(new URL('../bin/agent-resume.sh', import.meta.url))

function fixture(t, body = '{}', name = 'progress file.json') {
  const dir = mkdtempSync(join(tmpdir(), 'resume-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, name)
  writeFileSync(path, body, { mode: 0o600 })
  return path
}

function run(...args) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 3000 })
  assert.ifError(result.error)
  return result
}

function reject(...args) {
  const result = run(...args)
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /^agent-resume:/)
}

test('shows optional fields and preserves Unicode and step order', t => {
  const result = run(fixture(t, JSON.stringify({
    task: 'Résumé', status: 'waiting', summary: 'ready', remaining_steps: ['one', 'two'],
  })))
  assert.equal(result.status, 0)
  assert.match(result.stdout, /Résumé.*waiting.*ready.*- one\n  - two/s)
  assert.match(run(fixture(t)).stdout, /Untitled task.*unknown.*No remaining steps/s)
})

test('neutralizes control sequences and forged headings in names and fields', t => {
  const result = run(fixture(t, JSON.stringify({
    task: 'ok\nStatus: done', summary: '\x1b[31m', remaining_steps: ['x\u202ey'],
  }), 'report\r.json'))
  assert.equal(result.status, 0)
  assert.doesNotMatch(result.stdout, /[\r\x1b\u202e]|\nStatus: done/)
  assert.match(result.stdout, /untrusted/i)
})

test('refuses symlinks, unsafe permissions, directories and special files', t => {
  const file = fixture(t)
  symlinkSync(file, file + '.link')
  reject(file + '.link')
  chmodSync(file, 0o620)
  reject(file)
  reject(tmpdir())
  execFileSync('mkfifo', [file + '.fifo'])
  reject(file + '.fifo')
})

test('refuses extra arguments and missing files', t => {
  const file = fixture(t)
  reject(file, file)
  reject(file + '.missing')
})

for (const [name, body] of Object.entries({
  stream: '{}\n{}', duplicate: '{"task":"a","task":"b"}', empty: '', array: '[]',
  malformed: '{"task":', invalid: Buffer.from([123, 255, 125]), steps: '{"remaining_steps":[42]}',
  type: '{"status":false}', constant: '{"value":NaN}', large: ' '.repeat(1024 * 1024) + '{}',
})) {
  test('refuses invalid progress before output: ' + name, t => reject(fixture(t, body)))
}
