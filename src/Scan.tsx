import { useRef, useState } from 'react'
import { alphabetNames, displayRow, printableKey, type Spelling } from './spelling'
import { ownLimit } from './catalog'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pause,
  Play as PlayIcon,
  RotateCcw,
  ScanLine,
  UsersRound,
} from 'lucide-react'
import { cardsIn, groupName, other } from './catalog'
import { current, options, speeds, type Signal, type Speed, type Option } from './exchange'
import { labels, signals, t } from './words'
import { GroupIcon, PairText, Pictogram, ScanFace } from './Visuals'
import { AudioError, Play } from './Message'
import type { Session } from './useSession'

export function Setup({ ui }: { ui: Session }) {
  const { s, lang, send } = ui
  const [signal, setSignal] = useState<Signal | null>(null)
  const [speed, setSpeed] = useState<Speed>(s.speed)
  const copy = t(lang),
    partner = s.mode === 'partner'
  return (
    <section className="setup">
      <div className="setup-mark">{partner ? <UsersRound aria-hidden /> : <ScanLine aria-hidden />}</div>
      <h1 tabIndex={-1}>
        {partner
          ? copy('Agree on two signals', 'दो इशारे तय करें')
          : copy('Choose a scanning speed', 'गति चुनें')}
      </h1>
      <p>
        {partner
          ? copy(
              'One person shows the choices, one at a time. First, practise yes and no with a question you both know the answer to.',
              'साथी एक-एक करके विकल्प दिखाएँगे। पहले ऐसा सवाल पूछकर हाँ और नहीं का अभ्यास करें जिसका जवाब दोनों को पता हो।',
            )
          : copy(
              'A highlight moves from choice to choice. Press the space bar, use a switch set to Space or tap the large button to choose.',
              'विकल्प बारी-बारी से दिखेंगे। चुनने के लिए स्पेस कुंजी, उससे जुड़ा स्विच या बड़ा बटन दबाएँ।',
            )}
      </p>
      {partner ? (
        <fieldset className="signal-set">
          <legend>{copy('How will you say yes and no?', 'हाँ और नहीं कैसे कहेंगे?')}</legend>
          {(Object.keys(signals) as Signal[]).map((key) => (
            <label key={key}>
              <input
                type="radio"
                name="signal"
                checked={signal === key}
                onChange={() => setSignal(key)}
              />
              {signals[key][lang]}
            </label>
          ))}
        </fieldset>
      ) : (
        <fieldset className="speed-set">
          <legend>
            <Clock3 aria-hidden />
            {copy('Seconds per choice', 'हर विकल्प के लिए सेकंड')}
          </legend>
          <span id="chosen-pace" hidden>
            {speed}
            {copy(
              ' seconds per choice, press Space to start.',
              ' सेकंड प्रति विकल्प। शुरू करने के लिए स्पेस दबाएँ।',
            )}
          </span>
          <div>
            {speeds.map((n) => (
              <label key={n}>
                <input type="radio" name="speed" checked={speed === n} onChange={() => setSpeed(n)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p id="setup-reminder" className="setup-reminder">
        {partner
          ? copy(
              'Begin only if both signals are clear. Silence is never a yes. The board does not watch or listen.',
              'दोनों इशारे स्पष्ट हों तभी शुरू करें। चुप्पी का मतलब हाँ नहीं है। बोर्ड देख या सुन नहीं सकता।',
            )
          : copy(
              'The timer moves the highlight. It never selects. Leaving the window pauses the scan. On a short screen, pause to change languages.',
              'समय बीतने पर सिर्फ़ अगला विकल्प दिखेगा। विंडो बदलते ही क्रम रुकेगा। छोटी स्क्रीन पर भाषा बदलने के लिए पहले रुकें।',
            )}
      </p>
      <div className="setup-actions">
        <button className="action outline" onClick={() => send({ type: 'mode', mode: 'touch' })}>
          <ArrowLeft aria-hidden />
          {labels.end[lang]}
        </button>
        {partner ? (
          <button
            className="action primary"
            disabled={!signal}
            onClick={() => signal && send({ type: 'startPartner', signal })}
          >
            {copy('Our signals are clear', 'इशारे स्पष्ट हैं')}
            <ArrowRight aria-hidden />
          </button>
        ) : (
          <button
            className="action primary"
            autoFocus={location.hash === '#switch' || location.hash === '#hi-switch'}
            aria-describedby="chosen-pace setup-reminder"
            onClick={() => send({ type: 'startSwitch', speed })}
          >
            <PlayIcon aria-hidden />
            {copy('Start scanning', 'शुरू करें')}
          </button>
        )}
      </div>
    </section>
  )
}

function optionName(option: Option, lang: Session['lang']) {
  if (option.kind === 'card') return option.card[lang][0]
  if (option.kind === 'command') return labels[option.name][lang]
  if (option.kind === 'group') return groupName[option.group][lang]
  if (option.kind === 'alphabet') return alphabetNames[option.alphabet]
  if (option.kind === 'row') return displayRow(option.text)
  if (option.kind === 'letter') return printableKey(option.letter)
  const copy = t(lang)
  return {
    back: copy('Back', 'वापस'),
    erase: copy('Undo one', 'एक मिटाएँ'),
    space: copy('Space', 'खाली जगह'),
    show: copy('Show message', 'संदेश दिखाएँ'),
    cancel: copy('Discard', 'सब हटाएँ'),
  }[option.op]
}

export function SwitchBar({ ui }: { ui: Session }) {
  const { s, lang, hit, send, pressing, setPressing } = ui
  const contact = useRef<{ id: number; state: Session['s']; released: boolean } | null>(null)
  function cancel(id: number) {
    if (contact.current?.id !== id) return
    contact.current = null
    setPressing(false)
  }
  const copy = t(lang),
    option = current(s)
  if (s.mode !== 'switch' || s.page.at === 'setup' || !option) return null
  return (
    <div className="switch-wrap">
      {!s.paused && !pressing && (
        <div
          className="beat"
          aria-hidden
          key={s.page.at + '-' + s.cursor + '-' + optionName(option, lang)}
        >
          <span style={{ animationDuration: s.speed + 's' }} />
        </div>
      )}
      <div className="switch-bar">
        <button
          className="action switch-target"
          data-switch="choose"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            contact.current = { id: e.pointerId, state: s, released: false }
            setPressing(true)
          }}
          onPointerCancel={(e) => cancel(e.pointerId)}
          onPointerLeave={(e) => {
            if (!contact.current?.released) cancel(e.pointerId)
          }}
          onPointerUp={(e) => {
            if (contact.current?.id !== e.pointerId) return
            const r = e.currentTarget.getBoundingClientRect()
            // Touch may retain implicit pointer capture after a drag away.
            if (e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom)
              return cancel(e.pointerId)
            contact.current.released = true
            setPressing(false)
          }}
          onClick={(e) => {
            const tap = contact.current
            contact.current = null
            setPressing(false)
            // Keyboard / assistive activation has no pointer sequence.
            // Discard a stale release after blur, a new page or a concurrent tick.
            if (e.detail === 0 || (tap?.released && tap.state === s)) hit('tap')
          }}
        >
          {s.paused ? (
            <>
              <PlayIcon aria-hidden />
              {copy('Resume scanning', 'फिर शुरू करें')}
            </>
          ) : (
            <>
              <ScanLine aria-hidden />
              <span>
                {copy('Choose', 'चुनें')}{' '}
                <b aria-live="polite" aria-atomic="true">
                  {optionName(option, lang)}
                </b>
              </span>
              <kbd>{copy('Space', 'स्पेस')}</kbd>
            </>
          )}
        </button>
        {!s.paused && (
          <button
            className={
              'action outline' + (option.kind === 'command' && option.name === 'pause' ? ' is-lit' : '')
            }
            data-switch="pause"
            onClick={() => send({ type: 'pause' })}
          >
            <Pause aria-hidden />
            {labels.pause[lang]}
          </button>
        )}
        {s.paused && (
          <button className="action outline" onClick={() => send({ type: 'mode', mode: 'switch' })}>
            <Clock3 aria-hidden />
            {copy('Restart', 'फिर शुरू करें')}
          </button>
        )}
      </div>
    </div>
  )
}

function Speller({ ui, page, target }: { ui: Session; page: Spelling; target: Option }) {
  const { s, lang } = ui,
    copy = t(lang)
  const focus = optionName(target, lang)
  return (
    <div className="speller">
      <div className="draft">
        <strong dir="auto" data-draft>
          {page.text || copy('Your words…', 'आपके शब्द…')}
        </strong>
        <span>
          {page.text.length} / {ownLimit}
        </span>
      </div>
      <div className="spell-focus" aria-live={s.mode === 'partner' ? 'polite' : 'off'}>
        <strong>{focus}</strong>
      </div>
      <p>
        {page.text.length === ownLimit
          ? copy(
              'Limit reached. Go back and show or edit the message.',
              'सीमा पूरी हुई। वापस जाकर संदेश दिखाएँ या बदलें।',
            )
          : copy(
              'Choose a set, then a row and a letter. Go back to change sets.',
              'पहले समूह, फिर पंक्ति और अक्षर चुनें। समूह बदलने के लिए वापस जाएँ।',
            )}
      </p>
    </div>
  )
}

export function Scanner({ ui }: { ui: Session }) {
  const { lang, s, send } = ui,
    copy = t(lang),
    p = s.page
  const target = current(s),
    items = options(s)
  if (!target || (p.at !== 'groups' && p.at !== 'items' && p.at !== 'spell')) return null
  const partner = s.mode === 'partner',
    top = p.at === 'groups'
  return (
    <section className="scanner" data-page={p.at}>
      <div className="scan-heading">
        <h1 tabIndex={-1}>
          {top
            ? copy('Choose a group', 'समूह चुनें')
            : p.at === 'spell'
              ? labels.spell[lang]
              : groupName[p.group][lang]}
        </h1>
        <span>
          {s.cursor + 1} / {items.length}
        </span>
      </div>
      {'hint' in p && p.hint && (
        <p className="notice">
          <RotateCcw aria-hidden />
          {copy('Let’s try again.', 'फिर से कोशिश करें।')}
        </p>
      )}
      {partner && s.signal && (
        <div className="partner-rule">
          <span>{signals[s.signal][lang]}</span>
          <span>
            {copy(
              'Wait for a clear yes. Skip on no. Pause if unsure.',
              'स्पष्ट हाँ का इंतज़ार करें। नहीं पर आगे बढ़ें। संदेह हो तो रुकें।',
            )}
          </span>
        </div>
      )}
      {p.at === 'spell' ? (
        <Speller page={p} ui={ui} target={target} />
      ) : (
        <div className="scan-hero" aria-live={partner ? 'polite' : 'off'} aria-atomic="true">
          {target.kind === 'group' ? (
            <>
              <div className="group-icon">
                <GroupIcon group={target.group} />
                <PairText lang={lang} {...groupName[target.group]} />
              </div>
              <div className="group-preview">
                {cardsIn(target.group).map((c) => (
                  <div key={c.id}>
                    <Pictogram card={c} />
                    <span>{c[lang][0]}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="choice-hero">
                <ScanFace option={target} lang={lang} />
              </div>
              {target.kind === 'card' && partner && (
                <div className="sample-voice">
                  <Play ui={ui} card={target.card} language={lang} />
                  <Play ui={ui} card={target.card} language={other(lang)} />
                </div>
              )}
            </>
          )}
        </div>
      )}
      <AudioError ui={ui} />
      <div
        className="sequence"
        aria-label={
          partner ? copy('Move the highlight without choosing', 'बिना चुने विकल्प दिखाएँ') : undefined
        }
        role={partner ? 'group' : undefined}
      >
        {items.map((option, index) =>
          partner ? (
            <button
              key={index}
              className={s.cursor === index ? 'current' : ''}
              aria-pressed={s.cursor === index}
              data-point={index}
              onClick={() => send({ type: 'point', index })}
            >
              {optionName(option, lang)}
            </button>
          ) : (
            <span key={index} className={s.cursor === index ? 'current' : ''}>
              {optionName(option, lang)}
            </span>
          ),
        )}
      </div>
      {ui.guarded && (
        <p role="status" className="guard-hint">
          {copy(
            'Fast press ignored. Wait for a clear yes, then choose.',
            'तुरंत फिर दबाने पर नहीं चुना गया। स्पष्ट हाँ का इंतज़ार करें और फिर चुनें।',
          )}
        </p>
      )}
      {partner ? (
        <div className="partner-buttons">
          <button
            className="action outline"
            data-nav="prev"
            onClick={() => send({ type: 'move', step: -1 })}
          >
            <ChevronLeft aria-hidden />
            {copy('Previous', 'पिछला')}
          </button>
          <button className="action primary" data-nav="pick" onClick={() => send({ type: 'pick' })}>
            <Check aria-hidden />
            {copy('They chose this', 'इन्होंने यह चुना')}
          </button>
          <button
            className="action outline"
            data-nav="next"
            onClick={() => send({ type: 'move', step: 1 })}
          >
            {copy('Next', 'अगला')}
            <ChevronRight aria-hidden />
          </button>
        </div>
      ) : (
        <p className="scan-delay">
          <Clock3 aria-hidden />
          {s.speed}{' '}
          {copy(
            'seconds per choice. Press once to choose.',
            'सेकंड हर विकल्प के लिए। चुनने के लिए एक बार दबाएँ।',
          )}
        </p>
      )}
    </section>
  )
}

export function PauseView({ ui }: { ui: Session }) {
  const { lang, send, s } = ui,
    copy = t(lang)
  return (
    <section className="pause-view">
      <Pause aria-hidden />
      <h1 tabIndex={-1}>{copy('Paused', 'अभी रुके हैं')}</h1>
      <p>
        {copy(
          'Nothing was selected by pausing. Continue when you are ready.',
          'रुकने पर कोई विकल्प नहीं चुना गया। तैयार हों तो फिर शुरू करें।',
        )}
      </p>
      <div className="setup-actions">
        <button className="action outline" onClick={() => send({ type: 'mode', mode: 'touch' })}>
          <ArrowLeft aria-hidden />
          {copy('End and clear', 'खत्म करें और हटाएँ')}
        </button>
        {s.mode === 'partner' && (
          <button className="action primary" onClick={() => send({ type: 'resume' })}>
            <PlayIcon aria-hidden />
            {copy('Continue', 'जारी रखें')}
          </button>
        )}
      </div>
    </section>
  )
}
