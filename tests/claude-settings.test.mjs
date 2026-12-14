import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

const settings = JSON.parse(readFileSync(new URL('../settings.json', import.meta.url), 'utf8'))

function workspace(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'catalog with spaces '))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const env = { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1' }
  function run(file, args, input = '') {
    return execFileSync(file, args, { cwd, env, input, encoding: 'utf8' }).trimEnd()
  }
  return {
    cwd,
    git: (...args) => run('git', args),
    display: (input) => run('/bin/sh', ['-c', settings.statusLine.command], JSON.stringify(input)),
  }
}

test('status uses current workspace and counts recent commits and unstaged paths', (t) => {
  const launch = workspace(t)
  const { cwd, git } = workspace(t)
  git('init', '-q', '-b', 'review')
  const path = join(cwd, 'one file')
  writeFileSync(path, 'before')
  git('add', '.')
  git('-c', 'user.name=Review', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture')
  writeFileSync(path, 'after')
  const input = { workspace: { current_dir: cwd, project_dir: launch.cwd } }
  const name = cwd.split('/').at(-1)
  assert.equal(launch.display(input), 'review | ' + name + ' | 1c 1m')
  git('switch', '-q', '--detach')
  assert.equal(launch.display(input), git('rev-parse', '--short', 'HEAD') + ' | ' + name + ' | 1c 1m')
})

test('outside Git the command preserves spaces without inventing counts', (t) => {
  const { cwd, display } = workspace(t)
  assert.equal(display({}), '- | ' + cwd.split('/').at(-1))
})

test('leave path matching to the native client and advertise supported shortcuts', () => {
  assert.equal(Object.hasOwn(settings, 'fileSuggestion'), false)
  const tips = settings.spinnerTipsOverride.tips.join('\n')
  assert.match(tips, /Ctrl\+G/)
  assert.doesNotMatch(tips, /PostCompact|auto-reviewed|Ctrl\+E opens/)
})
