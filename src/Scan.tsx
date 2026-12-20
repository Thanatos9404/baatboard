import { useState } from 'react'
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
      <p className="setup-reminder">
        {partner
          ? copy(
              'Begin only if both signals are clear. Silence is never a yes. The board does not watch or listen.',
              'दोनों इशारे स्पष्ट हों तभी शुरू करें। चुप्पी का मतलब हाँ नहीं है। बोर्ड देख या सुन नहीं सकता।',
            )
          : copy(
              'The timer only moves the highlight. The scan pauses if you leave this window. Press once to resume.',
              'समय बीतने पर सिर्फ़ अगला विकल्प दिखेगा। विंडो बदलने पर क्रम रुकेगा। जारी रखने के लिए एक बार दबाएँ।',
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
          <button className="action primary" onClick={() => send({ type: 'startSwitch', speed })}>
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
  return groupName[option.group][lang]
}

export function SwitchBar({ ui }: { ui: Session }) {
  const { s, lang, hit, send } = ui
  const copy = t(lang),
    option = current(s)
  if (s.mode !== 'switch' || s.page.at === 'setup' || !option) return null
  return (
    <div className="switch-wrap">
      <div className="switch-bar">
        <button className="action switch-target" data-switch="choose" onClick={() => hit('tap')}>
          {s.paused ? (
            <>
              <PlayIcon aria-hidden />
              {copy('Resume scanning', 'फिर शुरू करें')}
            </>
          ) : (
            <>
              <ScanLine aria-hidden />
              <span>
                {copy('Choose', 'चुनें')} <b>{optionName(option, lang)}</b>
              </span>
              <kbd>{copy('Space', 'स्पेस')}</kbd>
            </>
          )}
        </button>
        {!s.paused && (
          <button className="action outline" data-switch="pause" onClick={() => send({ type: 'pause' })}>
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

export function Scanner({ ui }: { ui: Session }) {
  const { lang, s, send } = ui,
    copy = t(lang),
    p = s.page
  const target = current(s),
    items = options(s)
  if (!target || (p.at !== 'groups' && p.at !== 'items')) return null
  const partner = s.mode === 'partner',
    top = p.at === 'groups'
  return (
    <section className="scanner" data-page={p.at}>
      <div className="scan-heading">
        <h1 tabIndex={-1}>{top ? copy('Choose a group', 'समूह चुनें') : groupName[p.group][lang]}</h1>
        <span>
          {s.cursor + 1} / {items.length}
        </span>
      </div>
      {p.hint && (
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
      <AudioError ui={ui} />
      <div className="sequence" aria-hidden>
        {items.map((option, index) => (
          <span key={index} className={s.cursor === index ? 'current' : ''}>
            {optionName(option, lang)}
          </span>
        ))}
      </div>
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
