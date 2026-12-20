// The optional walkthrough lives outside the offline board. Use the same
// locally bundled fonts, with no extra external request or CDN dependency.
import { readFile, writeFile, readdir, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
const directory = 'dist/demo/'
const [sheet] = (await readdir('dist/assets')).filter((x) => x.endsWith('.css'))
const fonts = (await readFile('dist/assets/' + sheet, 'utf8')).match(/@font-face\{[^}]+\}/g)
assert.equal(fonts?.length, 2)
const style = await readFile('public/demo/guide.css', 'utf8')
await writeFile(directory + 'guide.css', fonts.join('\n') + '\n' + style)
const file = directory + 'BaatBoard-demo.mp4'
assert.ok((await stat(file)).size < 5000000)
const tracks = await Promise.all(
  ['en', 'hi'].map(async (lang) => {
    const text = await readFile(directory + lang + '.vtt', 'utf8')
    assert.ok(text.startsWith('WEBVTT'))
    return text.split(/\r?\n/).filter((l) => l.includes('-->'))
  }),
)
assert.equal(tracks[0].length, 30)
assert.deepEqual(tracks[0], tracks[1])
console.log('Optional video • English and Hindi caption times match')
