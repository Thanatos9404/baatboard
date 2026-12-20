import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { cardsIn, catalog, clip, groups, languages, spoken } from '../src/catalog'
import manifest from '../src/voice-manifest.json'

const artOrder = {
  quick: 'yes no unsure stop help',
  needs: 'pain thirst toilet sit blanket pillow',
  feelings: 'cold hot scared tired nausea okay',
  people: 'stay family nurse interpreter repeat privacy',
}
test('the same words must stay with the same pictures on screen and on paper', () => {
  assert.equal(new Set(catalog.map((c) => c.id)).size, catalog.length)
  for (const g of groups) {
    assert.equal(
      cardsIn(g)
        .map((c) => c.id)
        .join(' '),
      artOrder[g],
    )
    if (g !== 'quick') {
      const buf = readFileSync('public/art/' + g + '.webp')
      assert.equal(buf.toString('ascii', 8, 12), 'WEBP')
    }
  }
})
test('each core button has both a short label and an explicit sentence in each script', () => {
  for (const c of catalog) {
    assert.match(c.id, /^[a-z]+$/)
    for (const t of c.hi) assert.match(t, /\p{Script=Devanagari}/u)
    for (const t of c.en) assert.match(t, /[a-z]/i)
    for (const lang of languages) {
      assert.ok(c[lang][0].length <= 20)
      assert.ok(spoken(c, lang).length <= 60)
    }
  }
  assert.equal(spoken({ kind: 'own', text: 'Nani' }, 'hi'), 'Nani')
})
test('no stale audio, missing recordings or drifting transcripts', () => {
  const expected: string[] = []
  for (const c of catalog)
    for (const lang of languages) {
      const path = clip(c, lang)
      const name = path.slice(7)
      expected.push(name)
      const audio = readFileSync('public' + path)
      const row = manifest[name as keyof typeof manifest]
      assert.equal(row.text, c[lang][1], name + ' needs to be voiced again')
      assert.equal(row.voice, lang === 'hi' ? 'hf_alpha' : 'af_heart')
      assert.equal(createHash('sha256').update(audio).digest('hex'), row.sha256)
      assert.ok(audio.byteLength > 1500 && audio.byteLength < 75000)
    }
  assert.deepEqual(Object.keys(manifest).sort(), expected.sort())
  assert.deepEqual(readdirSync('public/voice').sort(), expected)
})
