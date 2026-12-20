import { current } from './exchange'
import { PhoneOff, ArrowRight, CirclePlay, PenLine, X, RotateCcw, CheckCheck } from 'lucide-react'
import { cardsIn, groupName, ownLimit, other, topics } from './catalog'
import { CardFace, GroupIcon } from './Visuals'
import { t } from './words'
import type { Session } from './useSession'

export function Shortcuts({ ui, urgent = false }: { ui: Session; urgent?: boolean }) {
  const { send, lang } = ui
  const copy = t(lang)
  const focus = ui.s.mode === 'switch' && !ui.s.paused ? current(ui.s) : null
  return (
    <div
      className={urgent ? 'urgent' : 'quick'}
      role="group"
      aria-label={copy('Quick messages', 'छोटे संदेश')}
    >
      {cardsIn('quick')
        .slice(urgent ? 3 : 0)
        .map((card) => (
          <button
            key={card.id}
            className={
              'quick-tile ' +
              card.id +
              (focus?.kind === 'card' && focus.card.id === card.id ? ' is-lit' : '')
            }
            aria-description={
              card.id === 'help'
                ? copy(
                    'Shows a message only. No alert will be sent.',
                    'केवल संदेश दिखेगा। कोई सूचना नहीं जाएगी।',
                  )
                : undefined
            }
            data-id={card.id}
            onClick={() => send({ type: 'choose', id: card.id })}
          >
            <CardFace card={card} lang={lang} />
          </button>
        ))}
    </div>
  )
}

export function Practice({ ui }: { ui: Session }) {
  const { s, send, lang } = ui
  const copy = t(lang)
  if (!s.practice) return null
  const tip = {
    blanket: copy(
      'You want a pillow. Pretend the listener picked Blanket by mistake. Tap Blanket.',
      'आपको तकिया चाहिए। मान लें कि साथी ने गलती से कंबल चुना। कंबल दबाएँ।',
    ),
    reject:
      s.page.at === 'show'
        ? copy(
            'The listener reads “I need a blanket.” Choose Check together.',
            'साथी पढ़ते हैं “मुझे कंबल चाहिए।” मिलकर जाँचें दबाएँ।',
          )
        : copy('A blanket is wrong. Choose “No, try again”.', 'कंबल गलत है। “नहीं, फिर चुनें” दबाएँ।'),
    pillow: copy('Same choices, another chance. Tap Pillow.', 'फिर से चुनें। इस बार तकिया दबाएँ।'),
    accept:
      s.page.at === 'show'
        ? copy(
            'The listener reads back “I need a pillow.” Choose Check together.',
            'साथी पढ़ते हैं “मुझे तकिया चाहिए।” मिलकर जाँचें दबाएँ।',
          )
        : copy(
            'That is what you meant. Choose “Yes, that’s right”.',
            'आपको यही चाहिए था। “हाँ, सही है” दबाएँ।',
          ),
    finished: copy(
      'You corrected the mix-up and checked the new message. Clear it to start fresh.',
      'आपने गलती सुधारी और नया संदेश जाँचा। अब संदेश हटाएँ।',
    ),
  }[s.practice]
  return (
    <div className="practice-note" role="status">
      {s.practice === 'finished' ? <CheckCheck aria-hidden /> : <CirclePlay aria-hidden />}
      <div>
        <strong>{copy('Practice', 'अभ्यास')}</strong>
        <span>{tip}</span>
      </div>
      <button
        className="plain"
        aria-label={copy('Exit practice', 'अभ्यास छोड़ें')}
        onClick={() => send({ type: 'leavePractice' })}
      >
        <X aria-hidden />
      </button>
    </div>
  )
}

function Write({ ui }: { ui: Session }) {
  const text = ui.s.page.at === 'board' ? (ui.s.page.draft ?? '') : ''
  const setText = (next: string) => ui.send({ type: 'editDraft', text: next })
  const { lang, send } = ui
  const copy = t(lang)
  return (
    <div className="write-pane">
      <label htmlFor="own">{copy('Use your own words', 'अपने शब्द लिखें')}</label>
      <p id="own-info">
        {copy(
          'Shown exactly as written, without audio or translation. Your keyboard may remember what you type.',
          'जैसा लिखेंगे वैसा ही दिखेगा। आवाज़ या अनुवाद उपलब्ध नहीं है। आपका कीबोर्ड आपके शब्द याद रख सकता है।',
        )}
      </p>
      <textarea
        rows={3}
        id="own"
        value={text}
        onChange={(e) => setText(e.target.value)}
        lang={lang}
        dir="auto"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={ownLimit}
        aria-describedby="own-info"
        placeholder={copy('Type a message…', 'अपना संदेश लिखें…')}
      />
      <div className="text-actions">
        <span>
          {text.length} / {ownLimit}
        </span>
        <button className="action outline" disabled={!text} onClick={() => setText('')}>
          {copy('Erase', 'मिटाएँ')}
        </button>
        <button
          className="action primary"
          disabled={!text.trim()}
          onClick={() => send({ type: 'own', text })}
        >
          {copy('Show message', 'संदेश दिखाएँ')}
          <ArrowRight aria-hidden />
        </button>
      </div>
    </div>
  )
}

export function Board({ ui }: { ui: Session }) {
  const { s, send, lang } = ui
  const p = s.page
  if (p.at !== 'board') return null
  const copy = t(lang)
  const title = { en: 'What would you like to say?', hi: 'आप क्या कहना चाहेंगे?' }
  return (
    <section className="board" aria-labelledby="question">
      <div className="heading">
        <h1 id="question" tabIndex={-1}>
          {title[lang]}
        </h1>
        <div className="intro-line">
          <p lang={other(lang)}>{title[other(lang)]}</p>
          <span className="quick-limit">
            <PhoneOff aria-hidden />
            {copy('No calls or alerts', 'फ़ोन या अलर्ट नहीं')}
          </span>
        </div>
      </div>
      <Practice ui={ui} />
      {p.hint && !s.practice && (
        <p className="notice" role="status">
          <RotateCcw aria-hidden />
          {copy('Let’s try again. Choose what you meant.', 'फिर से कोशिश करें। जो कहना चाहें, वह चुनें।')}
        </p>
      )}
      <Shortcuts ui={ui} />
      <div className="categories" role="group" aria-label={copy('Topics', 'विषय')}>
        {topics.map((tab) => (
          <button
            key={tab}
            aria-pressed={s.topic === tab && !p.write}
            data-tab={tab}
            onClick={() => send({ type: 'tab', tab })}
          >
            <GroupIcon group={tab} />
            {groupName[tab][lang]}
          </button>
        ))}
        <button
          aria-pressed={p.write}
          data-tab="write"
          onClick={() => send({ type: 'tab', tab: 'write' })}
        >
          <PenLine aria-hidden />
          {copy('Write', 'लिखें')}
        </button>
      </div>
      {p.write ? (
        <Write ui={ui} />
      ) : (
        <div className="tiles" role="group" aria-label={groupName[s.topic][lang]}>
          {cardsIn(s.topic).map((card) => (
            <button
              key={card.id}
              data-id={card.id}
              className={'tile' + (s.practice === card.id ? ' suggested' : '')}
              onClick={() => send({ type: 'choose', id: card.id })}
            >
              <CardFace card={card} lang={lang} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
