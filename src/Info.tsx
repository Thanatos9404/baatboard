import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  CirclePlay,
  CloudOff,
  Copy,
  Download,
  Loader,
  Printer,
  Share2,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react'
import { asset } from './resource'
import type { Status } from './useOffline'
import type { Session } from './useSession'
import { t } from './words'

export function Offline({ ui, status }: { ui: Session; status: Status }) {
  const copy = t(ui.lang)
  const line = {
    portable: copy('Offline file', 'ऑफ़लाइन फ़ाइल'),
    ready: copy('Ready offline', 'ऑफ़लाइन तैयार'),
    offline: copy('Working offline', 'ऑफ़लाइन चल रहा है'),
    checking: copy('Preparing offline use…', 'ऑफ़लाइन तैयारी…'),
    update: copy('Update available', 'अपडेट उपलब्ध है'),
    unavailable: copy('Offline copy unavailable', 'ऑफ़लाइन कॉपी उपलब्ध नहीं'),
  }[status]
  const Icon =
    status === 'checking'
      ? Loader
      : status === 'ready' || status === 'portable'
        ? ShieldCheck
        : status === 'offline'
          ? WifiOff
          : status === 'update'
            ? Download
            : CloudOff
  return (
    <button data-offline={status} className="plain offline" onClick={() => ui.showPanel('guide')}>
      <Icon aria-hidden />
      {line}
    </button>
  )
}
export function Companion({ ui }: { ui: Session }) {
  const { lang, send, showPanel } = ui,
    copy = t(lang)
  return (
    <aside className="companion" aria-labelledby="together">
      <div className="companion-inner">
        <img
          className="people-art"
          src={asset('/art/pair.webp')}
          alt=""
          width="1536"
          height="1024"
          draggable="false"
        />
        <div className="companion-copy">
          <h2 id="together">{copy('Using this together?', 'मिलकर बात करें')}</h2>
          <p>
            {copy(
              'Tap a picture to show or hear a message. Read it back together so the person can correct it.',
              'संदेश दिखाने या सुनने के लिए चित्र छुएँ। संदेश दोहराएँ ताकि व्यक्ति गलती सुधार सके।',
            )}
          </p>
        </div>
        <button className="action primary practice-cta" onClick={() => send({ type: 'practice' })}>
          <CirclePlay aria-hidden />
          {copy('Try a practice round', 'अभ्यास करें')}
        </button>
      </div>
      <div className="companion-links">
        <button onClick={() => showPanel('print')}>
          <Printer aria-hidden />
          {copy('Print a paper board', 'बोर्ड प्रिंट करें')}
          <ArrowRight aria-hidden />
        </button>
        <button onClick={() => showPanel('share')}>
          <Share2 aria-hidden />
          {copy('Share BaatBoard', 'बातबोर्ड साझा करें')}
          <ArrowRight aria-hidden />
        </button>
      </div>
    </aside>
  )
}
function Guide({ ui, status }: { ui: Session; status: Status }) {
  const { lang } = ui,
    copy = t(lang)
  return (
    <>
      <h2 id="panel-title">{copy('A guide for two people', 'दो लोगों के लिए निर्देश')}</h2>
      <p>
        {copy(
          'Sit where you can see each other and the screen. Check that both people can see and understand the options. Take breaks as needed.',
          'ऐसे बैठें कि एक-दूसरे और स्क्रीन को देख सकें। दोनों को विकल्प दिखने और समझ में आने चाहिए। ज़रूरत पर ठहरें।',
        )}
      </p>
      <a
        className="doc-link"
        href="https://baatboard.vercel.app/demo/"
        target="_blank"
        rel="noopener noreferrer"
      >
        <CirclePlay aria-hidden />
        {copy('Watch the 87-second video online', '८७ सेकंड का वीडियो ऑनलाइन देखें')}
      </a>
      <h3>{copy('Choose how to communicate', 'बात करने का तरीका चुनें')}</h3>
      <ul>
        <li>
          <b>{copy('Touch. ', 'छूकर। ')}</b>
          {copy(
            'Tap a picture or type your own message. Use a speaker button to play a fixed phrase.',
            'चित्र छुएँ या अपना संदेश लिखें। तय संदेश को सुनने के लिए स्पीकर दबाएँ।',
          )}
        </li>
        <li>
          <b>{copy('Partner. ', 'साथी के साथ। ')}</b>
          {copy(
            'Agree on two signals. Show one option at a time and wait. Tap a choice to highlight it. Select it only on a clear yes.',
            'दो इशारे तय करें। एक-एक करके विकल्प दिखाएँ और इंतज़ार करें। छूकर विकल्प दिखाएँ। स्पष्ट हाँ पर ही चुनें।',
          )}
        </li>
        <li>
          <b>{copy('One switch. ', 'एक स्विच। ')}</b>
          {copy(
            'Set the pace. Press Space or tap the large button to choose. Holding the button stops the highlight. Release to choose or slide off to cancel. Use Escape to pause and Space to resume. Pause to see the language controls on short landscape screens.',
            'गति चुनें। स्पेस या बड़ा बटन दबाकर चुनें। बटन दबाए रखने पर क्रम रुकता है। चुनने के लिए छोड़ें या रद्द करने के लिए उँगली बटन से बाहर ले जाएँ। रुकने के लिए एस्केप और फिर शुरू करने के लिए स्पेस दबाएँ। आड़ी छोटी स्क्रीन पर भाषा बदलने के लिए पहले रुकें।',
          )}
        </li>
      </ul>
      <h3>{copy('Spell a name', 'नाम के अक्षर चुनें')}</h3>
      <p>
        {copy(
          'In Partner or One switch, choose Spell a message. Pick a set, then a row, then a letter. Back takes you to other sets such as Hindi vowel marks. Undo removes one key at a time. These words stay as written.',
          'साथी या एक स्विच में अक्षर चुनें। पहले समूह, फिर पंक्ति और अक्षर चुनें। वापस जाकर मात्राएँ चुन सकते हैं। एक मिटाएँ से आखिरी अक्षर या मात्रा हटती है। शब्द वैसे ही दिखेंगे जैसे लिखे हैं।',
        )}
      </p>
      <h3>{copy('Repeat, then check', 'दोहराएँ और जाँचें')}</h3>
      <p>
        {copy(
          'Read the message back without adding details. Ask whether you got it right. Wait for a reply. Treat a missing or unclear signal as unresolved. A checked message is never proof of consent.',
          'बिना कुछ जोड़े संदेश दोहराएँ। पूछें कि आपने सही समझा या नहीं। जवाब की प्रतीक्षा करें। चुप्पी या अस्पष्ट इशारा पुष्टि नहीं है। संदेश की जाँच को सहमति न मानें।',
        )}
      </p>
      <a
        className="doc-link"
        href="https://github.com/Thanatos9404/baatboard/releases/latest/download/BaatBoard-rehearsal.pdf"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Printer aria-hidden />
        {copy('Get the two-page practice kit online', 'दो पन्नों का अभ्यास पत्र ऑनलाइन लें')}
      </a>
      <h3>{copy('Keep a copy nearby', 'एक कॉपी पास रखें')}</h3>
      <p>
        {status === 'portable'
          ? copy(
              'This file includes the board, voices and printable PDF. Open a fresh copy from the project to get updates.',
              'इस फ़ाइल में बोर्ड, आवाज़ और पीडीएफ हैं। अपडेट के लिए प्रोजेक्ट से नई कॉपी लें।',
            )
          : status === 'update'
            ? copy(
                'Close all BaatBoard tabs and reopen online to get the new version.',
                'नया संस्करण पाने के लिए सभी टैब बंद करें और इंटरनेट से जुड़कर फिर खोलें।',
              )
            : copy(
                'Open once online. Wait for “Ready offline” and try reloading in airplane mode. In your browser menu, use Install or Add to Home Screen if available. Clearing site data removes the copy.',
                'इंटरनेट से जुड़कर खोलें। “ऑफ़लाइन तैयार” दिखने के बाद फ़्लाइट मोड में फिर खोलकर देखें। ब्राउज़र में उपलब्ध हो तो होम स्क्रीन पर जोड़ें। साइट का डेटा हटाने पर कॉपी भी हट जाएगी।',
              )}
      </p>
      <p>
        {copy(
          'If the offline copy is unavailable, reload online in a regular browser or save the paper board.',
          'ऑफ़लाइन कॉपी न मिले तो इंटरनेट से जुड़कर सामान्य ब्राउज़र में फिर खोलें या कागज़ वाला बोर्ड सहेजें।',
        )}
      </p>
      {status !== 'portable' && (
        <a
          className="doc-link"
          href="https://github.com/Thanatos9404/baatboard/releases/latest/download/BaatBoard.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download aria-hidden />
          {copy('Get the offline HTML file', 'ऑफ़लाइन एचटीएमएल फ़ाइल लें')}
        </a>
      )}
      <h3>{copy('Privacy and limits', 'गोपनीयता और सीमाएँ')}</h3>
      <p>
        {copy(
          'No sign-in or message history. This app keeps words in this tab. Your keyboard, browser and host may have their own data policies. Clear the screen before handing over the device.',
          'लॉगिन या संदेशों का इतिहास नहीं है। संदेश इसी टैब में रहते हैं। कीबोर्ड, ब्राउज़र और होस्ट की अपनी डेटा नीतियाँ हो सकती हैं। उपकरण देने से पहले संदेश हटाएँ।',
        )}
      </p>
      <p>
        {copy(
          'This is a communication aid. It cannot call for help, give medical advice or replace a trained interpreter. Synthetic recordings and illustrations can be misunderstood. Check with the person.',
          'यह बातचीत में मदद करता है। मदद के लिए फ़ोन, चिकित्सा सलाह या प्रशिक्षित दुभाषिए का काम नहीं करता। कृत्रिम आवाज़ और चित्रों को गलत समझा जा सकता है। व्यक्ति से पूछें।',
        )}
      </p>
      <a
        className="doc-link"
        href="https://github.com/Thanatos9404/baatboard"
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookOpen aria-hidden />
        {copy('Research, code and feedback', 'शोध, कोड और सुझाव')}
      </a>
      <p>
        <a className="doc-link" href={asset('/credits.txt')} download="BaatBoard-credits.txt">
          {copy('Download credits', 'श्रेय डाउनलोड करें')}
        </a>
      </p>
    </>
  )
}
function Share({ ui }: { ui: Session }) {
  const { lang } = ui,
    copy = t(lang)
  const [result, setResult] = useState<'copied' | 'error' | null>(null)
  const url = 'https://baatboard.vercel.app/'
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('error')
    }
  }
  return (
    <>
      <h2 id="panel-title">{copy('Share BaatBoard', 'बातबोर्ड साझा करें')}</h2>
      <p>
        {copy(
          'Send the blank board to another device. Your choices and words stay here.',
          'दूसरे उपकरण पर खाली बोर्ड भेजें। आपके चुने हुए संदेश यहीं रहेंगे।',
        )}
      </p>
      <img
        className="qr"
        src={asset('/board-qr.svg')}
        width="192"
        height="192"
        alt={copy('Scan to open the board', 'बोर्ड खोलने के लिए स्कैन करें')}
      />
      <input
        className="url"
        value={url}
        readOnly
        aria-label={copy('Board link', 'बोर्ड का लिंक')}
        onFocus={(e) => e.target.select()}
      />
      <div className="setup-actions">
        <button className="action primary" onClick={copyLink}>
          {result === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
          {result === 'copied' ? copy('Copied', 'कॉपी हुआ') : copy('Copy link', 'लिंक कॉपी करें')}
        </button>
        {typeof navigator.share === 'function' && (
          <button
            className="action outline"
            onClick={() => void navigator.share({ title: 'BaatBoard', url }).catch(() => {})}
          >
            <Share2 aria-hidden />
            {copy('Share link', 'लिंक साझा करें')}
          </button>
        )}
      </div>
      {result === 'error' && (
        <p role="status">{copy('Select the link above and copy it.', 'ऊपर लिंक चुनें और कॉपी करें।')}</p>
      )}
    </>
  )
}
function PrintHelp({ ui }: { ui: Session }) {
  const { lang } = ui,
    copy = t(lang)
  return (
    <>
      <h2 id="panel-title">{copy('Take a paper board', 'कागज़ वाला बोर्ड')}</h2>
      <p>
        {copy(
          'One A4 sheet with the same pictures, quick replies and a place to agree on signals. Use it when the device is unavailable.',
          'एक ए4 पन्ने पर वही चित्र, छोटे जवाब और इशारे लिखने की जगह है। फ़ोन उपलब्ध न हो तो इसे इस्तेमाल करें।',
        )}
      </p>
      <p>
        {copy(
          'Choose A4 portrait with headers and footers off. Only the blank board prints.',
          'ए4 का खड़ा पेज चुनें। हेडर और फ़ुटर बंद रखें। केवल खाली बोर्ड छपेगा।',
        )}
      </p>
      <div className="setup-actions">
        <a className="action outline" href={asset('/board.pdf')} download="BaatBoard.pdf">
          <Download aria-hidden />
          {copy('Save PDF', 'पीडीएफ सहेजें')}
        </a>
        <button className="action primary" onClick={() => window.print()}>
          <Printer aria-hidden />
          {copy('Print now', 'प्रिंट करें')}
        </button>
      </div>
    </>
  )
}
export function PanelView({ ui, status }: { ui: Session; status: Status }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className="panel"
      aria-labelledby="panel-title"
      ref={ref}
      onCancel={() => ui.showPanel(null)}
    >
      <button
        className="plain panel-x"
        onClick={() => ui.showPanel(null)}
        aria-label={t(ui.lang)('Close', 'बंद करें')}
      >
        <X aria-hidden />
      </button>
      {ui.panel === 'guide' ? (
        <Guide ui={ui} status={status} />
      ) : ui.panel === 'share' ? (
        <Share ui={ui} />
      ) : (
        <PrintHelp ui={ui} />
      )}
    </dialog>
  )
}
