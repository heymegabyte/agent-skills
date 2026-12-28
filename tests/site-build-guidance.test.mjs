import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const dir = new URL('../15-site-generation/', import.meta.url)
const guide = readFileSync(new URL('build-breaking-rules.md', dir), 'utf8')

test('site checks retain topic coverage and reference real validators', () => {
  assert.equal(new Set(guide.match(/^## .+$/gm)).size, 66)
  const names = new Set(guide.match(/validate-[\w-]+\.mjs/g))
  assert.ok(names.has('validate-jsonld-schema.mjs'))
  assert.deepEqual([...names].filter(name => !existsSync(new URL(name, dir))), [])
})

test('migration examples use source, destination and status', () => {
  const rules = [...guide.matchAll(/`(\/[^ `]+) (\S+) (301)`/g)]
  assert.ok(rules.length >= 3)
  for (const [, from, to] of rules) {
    assert.match(to, /^(?:https:\/\/|\/)/)
    assert.notEqual(from, to)
  }
  assert.doesNotMatch(guide, /\S+ 301 (?:https:|\/|canonical-url)/)
  assert.match(guide, /Worker code/)
})

test('profile and media checks require real evidence', () => {
  assert.doesNotMatch(guide, /headshot fallback|ElevenLabs|each containing `<cite>`/i)
  assert.match(guide, /<figcaption>/)
  assert.match(guide, /EventSource\.close\(\)/)
})

test('typed slots handle refusals and do not depend on cache hits', () => {
  assert.match(guide, /text\.format/)
  assert.match(guide, /output_config\.format/)
  assert.match(guide, /refusal/)
  assert.match(guide, /safeParse/)
  assert.doesNotMatch(guide, /59\/60|≥3 distinct `cache_control`/)
})
