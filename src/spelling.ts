import { ownLimit } from './catalog'

// Rows are shared with the A4 key. Store combining marks without the dotted circle.
export const alphabets = {
  latin: ['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ'],
  hindi: ['अआइईउऊऋ', 'एऐओऔऑ', 'कखगघङ', 'चछजझञ', 'टठडढण', 'तथदधन', 'पफबभम', 'यरलवशषसह'],
  signs: ['ािीुूृ', 'ेैोौॉ', 'ंँः़्'],
  digits: ['01234', '56789', '.,?!-/।'],
} as const
export type Alphabet = keyof typeof alphabets
export const alphabetNames: Record<Alphabet, string> = {
  latin: 'A B C',
  hindi: 'अ आ इ',
  signs: 'मात्राएँ',
  digits: '1 2 3',
}
export type Spelling = { at: 'spell'; text: string; alphabet: Alphabet | null; row: number | null }
export type SpellOp =
  | { kind: 'alphabet'; alphabet: Alphabet }
  | { kind: 'row'; row: number; text: string }
  | { kind: 'letter'; letter: string }
  | { kind: 'edit'; op: 'back' | 'erase' | 'space' | 'show' | 'cancel' }
export const enterSpelling = (text = ''): Spelling => ({ at: 'spell', text, alphabet: null, row: null })
export const printableKey = (key: string) => (/^\p{M}$/u.test(key) ? '◌' + key : key)
export const displayRow = (row: string) => Array.from(row, printableKey).join(' ')

export function spellingOptions(p: Spelling): SpellOp[] {
  const result: SpellOp[] = []
  if (!p.alphabet) {
    for (const alphabet of Object.keys(alphabets) as Alphabet[])
      result.push({ kind: 'alphabet', alphabet })
  } else if (p.row === null) {
    alphabets[p.alphabet].forEach((text, row) => result.push({ kind: 'row', text, row }))
  } else {
    const line = alphabets[p.alphabet][p.row]
    if (line && p.text.length < ownLimit) {
      for (const letter of line) result.push({ kind: 'letter', letter })
    }
  }
  if (p.alphabet) result.push({ kind: 'edit', op: 'back' })
  if (p.row === null) {
    if (p.text.trim()) result.push({ kind: 'edit', op: 'show' })
    if (p.text.trim() && p.text.length < ownLimit && !p.text.endsWith(' '))
      result.push({ kind: 'edit', op: 'space' })
    if (p.text) result.push({ kind: 'edit', op: 'erase' })
    if (!p.alphabet) result.push({ kind: 'edit', op: 'cancel' })
  }
  return result
}

// Only operations in spellingOptions can reach this function via the main state machine.
export function spell(p: Spelling, choice: SpellOp): Spelling | 'show' | 'cancel' {
  switch (choice.kind) {
    case 'alphabet':
      return { ...p, alphabet: choice.alphabet, row: null }
    case 'row':
      return { ...p, row: choice.row }
    case 'letter':
      return { ...p, row: null, text: p.text + choice.letter }
    case 'edit':
      switch (choice.op) {
        case 'show':
          return 'show'
        case 'cancel':
          return 'cancel'
        case 'back':
          return p.row === null ? enterSpelling(p.text) : { ...p, row: null }
        case 'erase':
          return { ...p, text: Array.from(p.text).slice(0, -1).join('') }
        case 'space':
          return { ...p, text: p.text + ' ' }
      }
  }
}
