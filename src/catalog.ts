import phrases from './phrases.json'

export const languages = ['en', 'hi'] as const
export type Lang = (typeof languages)[number]
export const other = (lang: Lang): Lang => (lang === 'en' ? 'hi' : 'en')
export type Group = keyof typeof phrases
export type Topic = Exclude<Group, 'quick'>
export const groups: Group[] = ['quick', 'needs', 'feelings', 'people']
export const topics: Topic[] = ['needs', 'feelings', 'people']
export const groupName = {
  quick: { en: 'Quick replies', hi: 'छोटे जवाब' },
  needs: { en: 'Needs', hi: 'ज़रूरतें' },
  feelings: { en: 'Feelings', hi: 'अहसास' },
  people: { en: 'People', hi: 'बातचीत' },
} as const
export type Card = {
  kind: 'fixed'
  group: Group
  position: number
  id: string
  en: readonly [string, string]
  hi: readonly [string, string]
}
export type Message = Card | { kind: 'own'; text: string }

function pair(text: string[]): readonly [string, string] {
  if (text.length !== 2 || !text[0]?.trim() || !text[1]?.trim()) throw Error('Incomplete phrase')
  return [text[0], text[1]]
}

export const catalog = groups.flatMap((group) =>
  phrases[group].map((entry, position): Card => ({
    kind: 'fixed',
    group,
    position,
    id: entry.id,
    en: pair(entry.en),
    hi: pair(entry.hi),
  })),
)

export const cardsIn = (group: Group) => catalog.filter((card) => card.group === group)
export const findCard = (id: string) => catalog.find((card) => card.id === id)
export const spoken = (msg: Message, lang: Lang) => (msg.kind === 'own' ? msg.text : msg[lang][1])
export const isImmediate = (msg: Message) =>
  msg.kind === 'fixed' && (msg.id === 'stop' || msg.id === 'help')
export const clip = (card: Card, lang: Lang) => '/voice/' + card.id + '-' + lang + '.mp3'
export const ownLimit = 140
