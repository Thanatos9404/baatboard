import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readBoard, review } from '../.agents/skills/board-vocabulary/scripts/check.mjs'

const base = readBoard(process.cwd())
test('the released paper, source, labels, clips and positions agree', () => {
  const result = review(base)
  assert.deepEqual(result.problems, [])
  assert.equal(result.ok, true)
})
const mutations = [
  ['missing Hindi word', (x) => x.catalog.needs[2].hi.splice(0, 1), /incomplete hi/],
  ['changed sentence', (x) => (x.catalog.quick[0].en[1] = 'Yes, send it.'), /yes-en.mp3 transcript/],
  ['transposed pictures', (x) => x.catalog.needs.reverse(), /position differs/],
  ['stale label', (x) => (x.catalog.people[2].en[0] = 'Call now'), /nurse en label/],
  ['absent recording', (x) => delete x.recordings['stop-hi.mp3'], /stop-hi.mp3 bytes/],
  ['stale paper', (x) => (x.files['public/board.pdf'] = 'earlier'), /board.pdf/],
  ['different illustration sheet', (x) => (x.files['public/art/needs.webp'] = 'wrong'), /needs.webp/],
  ['duplicate identity', (x) => (x.catalog.needs[0].id = 'toilet'), /duplicate ID/],
]
for (const [name, mutate, expected] of mutations) {
  test('review catches ' + name, () => {
    const copy = structuredClone(base)
    mutate(copy)
    const result = review(copy, base.catalog)
    assert.equal(result.ok, false)
    assert.match(result.problems.join('\n'), expected)
  })
}
test('a consistent update is surfaced for human review without a false mismatch', () => {
  const copy = structuredClone(base)
  const text = 'Stay here, please.'
  copy.catalog.people[0].en[1] = text
  copy.manifest['stay-en.mp3'].text = text
  copy.manifest['stay-en.mp3'].sha256 = copy.recordings['stay-en.mp3'] = 'example-new-bytes'
  const result = review(copy, base.catalog)
  assert.equal(result.ok, true)
  assert.deepEqual(
    result.changed.map((c) => c.id),
    ['stay'],
  )
})

test('a matching transcript and real bytes cannot legitimize reversing yes and no', () => {
  const x = structuredClone(base)
  const [yes, no] = x.catalog.quick
  ;[yes.hi[1], no.hi[1]] = [no.hi[1], yes.hi[1]]
  for (const entries of [x.manifest, x.recordings]) {
    ;[entries['yes-hi.mp3'], entries['no-hi.mp3']] = [entries['no-hi.mp3'], entries['yes-hi.mp3']]
  }
  const report = review(x, base.catalog)
  assert.equal(report.ok, false)
  assert.equal(report.problems.filter((x) => x.includes('protected meaning')).length, 2)
})

test('detect a symbol move even when the paper index was reprinted after the move', () => {
  const x = structuredClone(base)
  for (const row of [x.catalog.needs, x.printed.labels.needs]) [row[0], row[1]] = [row[1], row[0]]
  const result = review(x, base.catalog)
  assert.equal(result.ok, false)
  assert.deepEqual(
    result.changed.map((c) => [c.id, c.before.position, c.after.position]),
    [
      ['thirst', 1, 0],
      ['pain', 0, 1],
    ],
  )
})
