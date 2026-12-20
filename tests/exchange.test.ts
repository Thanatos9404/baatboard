import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog, cardsIn, groups, topics, isImmediate, type Card } from '../src/catalog'
import {
  current,
  fresh,
  options,
  transition as step,
  type Event,
  type Exchange,
  type Mode,
  type Command,
} from '../src/exchange'
import { PressGuard, guardMs } from '../src/guard'

const modes: Mode[] = ['touch', 'partner', 'switch']
const tick = { type: 'tick' } as const,
  pick = { type: 'pick' } as const,
  next = { type: 'move', step: 1 } as const
const tap = (id: string) => ({ type: 'choose', id }) as const
const cmd = (name: Command) => ({ type: 'command', name }) as const
function ready(mode: Mode) {
  const s = step(fresh(), { type: 'mode', mode })
  if (mode === 'partner') return step(s, { type: 'startPartner', signal: 'nod' })
  if (mode === 'switch') return step(s, { type: 'startSwitch', speed: 2.5 })
  return s
}
// Navigate as a user would. Do not set any internal cursor or page fields.
function select(s: Exchange, target: string) {
  for (let i = 0; i < 18; i++) {
    const option = current(s)
    assert.ok(option)
    const name =
      option.kind === 'command'
        ? option.name
        : option.kind === 'card'
          ? option.card.id
          : option.kind === 'group'
            ? option.group
            : null
    if (name === target) return step(s, pick)
    s = step(s, s.mode === 'switch' ? tick : next)
  }
  throw Error('Unreachable option ' + target + ' on ' + s.page.at)
}
function act(s: Exchange, name: Command) {
  return s.mode === 'switch' ? select(s, name) : step(s, cmd(name))
}
function choose(s: Exchange, card: Card) {
  if (s.mode === 'touch') {
    if (card.group !== 'quick') s = step(s, { type: 'tab', tab: card.group })
    return step(s, tap(card.id))
  }
  if (s.page.at === 'groups') s = select(s, card.group)
  return select(s, card.id)
}
function assertMessage(s: Exchange, at: string, card: Card) {
  assert.equal(s.page.at, at)
  assert.ok('msg' in s.page)
  assert.deepEqual(s.page.msg, card)
}
for (const mode of modes)
  test(
    mode + ' • every phrase can be shown, cleared, corrected and checked, with direct stop and help',
    () => {
      for (const card of catalog) {
        const s = choose(ready(mode), card)
        if (isImmediate(card)) {
          assertMessage(s, 'immediate', card)
          assert.deepEqual(step(s, cmd('accept')), s)
          assert.deepEqual(step(s, cmd('check')), s)
          assert.ok(!('msg' in act(s, 'clear').page))
          continue
        }
        assertMessage(s, 'show', card)
        assert.equal(step(s, cmd('accept')), s)
        const ask = act(s, 'check')
        assertMessage(ask, 'ask', card)
        assertMessage(act(ask, 'accept'), 'checked', card)
        const unsure = act(ask, 'unclear')
        assertMessage(unsure, 'unsure', card)
        assert.equal(step(unsure, cmd('accept')), unsure)
        const again = act(unsure, 'again')
        assertMessage(again, 'ask', card)
        const correction = act(again, 'correct')
        assert.equal(correction.page.at, mode === 'touch' ? 'board' : 'items')
        assert.ok('hint' in correction.page && correction.page.hint === 'correction')
        const other = cardsIn(card.group).find((c) => card.id !== c.id && !isImmediate(c))!
        const revised = choose(correction, other)
        assertMessage(revised, 'show', other)
        const done = act(act(revised, 'check'), 'accept')
        assertMessage(done, 'checked', other)
        for (const state of [s, ask, unsure, done]) {
          assert.ok(!('msg' in act(state, 'clear').page))
          assertMessage(step(state, tap('stop')), 'immediate', cardsIn('quick')[3]!)
          assertMessage(step(state, tap('help')), 'immediate', cardsIn('quick')[4]!)
        }
      }
    },
  )
test('a partner cannot start scanning on a timer or select a signal by omission', () => {
  const setup = step(fresh(), { type: 'mode', mode: 'partner' })
  assert.equal(setup.signal, null)
  for (const ev of [tick, pick, next, tap('yes'), cmd('accept')]) assert.equal(step(setup, ev), setup)
  const partner = ready('partner')
  assert.equal(step(partner, tick), partner)
  const needs = select(partner, 'needs')
  const last = step(needs, { type: 'move', step: -1 })
  assert.deepEqual(step(last, pick), partner)
  assert.equal(step(step(setup, tap('help')), cmd('clear')).mode, 'touch')
})
test('external switch can pause, resume, leave a group and return to touch without pointer input', () => {
  const s = ready('switch')
  for (const g of groups) {
    const offer = select(s, g)
    const paused = select(offer, 'pause')
    assert.ok(paused.paused)
    for (const ev of [tick, pick, next, cmd('accept')]) assert.equal(step(paused, ev), paused)
    const active = step(paused, { type: 'resume' })
    assert.deepEqual(select(active, 'back'), s)
    assert.equal(select(active, 'help').page.at, 'immediate')
    assert.equal(select(active, 'stop').page.at, 'immediate')
  }
  assert.deepEqual(select(s, 'end'), fresh())
})
test('typed words stay verbatim, bounded and never become a command', () => {
  const w = step(fresh(), { type: 'tab', tab: 'write' })
  for (const text of ['', '  ', 'c'.repeat(141)]) assert.equal(step(w, { type: 'own', text }), w)
  const text = '  मेरी बात सुनिए 🙂 <b> help </b>'
  const a = step(w, { type: 'own', text })
  assert.deepEqual(a.page, { at: 'show', msg: { kind: 'own', text } })
  const q = step(a, cmd('check'))
  assert.deepEqual(step(q, cmd('accept')).page, { at: 'checked', msg: { kind: 'own', text } })
  assert.deepEqual(step(q, cmd('clear')), fresh())
  const retry = step(q, cmd('correct'))
  assert.ok(retry.page.at === 'board' && retry.page.draft === text)
  const erase = step(retry, { type: 'editDraft', text: '' })
  assert.ok(erase.page.at === 'board' && erase.page.draft === '')
  const left = step(retry, { type: 'tab', tab: 'needs' })
  assert.ok(left.page.at === 'board' && !left.page.draft)
  assert.equal(step(a, tap('pain')), a)
})
test('practice uses the same transitions and requires an explicit repair to finish', () => {
  const on = step(fresh(), { type: 'practice' })
  const check = step(step(on, tap('blanket')), cmd('check'))
  assert.equal(check.practice, 'reject')
  assert.equal(step(check, cmd('accept')).practice, null)
  assert.equal(step(check, tap('stop')).practice, null)
  const no = step(check, cmd('correct'))
  assert.equal(no.practice, 'pillow')
  const final = step(step(step(no, tap('pillow')), cmd('check')), cmd('accept'))
  assert.equal(final.practice, 'finished')
  assert.deepEqual(step(final, cmd('clear')), fresh())
})
test('held keys, repeated keydowns, tap echoes and page transitions cannot select twice', () => {
  const g = new PressGuard()
  assert.ok(g.attempt(0, 'key'))
  assert.ok(!g.attempt(1000, 'key', true))
  assert.ok(!g.attempt(2000, 'key'))
  g.release()
  assert.ok(g.attempt(2100, 'tap'))
  assert.ok(!g.attempt(2300, 'tap'))
  assert.ok(!g.attempt(2350, 'key'))
  g.release()
  assert.ok(g.attempt(2350 + guardMs, 'key'))
  g.enter(4100)
  assert.ok(!g.attempt(4100 + guardMs - 1, 'tap'))
})

test('100,000 reproducible events • no implicit agreement and no switch dead ends', () => {
  let seed = 20261220,
    agreements = 0
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed % n
  }
  const commands: Command[] = ['back', 'check', 'accept', 'correct', 'again', 'clear', 'unclear', 'end']
  const idPool = catalog.map((v) => v.id)
  let s = fresh()
  for (let i = 0; i < 100000; i++) {
    if (i % 127 === 0) s = ready(modes[(i / 127) % 3]!)
    const before = s
    const inputs: Event[] = [
      tick,
      tick,
      tick,
      next,
      next,
      { type: 'move', step: -1 },
      pick,
      pick,
      pick,
      pick,
      { type: 'pause' },
      { type: 'resume' },
      { type: 'resume' },
      tap(idPool[random(idPool.length)]!),
      { type: 'tab', tab: topics[random(topics.length)]! },
      cmd(commands[random(commands.length)]!),
      cmd('check'),
      cmd('accept'),
      cmd('correct'),
      cmd('unclear'),
    ]
    const ev = inputs[random(inputs.length)]!
    s = step(before, ev)
    const n = options(s).length
    assert.ok(s.cursor >= 0 && s.cursor < Math.max(1, n))
    if (s.mode === 'switch' && s.page.at !== 'setup') assert.ok(n > 0)
    if (s.page.at === 'checked' && before.page.at !== 'checked') {
      agreements++
      assert.ok(before.page.at === 'ask' && !before.paused)
      const focus = current(before)
      assert.ok(
        (ev.type === 'command' && ev.name === 'accept') ||
          (ev.type === 'pick' && focus?.kind === 'command' && focus.name === 'accept'),
      )
      assert.deepEqual(s.page.msg, before.page.msg)
    }
    if (ev.type === 'tick' || ev.type === 'move') {
      assert.equal(s.page, before.page)
      assert.equal(s.practice, before.practice)
    }
  }
  assert.ok(agreements > 0, 'the randomized oracle must witness real agreement paths')
})
