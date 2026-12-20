import {
  BellRing,
  Check,
  CircleHelp,
  Hand,
  X,
  HeartHandshake,
  Smile,
  UsersRound,
  Zap,
  ListRestart,
  Pointer,
  PenLine,
} from 'lucide-react'
import { asset } from './resource'
import { other, type Card, type Group, type Lang } from './catalog'
import type { Option } from './exchange'
import { labels } from './words'

export function Brand() {
  return (
    <div className="brand" lang="en">
      <img src={asset('/mark.svg')} width="48" height="45" alt="" />
      <span>BaatBoard</span>
    </div>
  )
}
const quickIcons = { yes: Check, no: X, unsure: CircleHelp, stop: Hand, help: BellRing }
export const groupIcons = { needs: HeartHandshake, feelings: Smile, people: UsersRound, quick: Zap }
export function Pictogram({ card }: { card: Card }) {
  if (card.group === 'quick') {
    const Icon = quickIcons[card.id as keyof typeof quickIcons]
    return (
      <span className={'quick-icon ' + card.id}>
        <Icon aria-hidden strokeWidth={2.5} />
      </span>
    )
  }
  return (
    <span className="picture" aria-hidden>
      <img
        width="1536"
        height="1024"
        draggable="false"
        alt=""
        src={asset('/art/' + card.group + '.webp')}
        style={{
          left: -(card.position % 3) * 100 + '%',
          top: -Math.floor(card.position / 3) * 100 + '%',
        }}
      />
    </span>
  )
}
export function PairText({ lang, en, hi }: { lang: Lang; en: string; hi: string }) {
  const pair = { en, hi }
  return (
    <span className="pair-text">
      <strong lang={lang}>{pair[lang]}</strong>
      <span lang={other(lang)}>{pair[other(lang)]}</span>
    </span>
  )
}
export function CardFace({ card, lang }: { card: Card; lang: Lang }) {
  return (
    <>
      <Pictogram card={card} />
      <PairText lang={lang} en={card.en[0]} hi={card.hi[0]} />
    </>
  )
}
export function GroupIcon({ group }: { group: Group }) {
  const Icon = groupIcons[group]
  return <Icon aria-hidden />
}
export function ScanFace({ option, lang }: { option: Option; lang: Lang }) {
  if (option.kind === 'command') {
    const Icon = option.name === 'end' ? Pointer : option.name === 'spell' ? PenLine : ListRestart
    return (
      <>
        <Icon aria-hidden />
        <PairText lang={lang} {...labels[option.name]} />
      </>
    )
  }
  if (option.kind === 'card') return <CardFace card={option.card} lang={lang} />
  return null
}
