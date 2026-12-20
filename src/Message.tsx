import {
  ArrowLeft,
  Check,
  CheckCheck,
  CircleHelp,
  Hand,
  MessageCircleQuestion,
  Repeat2,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  X,
} from 'lucide-react'
import { other, spoken, type Card, type Lang } from './catalog'
import { labels, signals, t } from './words'
import { Practice } from './Board'
import { Pictogram } from './Visuals'
import { current, type Command } from './exchange'
import type { Session } from './useSession'

export function Play({ ui, card, language }: { ui: Session; card: Card; language: Lang }) {
  const { lang, playing, play } = ui
  const copy = t(lang)
  const on = playing === language
  const label = language === 'en' ? 'English' : 'हिन्दी'
  const command = language === 'en' ? 'speak-en' : 'speak-hi'
  const focus = current(ui.s)
  const highlighted = ui.s.mode === 'switch' && focus?.kind === 'command' && focus.name === command
  return (
    <button
      className={'play' + (highlighted ? ' is-lit' : '')}
      data-play={language}
      aria-label={on ? copy('Stop audio', 'आवाज़ बंद करें') : labels[command][lang]}
      onClick={() => play(card, language)}
    >
      {on ? <Square fill="currentColor" aria-hidden /> : <Volume2 aria-hidden />}
      <span lang={language}>{label}</span>
    </button>
  )
}
export function AudioError({ ui }: { ui: Session }) {
  if (ui.playing !== 'error') return null
  return (
    <div role="alert" className="audio-error">
      {t(ui.lang)(
        'Audio unavailable. Please read the message on screen.',
        'आवाज़ नहीं चल रही है। स्क्रीन पर संदेश पढ़ें।',
      )}
    </div>
  )
}
function Response({ ui, name }: { ui: Session; name: Command }) {
  const { s, lang, send } = ui,
    copy = t(lang)
  const focus = current(s)
  const lit = s.mode === 'switch' && focus?.kind === 'command' && focus.name === name
  const wrong = name === 'correct' && s.page.at === 'ask'
  const Icon =
    name === 'check'
      ? MessageCircleQuestion
      : name === 'accept'
        ? Check
        : name === 'again'
          ? Repeat2
          : name === 'clear'
            ? ArrowLeft
            : name === 'unclear'
              ? CircleHelp
              : wrong
                ? X
                : RotateCcw
  const tone = wrong
    ? 'negative'
    : name === 'unclear'
      ? 'uncertain'
      : name === 'correct'
        ? 'outline'
        : 'primary'
  return (
    <button
      className={'action ' + tone + (lit ? ' is-lit' : '')}
      data-command={name}
      onClick={() => send({ type: 'command', name })}
    >
      <Icon aria-hidden />
      {name === 'correct' && !wrong ? copy('Choose again', 'फिर चुनें') : labels[name][lang]}
    </button>
  )
}

export function MessageView({ ui }: { ui: Session }) {
  const { s, lang, flip, flipped, guarded } = ui
  const copy = t(lang),
    p = s.page
  if (!('msg' in p)) return null
  const msg = p.msg,
    urgent = p.at === 'immediate',
    complete = p.at === 'checked'
  const helper = msg.kind === 'fixed' && ['nurse', 'family', 'help', 'interpreter'].includes(msg.id)
  const heading = {
    show: copy('My message', 'मेरा संदेश'),
    ask: copy('Is this what you meant?', 'क्या आप यही कहना चाहते थे?'),
    unsure: copy('Still unsure', 'अभी स्पष्ट नहीं है'),
    checked: copy('Message checked', 'संदेश की जाँच हुई'),
    immediate: copy('For the person beside me', 'मेरे पास बैठे व्यक्ति के लिए'),
  }[p.at]
  const detail = {
    show: copy(
      'Listener, repeat the message back. Then let the person check it.',
      'साथी, संदेश दोहराएँ। फिर व्यक्ति को इसकी जाँच करने दें।',
    ),
    ask:
      s.mode === 'partner'
        ? copy(
            'Wait for the agreed signal. Choose “Not sure” if the response is unclear.',
            'तय इशारे का इंतज़ार करें। इशारा स्पष्ट न हो तो “पता नहीं” चुनें।',
          )
        : copy(
            'Your turn. Wait for the listener to repeat it, then answer.',
            'साथी के दोहराने पर अपना जवाब चुनें।',
          ),
    unsure: copy(
      'Nothing was confirmed. Take a break, ask again or choose a different message.',
      'अभी पुष्टि नहीं हुई। ठहरें, फिर पूछें या कोई दूसरा संदेश चुनें।',
    ),
    checked: copy('“Yes” was selected for this message.', 'इस संदेश के लिए “हाँ” चुना गया।'),
    immediate:
      msg.kind === 'fixed' && msg.id === 'stop'
        ? copy('Pause now and wait for the person.', 'अभी रुककर व्यक्ति के इशारे का इंतज़ार करें।')
        : copy(
            'Please get help in person. This board cannot call or alert anyone.',
            'कृपया खुद मदद बुलाएँ। यह बोर्ड किसी को फ़ोन या सूचना नहीं भेज सकता।',
          ),
  }[p.at]
  return (
    <section className={'message ' + p.at} data-page={p.at}>
      <Practice ui={ui} />
      <div className="message-top">
        <h1 tabIndex={-1} aria-describedby="message-text message-instruction">
          {complete ? <CheckCheck aria-hidden /> : urgent ? <Hand aria-hidden /> : null}
          {heading}
        </h1>
        <button className="plain" aria-pressed={flipped} onClick={flip}>
          <RotateCw aria-hidden />
          {flipped ? copy('Turn back', 'वापस घुमाएँ') : copy('Turn to listener', 'साथी की ओर घुमाएँ')}
        </button>
      </div>
      <div className={'readout' + (flipped ? ' flipped' : '')}>
        {msg.kind === 'fixed' ? (
          <>
            <Pictogram card={msg} />
            <div className="spoken">
              {[lang, other(lang)].map((l) => (
                <div key={l} className="speech-line">
                  <strong id={l === lang ? 'message-text' : undefined} lang={l}>
                    {spoken(msg, l)}
                  </strong>
                  <Play ui={ui} card={msg} language={l} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <strong id="message-text" className="own" dir="auto">
            {msg.text}
          </strong>
        )}
      </div>
      <AudioError ui={ui} />
      <div className="instruction">
        <p id="message-instruction">{detail}</p>
        {s.mode === 'partner' && p.at === 'ask' && s.signal && (
          <p className="signal">{signals[s.signal][lang]}</p>
        )}
        {helper && !urgent && (
          <p className="caution">
            {copy('This is a request. No call was placed.', 'यह केवल अनुरोध है। फ़ोन नहीं किया गया है।')}
          </p>
        )}
      </div>
      {guarded && (
        <p className="notice" role="status">
          {copy(
            'Fast second press ignored. Read the message, then choose.',
            'तुरंत दूसरी बार दबाने पर जवाब नहीं चुना गया। संदेश पढ़कर फिर चुनें।',
          )}
        </p>
      )}
      <div className="responses" key={p.at}>
        {p.at === 'ask' ? (
          <>
            <Response ui={ui} name="correct" />
            <Response ui={ui} name="unclear" />
            <Response ui={ui} name="accept" />
          </>
        ) : complete || urgent ? (
          <Response ui={ui} name="clear" />
        ) : (
          <>
            <Response ui={ui} name="correct" />
            <Response ui={ui} name={p.at === 'unsure' ? 'again' : 'check'} />
          </>
        )}
      </div>
    </section>
  )
}
