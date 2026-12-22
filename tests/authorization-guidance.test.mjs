import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const directory = new URL('../rules/', import.meta.url)
const rule = name => readFileSync(new URL(name + '.md', directory), 'utf8')
const browser = rule('browser-profile-unblocks-gated-actions')
const autonomy = rule('full-autonomy')
const learning = rule('prompt-as-training-signal')
const fleet = rule('autonomous-ceo-fleet-operations')
const solo = rule('solo-rituals-eliminated')
const provider = rule('agent-provider-policy')
const always = rule('always')

test('browser identity and publishing authority stay separate', () => {
  assert.doesNotMatch(browser, /automation token|profile IS a credential source/i)
  assert.match(browser, /npm whoami.*identity.*permission/i)
  assert.match(browser, /granular.*expiry/i)
  assert.match(browser, /trusted publishing/i)
  assert.match(autonomy, /silence.*approval/i)
  assert.match(always, /honor.*stop/i)
})

test('learning covers all prompt shapes without generalizing a selection', () => {
  assert.match(learning, /eight prompt shapes/i)
  assert.equal(learning.match(/^### \d+\./gm)?.length, 8)
  assert.match(learning, /status.*checkpoint/i)
  assert.match(learning, /selection.*current/i)
})

test('coordinators and prototypes respect external boundaries', () => {
  assert.match(fleet, /explicit authorization.*send/i)
  assert.match(fleet, /D1.*restore.*approval/i)
  assert.match(solo, /public.*authorization/i)
  assert.match(solo, /9\/10/)
})

test('provider checks are scoped to the client and real local resources', () => {
  assert.match(provider, /agy login --status.*Antigravity/)
  assert.match(provider, /launcher.*does not accept .gemini./i)
  assert.doesNotMatch(provider, /bin\/research-orchestrator\.sh/)
  for (const text of [browser, autonomy, learning, fleet, solo, provider, always]) {
    for (const [, link] of text.matchAll(/\]\(([\w./-]+\.md)(?:#[^)]*)?\)/g)) {
      assert.ok(existsSync(new URL(link, directory)), link)
    }
  }
})
