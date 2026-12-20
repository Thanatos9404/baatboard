// Embed an allowlist of build outputs, including the content digest for every response.
// This script runs after Vite and ships no path to the developer's machine.
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { join, sep } from 'node:path'

const template = await readFile(new URL('./worker.js', import.meta.url), 'utf8')
const dir = 'dist'
const entries = []
let total = 0
for (const name of await readdir(dir, { recursive: true, withFileTypes: true })) {
  if (!name.isFile() || ['sw.js', 'preview.png'].includes(name.name)) continue
  const file = join(name.parentPath, name.name)
  let path = file.slice(dir.length).split(sep).join('/')
  // The optional online walkthrough includes a film. Never fetch it on a
  // board visit or include it in the core offline download.
  if (path.startsWith('/demo/')) continue
  if (path === '/index.html') path = '/'
  assert.ok(/^\/(?:[\w-]+\/)?[\w.-]*$/.test(path), 'Unexpected asset ' + path)
  assert.ok(!path.includes('.map') && !path.includes('.env') && !path.includes('..'))
  const contents = await readFile(file)
  total += contents.length
  entries.push([path, createHash('sha256').update(contents).digest('base64')])
}
entries.sort(([a], [b]) => (a < b ? -1 : 1))
assert.equal(entries.filter(([n]) => n.endsWith('.mp3')).length, 0)
assert.ok(entries.some(([n]) => n === '/audio.bin'))
assert.ok(entries.some(([n]) => n === '/'))
assert.ok(entries.some(([n]) => n === '/board.pdf'))
assert.ok(total < 4000000, 'Offline files exceed the 4 MB budget. Check artwork and PDF dimensions.')
const files = JSON.stringify(Object.fromEntries(entries))
const build = createHash('sha256').update(template).update(files).digest('hex').slice(0, 20)
await writeFile('dist/sw.js', template.replace('__FILES__', files).replace('__BUILD__', build))
console.log('Offline • ' + entries.length + ' assets • ' + total + ' bytes • ' + build)
