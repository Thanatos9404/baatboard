import { cardsIn, findCard, isImmediate, ownLimit, topics } from './catalog'
import { enterSpelling, spellingOptions, spell, type Spelling, type SpellOp } from './spelling'
import type { Card, Group, Message, Topic } from './catalog'

export type Mode = 'touch' | 'partner' | 'switch'
export const speeds = [1.5, 2.5, 4, 6, 10] as const
export type Speed = (typeof speeds)[number]
export type Signal = 'nod' | 'eyes' | 'personal'
type Hint = 'correction' | null
export type Page =
  | { at: 'setup' }
  | { at: 'board'; hint: Hint; write: boolean; draft?: string }
  | Spelling
  | { at: 'groups'; hint: Hint }
  | { at: 'items'; group: Group; hint: Hint }
  | { at: 'immediate'; msg: Card }
  | { at: 'show' | 'ask' | 'unsure' | 'checked'; msg: Message }
export type Practice = 'blanket' | 'reject' | 'pillow' | 'accept' | 'finished'
export type Exchange = {
  mode: Mode
  topic: Topic
  speed: Speed
  signal: Signal | null
  practice: Practice | null
  page: Page
  paused: boolean
  cursor: number
}

export const fresh = (): Exchange => ({
  mode: 'touch',
  topic: 'needs',
  speed: 2.5,
  signal: null,
  practice: null,
  page: { at: 'board', write: false, hint: null },
  paused: false,
  cursor: 0,
})
export type Command =
  | 'back'
  | 'clear'
  | 'check'
  | 'correct'
  | 'unclear'
  | 'accept'
  | 'again'
  | 'speak-en'
  | 'speak-hi'
  | 'pause'
  | 'end'
  | 'spell'
export type Option =
  | SpellOp
  | { kind: 'group'; group: Group }
  | { kind: 'card'; card: Card }
  | { kind: 'command'; name: Command }

export type Event =
  | { type: 'mode'; mode: Mode }
  | { type: 'startSwitch'; speed: Speed }
  | { type: 'startPartner'; signal: Signal }
  | { type: 'practice' }
  | { type: 'leavePractice' }
  | { type: 'tab'; tab: Topic | 'write' }
  | { type: 'editDraft'; text: string }
  | { type: 'own'; text: string }
  | { type: 'choose'; id: string }
  | { type: 'command'; name: Command }
  | { type: 'move'; step: -1 | 1 }
  | { type: 'point'; index: number }
  | { type: 'pick' }
  | { type: 'tick' }
  | { type: 'pause' | 'resume' }

const cmd = (name: Command): Option => ({ kind: 'command', name })
const item = (card: Card): Option => ({ kind: 'card', card })
const urgent = cardsIn('quick').filter(isImmediate).map(item)
const groupOrder: Group[] = [...topics, 'quick']

export function controls(page: Page): Command[] {
  switch (page.at) {
    case 'spell':
    case 'board':
    case 'setup':
    case 'items':
    case 'groups':
      return []
    case 'immediate':
    case 'checked':
      return ['clear']
    case 'show':
      return ['check', 'correct', 'clear']
    case 'ask':
      return ['correct', 'unclear', 'accept', 'clear']
    case 'unsure':
      return ['again', 'correct', 'clear']
  }
}

// A scan starts on a reversible option, never on agreement.
export function options(s: Exchange): Option[] {
  if (s.mode === 'touch') return []
  const p = s.page
  if (p.at === 'setup' || p.at === 'board') return []
  const list: Option[] = []
  if (p.at === 'groups') {
    list.push(...groupOrder.map((group): Option => ({ kind: 'group', group })))
    list.push(cmd('spell'), cmd('end'))
  } else if (p.at === 'items') {
    list.push(...cardsIn(p.group).map(item), cmd('back'))
  } else if (p.at === 'spell') {
    list.push(...spellingOptions(p))
  } else {
    list.push(...controls(p).map(cmd))
    if (s.mode === 'switch' && p.msg.kind === 'fixed') list.push(cmd('speak-en'), cmd('speak-hi'))
  }
  if (s.mode === 'switch') {
    if (p.at !== 'items' || p.group !== 'quick') list.push(...urgent)
    list.push(cmd('pause'))
  }
  return list
}

export const current = (s: Exchange) => options(s)[s.cursor]
export const isScanning = (s: Exchange) => s.mode === 'switch' && s.page.at !== 'setup' && !s.paused

function goto(s: Exchange, page: Page, practice = s.practice): Exchange {
  return { ...s, page, cursor: 0, paused: false, practice }
}
export function start(mode: Mode, speed: Speed): Exchange {
  const s = { ...fresh(), mode, speed }
  return mode === 'touch' ? s : goto(s, { at: 'setup' })
}
function reset(s: Exchange): Exchange {
  if (s.mode === 'touch') return goto(s, { at: 'board', hint: null, write: false }, null)
  if (s.mode === 'partner' && !s.signal) return start('partner', s.speed)
  return goto(s, { at: 'groups', hint: null }, null)
}

function offer(s: Exchange, msg: Message): Exchange {
  if (msg.kind === 'fixed' && isImmediate(msg)) {
    // Never let the practice prompt or an uncompleted setup obscure an urgent request.
    if (s.page.at === 'setup') s = fresh()
    return goto(s, { at: 'immediate', msg }, null)
  }
  let practice: Practice | null = null
  if (msg.kind === 'fixed') {
    if (s.practice === 'blanket' && msg.id === 'blanket') practice = 'reject'
    if (s.practice === 'pillow' && msg.id === 'pillow') practice = 'accept'
    if (msg.group !== 'quick') s = { ...s, topic: msg.group }
  }
  return goto(s, { at: 'show', msg }, practice)
}
function apply(s: Exchange, name: Command): Exchange {
  const p = s.page
  if (name === 'spell' && p.at === 'groups') return goto(s, enterSpelling())
  if (name === 'end' && p.at === 'groups') return start('touch', s.speed)
  if (name === 'back' && p.at === 'items') return goto(s, { at: 'groups', hint: p.hint })
  if (!('msg' in p) || !controls(p).includes(name)) return s
  const msg = p.msg
  switch (name) {
    case 'clear':
      return reset(s)
    case 'check':
    case 'again':
      return goto(s, { at: 'ask', msg })
    case 'unclear':
      return goto(s, { at: 'unsure', msg }, null)
    case 'correct': {
      const hint = 'correction'
      if (s.mode === 'touch') {
        const stage = p.at === 'ask' && s.practice === 'reject' ? 'pillow' : null
        if (msg.kind === 'own') return goto(s, { at: 'board', write: true, draft: msg.text, hint })
        return goto(s, { at: 'board', write: false, hint }, stage)
      }
      if (msg.kind === 'fixed') return goto(s, { at: 'items', group: msg.group, hint })
      return goto(s, enterSpelling(msg.text))
    }
    case 'accept':
      if (p.at === 'ask')
        return goto(s, { at: 'checked', msg }, s.practice === 'accept' ? 'finished' : null)
      return s
    default:
      return s
  }
}

export function transition(s: Exchange, event: Event): Exchange {
  const p = s.page
  switch (event.type) {
    case 'mode':
      return start(event.mode, s.speed)
    case 'startPartner':
      if (s.mode !== 'partner' || p.at !== 'setup') return s
      return reset({ ...s, signal: event.signal })
    case 'startSwitch':
      if (s.mode !== 'switch' || p.at !== 'setup' || !speeds.includes(event.speed)) return s
      return reset({ ...s, speed: event.speed })
    case 'practice':
      if (p.at !== 'board') return s
      return { ...start('touch', s.speed), practice: 'blanket' }
    case 'leavePractice':
      return s.practice ? { ...s, practice: null } : s
    case 'tab':
      if (p.at !== 'board') return s
      return {
        ...s,
        topic: event.tab === 'write' ? s.topic : event.tab,
        page: event.tab === 'write' ? { ...p, write: true } : { at: 'board', hint: null, write: false },
        practice: event.tab === 'needs' ? s.practice : null,
      }
    case 'choose': {
      const card = findCard(event.id)
      if (!card) return s
      if (isImmediate(card)) return offer(s, card)
      if (p.at !== 'board' || (card.group !== 'quick' && (card.group !== s.topic || p.write))) return s
      return offer(s, card)
    }
    case 'editDraft':
      if (p.at !== 'board' || !p.write || event.text.length > ownLimit) return s
      return { ...s, page: { ...p, draft: event.text } }
    case 'own':
      if (p.at !== 'board' || !p.write || event.text.length > ownLimit || !event.text.trim()) return s
      return offer(s, { kind: 'own', text: event.text })
    case 'command':
      if (s.paused) return s
      return apply(s, event.name)
    case 'pause':
      if (s.mode === 'touch' || p.at === 'setup') return s
      return { ...s, paused: true }
    case 'resume':
      return s.paused ? { ...s, paused: false } : s
    case 'tick':
    case 'move': {
      if (s.paused || (event.type === 'tick' && s.mode !== 'switch')) return s
      const n = options(s).length
      const step = event.type === 'tick' ? 1 : event.step
      return n ? { ...s, cursor: (s.cursor + n + step) % n } : s
    }
    case 'point':
      if (s.mode !== 'partner' || s.paused || !Number.isInteger(event.index) || !options(s)[event.index])
        return s
      if (p.at !== 'groups' && p.at !== 'items' && p.at !== 'spell') return s
      return { ...s, cursor: event.index }
    case 'pick': {
      if (s.paused) return s
      const option = current(s)
      if (!option) return s
      if (option.kind === 'group' && p.at === 'groups')
        return goto(s, { at: 'items', group: option.group, hint: p.hint })
      if (option.kind === 'card') return offer(s, option.card)
      if (option.kind === 'command') {
        if (option.name === 'pause') return { ...s, paused: true }
        return apply(s, option.name)
      }
      if (p.at === 'spell' && option.kind !== 'group') {
        const outcome = spell(p, option)
        if (outcome === 'show') return offer(s, { kind: 'own', text: p.text })
        if (outcome === 'cancel') return reset(s)
        return goto(s, outcome)
      }
      return s
    }
  }
}
