// Package only the built, public client. No server, model download or project checkout is needed.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
const types = {
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
function inline(path) {
  const mime = types[extname(path)]
  assert.ok(mime, 'Unrecognized asset ' + path)
  return 'data:' + mime + ';base64,' + readFileSync('dist' + path).toString('base64')
}
const hash = (text) => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'"
const files = readdirSync('dist/assets')
function one(type) {
  const matches = files.filter((name) => name.endsWith(type))
  assert.equal(matches.length, 1)
  return readFileSync('dist/assets/' + matches[0], 'utf8').replace(/\r\n?/g, '\n')
}
const code = one('.js')
const style = one('.css').replace(
  /url\(["']?(\/assets\/[\w.-]+\.woff2)["']?\)/g,
  (_, path) => 'url(' + inline(path) + ')',
)
assert.ok(!/<\/script/i.test(code))
assert.ok(!style.includes('/assets/'))
const paths = [
  '/mark.svg',
  '/art/needs.webp',
  '/art/feelings.webp',
  '/art/people.webp',
  '/art/pair.webp',
  '/board-qr.svg',
  '/audio.bin',
  '/board.pdf',
  '/credits.txt',
]
const media = JSON.stringify(Object.fromEntries(paths.map((path) => [path, inline(path)])))
const policy =
  "default-src 'none'; script-src " +
  hash(code) +
  '; style-src ' +
  hash(style) +
  "; font-src data:; img-src data:; media-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"
const page = [
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta http-equiv="Content-Security-Policy" content="' + policy + '">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  '<meta name="referrer" content="no-referrer"><title>BaatBoard · Offline</title>',
  '<link rel="icon" href="' + inline('/mark.svg') + '">',
  '<style>' + style + '</style></head><body><div id="root"></div>',
  '<noscript>Open this file in a browser with JavaScript enabled. कृपया जावास्क्रिप्ट चालू करें।</noscript>',
  '<script type="application/json" id="board-assets">' + media + '</script>',
  '<script type="module">' + code + '</script></body></html>',
].join('\n')
const size = Buffer.byteLength(page)
assert.ok(size < 4500000, 'Keep the portable file under 4.5 MB')
mkdirSync('release', { recursive: true })
writeFileSync('release/BaatBoard.html', page)
console.log('Standalone • ' + size + ' bytes • release/BaatBoard.html')
