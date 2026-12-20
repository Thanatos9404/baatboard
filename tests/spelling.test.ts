import assert from 'node:assert/strict'
import { test } from 'node:test'
import { current, fresh, options, transition as step, type Exchange, type Option } from '../src/exchange'
import { alphabets, displayRow, enterSpelling, spellingOptions, type Alphabet } from '../src/spelling'
import { ownLimit } from '../src/catalog'

function begin(mode: 'partner' | 'switch') {
  const setup = step(fresh(), { type: 'mode', mode })
  return mode === 'partner'
    ? step(setup, { type: 'startPartner', signal: 'personal' })
    : step(setup, { type: 'startSwitch', speed: 1.5 })
}
function find(s: Exchange, fn: (op: Option) => boolean) {
  for (let i = 0; i < 20; i++) {
    const option = current(s)
    if (option && fn(option)) return step(s, { type: 'pick' })
    s = step(s, s.mode === 'partner' ? { type: 'move', step: 1 } : { type: 'tick' })
  }
  throw Error('Could not reach spelling control')
}
const command = (s: Exchange, key: string) => find(s, (op) => op.kind === 'command' && op.name === key)
const edit = (s: Exchange, key: string) => find(s, (op) => op.kind === 'edit' && op.op === key)

function key(s: Exchange, alphabet: Alphabet, value: string) {
  if (s.page.at !== 'spell') throw Error('Must be spelling')
  if (s.page.alphabet !== alphabet) {
    if (s.page.alphabet) s = edit(s, 'back')
    s = find(s, (op) => op.kind === 'alphabet' && op.alphabet === alphabet)
  }
  const row = find(s, (op) => op.kind === 'row' && op.text.includes(value))
  return find(row, (op) => op.kind === 'letter' && op.letter === value)
}
for (const mode of ['partner', 'switch'] as const) {
  test(mode + ' • spell नानी, change scripts, repair a name and end without retaining the words', () => {
    let s = command(begin(mode), 'spell')
    for (const ch of 'नानी') s = key(s, ch === 'न' ? 'hindi' : 'signs', ch)
    s = edit(s, 'space')
    for (const ch of 'NANS') s = key(s, 'latin', ch)
    s = edit(s, 'show')
    assert.deepEqual(s.page, { at: 'show', msg: { kind: 'own', text: 'नानी NANS' } })
    assert.equal(
      options(s).some((op) => op.kind === 'command' && op.name.startsWith('speak')),
      false,
    )
    s = command(command(s, 'check'), 'correct')
    s = key(edit(s, 'erase'), 'latin', 'I')
    s = key(s, 'digits', '?')
    s = command(command(edit(s, 'show'), 'check'), 'accept')
    assert.deepEqual(s.page, { at: 'checked', msg: { kind: 'own', text: 'नानी NANI?' } })
    assert.deepEqual(command(s, 'clear'), begin(mode))
  })
  test(
    mode + ' • every key is reachable and a combining mark undoes without removing its base letter',
    () => {
      const root = command(begin(mode), 'spell')
      for (const alphabet of Object.keys(alphabets) as Alphabet[]) {
        for (const row of alphabets[alphabet])
          for (const ch of row) {
            const typed = key(root, alphabet, ch)
            assert.ok(typed.page.at === 'spell')
            assert.equal(typed.page.text, ch)
            assert.ok(typed.cursor === 0)
            const last = edit(typed, 'erase')
            assert.deepEqual(edit(edit(last, 'back'), 'cancel'), begin(mode))
          }
      }
      const withMark = key(key(root, 'hindi', 'क'), 'signs', 'ि')
      const undone = edit(withMark, 'erase')
      assert.ok(undone.page.at === 'spell' && undone.page.text === 'क')
    },
  )
  test(mode + ' • point only moves the offer. A hidden, paused or stale choice is ignored', () => {
    const root = command(begin(mode), 'spell')
    const pointed = step(root, { type: 'point', index: 2 })
    assert.deepEqual(pointed.page, root.page)
    assert.equal(pointed.cursor, mode === 'partner' ? 2 : 0)
    const paused = step(pointed, { type: 'pause' })
    for (const index of [0, 1, 99, -1, 0.2, NaN])
      assert.equal(step(paused, { type: 'point', index }), paused)
    assert.equal(step(paused, { type: 'pick' }), paused)
    const help = step(paused, { type: 'choose', id: 'help' })
    assert.equal(help.page.at, 'immediate')
    assert.ok(!help.paused)
    const msg = step(key(root, 'latin', 'A'), { type: 'choose', id: 'stop' })
    assert.equal(msg.page.at, 'immediate')
    assert.equal('text' in msg.page, false)
  })
}
test('bounded input, visible marks and safe row exit at full length', () => {
  assert.equal(displayRow('ािी'), '◌ा ◌ि ◌ी')
  const p = enterSpelling('A'.repeat(ownLimit))
  const row = spellingOptions({ ...p, alphabet: 'latin', row: 0 })
  assert.deepEqual(row, [{ kind: 'edit', op: 'back' }])
  assert.equal(
    spellingOptions(p).some((x) => x.kind === 'edit' && x.op === 'space'),
    false,
  )
  assert.equal(
    spellingOptions(enterSpelling()).some((x) => x.kind === 'edit' && x.op === 'show'),
    false,
  )
})
