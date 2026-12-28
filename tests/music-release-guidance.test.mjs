import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { scanCatalog } from '../bin/lib/audit-catalog.mjs'

const root = new URL('../', import.meta.url)
const name = 'album-release-press-and-promo'
const release = scanCatalog(fileURLToPath(root), { authoring: true })
  .find(entry => entry.file === `rules/${name}.md`)
const read = slug => readFileSync(new URL(`rules/${slug}.md`, root), 'utf8')

test('release discovery preserves private draft scope', () => {
  assert.match(release.description, /draft.*private/i)
  assert.match(release.description, /publish only.*authorized/i)
  assert.doesNotMatch(release.description, /auto-ships|no prompt required/i)
})

test('the incoming checklist keeps promotion within scope', () => {
  const link = read('feature-expansion-mandate').split('\n').find(line => line.includes(name))
  assert.match(link, /draft.*private/i)
  assert.doesNotMatch(link, /every release ships/i)
})

test('the release procedure separates preview, publication and sends', () => {
  const body = read(name)
  assert.match(body, /signed.out.*preview/i)
  assert.match(body, /draft.*sitemap.*feed/i)
  assert.match(body, /ship authorized on-site surfaces/i)
  assert.match(body, /datePublished.*release date/)
  assert.match(body, /explicit send authority/i)
})
