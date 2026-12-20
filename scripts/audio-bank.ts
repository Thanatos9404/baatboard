import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

// One length-prefixed JSON index, followed by consecutive MP3 byte ranges.
// No message ID or language needs to reach a server during playback.
export function buildAudio() {
  const transcript = JSON.parse(readFileSync('src/voice-manifest.json', 'utf8'))
  const names = Object.keys(transcript).sort()
  assert.deepEqual(readdirSync('recordings').sort(), names)
  const positions: Record<string, [number, number]> = {}
  const parts: Buffer[] = []
  let offset = 0
  for (const name of names) {
    assert.match(name, /^[a-z]+-(en|hi)\.mp3$/)
    const bytes = readFileSync('recordings/' + name)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), transcript[name].sha256)
    positions[name] = [offset, bytes.length]
    parts.push(bytes)
    offset += bytes.length
  }
  const index = Buffer.from(JSON.stringify(positions))
  const header = Buffer.alloc(4)
  header.writeUInt32LE(index.length)
  return Buffer.concat([header, index, ...parts])
}
