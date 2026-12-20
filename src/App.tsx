import { useLayoutEffect, useRef } from 'react'
import {
  ArrowLeft,
  CircleHelp,
  Hand,
  Info,
  Languages,
  Pause,
  Pointer,
  ScanLine,
  UsersRound,
  X,
} from 'lucide-react'
import { other } from './catalog'
import { useSession, type Session } from './useSession'
import { useOffline } from './useOffline'
import { labels, modes, t } from './words'
import { current, type Mode } from './exchange'
import { Brand } from './Visuals'
import { Board, Shortcuts } from './Board'
import { Companion, Offline, PanelView } from './Info'
import { MessageView } from './Message'
import { PauseView, Scanner, Setup, SwitchBar } from './Scan'
import { Paper } from './Paper'

const modeIcon = { touch: Pointer, partner: UsersRound, switch: ScanLine }
function Header({ ui }: { ui: Session }) {
  const { lang, changeLanguage, showPanel, s, send } = ui,
    copy = t(lang)
  return (
    <header className="site-head">
      <div className="wrap top">
        <Brand />
        <nav aria-label={copy('How to choose', 'चुनने का तरीका')} className="modes">
          {(Object.keys(modes) as Mode[]).map((mode) => {
            const Icon = modeIcon[mode]
            return (
              <button
                key={mode}
                data-mode={mode}
                aria-pressed={s.mode === mode}
                onClick={() => {
                  if (mode !== s.mode) send({ type: 'mode', mode })
                }}
              >
                <Icon aria-hidden />
                {modes[mode][lang]}
              </button>
            )
          })}
        </nav>
        <div className="utilities">
          <button className="plain" onClick={changeLanguage} lang={other(lang)}>
            <Languages aria-hidden />
            {lang === 'en' ? 'हिन्दी' : 'English'}
          </button>
          <button
            className="plain"
            onClick={() => showPanel('guide')}
            aria-label={copy('Guide', 'निर्देश')}
          >
            <CircleHelp aria-hidden />
            <span>{copy('Guide', 'निर्देश')}</span>
          </button>
        </div>
      </div>
    </header>
  )
}

function Tools({ ui }: { ui: Session }) {
  const { lang, s, send } = ui,
    copy = t(lang),
    page = s.page
  const option = current(s)
  const clearing = s.mode === 'switch' && option?.kind === 'command' && option.name === 'clear'
  const paused = s.paused,
    message = 'msg' in page
  return (
    <div className="tools">
      <div>
        {message && !paused ? (
          <button
            className={'plain' + (clearing ? ' is-lit' : '')}
            data-command="clear"
            onClick={() => send({ type: 'command', name: 'clear' })}
          >
            <X aria-hidden />
            {labels.clear[lang]}
          </button>
        ) : page.at === 'items' && !paused ? (
          <button className="plain" onClick={() => send({ type: 'command', name: 'back' })}>
            <ArrowLeft aria-hidden />
            {labels.back[lang]}
          </button>
        ) : (
          <button className="plain" onClick={() => send({ type: 'mode', mode: 'touch' })}>
            <ArrowLeft aria-hidden />
            {copy('Touch board', 'छूकर चुनें')}
          </button>
        )}
        {s.mode === 'partner' && page.at !== 'setup' && !paused && (
          <button className="plain" onClick={() => send({ type: 'pause' })}>
            <Pause aria-hidden />
            {labels.pause[lang]}
          </button>
        )}
      </div>
      <Shortcuts ui={ui} urgent />
    </div>
  )
}

export function App() {
  const ui = useSession(),
    { s, lang } = ui,
    p = s.page
  const status = useOffline(),
    copy = t(lang)
  const board = p.at === 'board',
    running = s.mode === 'switch' && p.at !== 'setup'
  const main = useRef<HTMLElement>(null)
  const location =
    s.mode + (s.paused ? 'paused' : p.at) + (p.at === 'board' && s.practice ? s.practice : '')
  const previous = useRef(location)
  useLayoutEffect(() => {
    if (previous.current === location) return
    previous.current = location
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [location])
  return (
    <>
      <div className={'app ' + (running ? 'running' : '')} lang={lang}>
        <a href="#main" className="skip">
          {copy('Skip to choices', 'विकल्पों पर जाएँ')}
        </a>
        <Header ui={ui} />
        <main id="main" className={'wrap ' + (board ? 'home' : 'workflow')} ref={main}>
          {board ? (
            <>
              <Board ui={ui} />
              <Companion ui={ui} />
            </>
          ) : (
            <>
              <Tools ui={ui} />
              {s.paused ? (
                <PauseView ui={ui} />
              ) : p.at === 'setup' ? (
                <Setup ui={ui} />
              ) : 'msg' in p ? (
                <MessageView ui={ui} />
              ) : (
                <Scanner ui={ui} />
              )}
              <SwitchBar ui={ui} />
            </>
          )}
        </main>
        <footer className="wrap page-foot">
          <p>
            {p.at === 'immediate' ? <Hand aria-hidden /> : <Info aria-hidden />}
            {copy(
              'For people in the same room. This board can’t call for help.',
              'एक ही जगह पर बैठे लोगों के लिए। यह बोर्ड मदद के लिए फ़ोन नहीं कर सकता।',
            )}
          </p>
          <Offline ui={ui} status={status} />
        </footer>
        {ui.panel && <PanelView ui={ui} status={status} />}
      </div>
      <Paper />
    </>
  )
}
