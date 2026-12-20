import { asset } from './resource'
import { cardsIn, groupName, topics } from './catalog'
import { alphabets, displayRow } from './spelling'
import { Brand, CardFace, PairText } from './Visuals'

export function Paper() {
  return (
    <article className="paper" lang="en">
      <div className="paper-title">
        <div className="paper-brand">
          <Brand />
          <strong>baatboard.vercel.app</strong>
        </div>
        <PairText lang="en" en="Point, read back and check." hi="इशारा करें, दोहराएँ और जाँचें।" />
        <img
          className="paper-qr"
          src={asset('/board-qr.svg')}
          width="192"
          height="192"
          alt="Scan to open BaatBoard"
        />
      </div>
      <div className="paper-signals">
        <p>
          Agree on a signal for each answer. <span lang="hi">हर जवाब के लिए एक इशारा तय करें।</span>
        </p>
        <div>
          <b>
            Yes / <span lang="hi">हाँ</span>
          </b>
          <i />
          <b>
            No / <span lang="hi">नहीं</span>
          </b>
          <i />
        </div>
      </div>
      <div className="paper-quick">
        {cardsIn('quick').map((card) => (
          <div key={card.id} className={'quick-tile ' + card.id}>
            <CardFace card={card} lang="en" />
          </div>
        ))}
      </div>
      {topics.map((topic, index) => (
        <section key={topic} className="paper-topic">
          <h2>
            {index + 1} · {groupName[topic].en} <span lang="hi">{groupName[topic].hi}</span>
          </h2>
          <div className="paper-cards">
            {cardsIn(topic).map((card) => (
              <div key={card.id}>
                <CardFace card={card} lang="en" />
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="paper-key">
        <p>
          Point to a picture or offer each group, then each choice. Wait for a clear yes. Read the
          message back and ask, “Did I get that right?” If no, try again. If unsure, pause.
        </p>
        <p lang="hi">
          चित्र पर इशारा करें या पहले समूह और फिर विकल्प एक-एक करके दिखाएँ। स्पष्ट हाँ का इंतज़ार करें। बात दोहराकर पूछें,
          “क्या मैंने सही समझा?” नहीं पर फिर चुनें। संदेह हो तो रुकें।
        </p>
      </div>
      <div className="paper-alphabet">
        <div>
          {alphabets.latin.map((row) => (
            <b key={row}>{displayRow(row)}</b>
          ))}
          {alphabets.digits.slice(0, 2).map((row) => (
            <b key={row}>{displayRow(row)}</b>
          ))}
        </div>
        <div lang="hi">
          {alphabets.hindi.slice(0, 6).map((row) => (
            <b key={row}>{displayRow(row)}</b>
          ))}
        </div>
        <div lang="hi">
          {[...alphabets.hindi.slice(6), ...alphabets.signs].map((row) => (
            <b key={row}>{displayRow(row)}</b>
          ))}
        </div>
      </div>
      <div className="paper-foot">
        <span>
          No alert is sent. Get help in person. <span lang="hi">कोई सूचना नहीं जाती। खुद मदद बुलाएँ।</span>
        </span>
        <b>BaatBoard · EN + HI</b>
      </div>
    </article>
  )
}
