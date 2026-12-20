import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { catalog, clip, languages } from '../src/catalog'
import { buildAudio } from '../scripts/audio-bank'
import { unpack } from '../src/audio'

test('one privacy-preserving audio request contains all 46 unchanged MP3 files', async () => {
  const data = Uint8Array.from(buildAudio()).buffer
  const bank = unpack(data)
  assert.equal(bank.size, catalog.length * 2)
  for (const card of catalog)
    for (const language of languages) {
      const name = clip(card, language)
      const file = bank.get(name)
      assert.ok(file)
      assert.equal(file.type, 'audio/mpeg')
      assert.deepEqual(Buffer.from(await file.arrayBuffer()), readFileSync('recordings/' + name))
    }
  assert.throws(() => unpack(data.slice(0, -8)))
  assert.throws(() => unpack(new ArrayBuffer(10)))
  assert.throws(() => unpack(new ArrayBuffer(2)))
})
