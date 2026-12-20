import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

export const digest = (data) => createHash('sha256').update(data).digest('hex')
export const jsonAt = (file) => JSON.parse(readFileSync(file, 'utf8'))
export const inputs = [
  'src/Paper.tsx',
  'src/Visuals.tsx',
  'src/spelling.ts',
  'src/styles/paper.css',
  'public/art/needs.webp',
  'public/art/feelings.webp',
  'public/art/people.webp',
  'public/mark.svg',
  'public/board-qr.svg',
  'public/board.pdf',
]
export function paperParts(root) {
  return Object.fromEntries(
    inputs.map((relative) => {
      const path = join(root, relative)
      const binary = /\.(webp|pdf)$/.test(path)
      const data = binary ? readFileSync(path) : readFileSync(path, 'utf8').replace(/\r\n?/g, '\n')
      return [relative, digest(data)]
    }),
  )
}
export function paperLabels(catalog) {
  return Object.fromEntries(
    Object.entries(catalog).map(([group, cards]) => [
      group,
      cards.map((c) => [c.id, c.en?.[0], c.hi?.[0]]),
    ]),
  )
}
export function stamp(root) {
  const labels = paperLabels(jsonAt(join(root, 'src/phrases.json')))
  writeFileSync(
    join(root, 'docs/paper-lock.json'),
    JSON.stringify({ labels, files: paperParts(root) }, null, 2) + '\n',
  )
}
