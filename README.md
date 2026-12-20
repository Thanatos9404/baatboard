# BaatBoard

**You asked for a pillow. They heard “blanket.” How do you tell them they got it wrong if you can’t speak?**

BaatBoard is an English and Hindi communication board for two people in the same place. Point to a picture, use agreed signals with a partner, or press one switch. The listener repeats the message. The person who chose it can say yes, correct it, or leave it unresolved.

**[Open the board](https://baatboard.vercel.app/)** &nbsp; · &nbsp; **[हिन्दी में खोलें](https://baatboard.vercel.app/#hi)** &nbsp; · &nbsp; [Try the mix-up](https://baatboard.vercel.app/#practice) &nbsp; · &nbsp; [अभ्यास करें](https://baatboard.vercel.app/#hi-practice) &nbsp; · &nbsp; [87-second video](https://baatboard.vercel.app/demo/) &nbsp; · &nbsp; [Transcript](docs/demo.md)

[![The working BaatBoard screen with five quick responses, six illustrated choices for everyday needs, language and access controls and an optional practice round.](docs/media/board.png)](https://baatboard.vercel.app/)

## Try it in under a minute

1. Open [practice](https://baatboard.vercel.app/#practice). Imagine you need a pillow. Choose **Blanket** on purpose.
2. Play the English or Hindi recording. Read back the sentence and choose **Check together**.
3. Choose **No, try again**. The same pictures return. Select **Pillow** and listen to “मुझे तकिया चाहिए।”
4. Check again. Only choose **Yes, that’s right** if the message is correct. Try **Not sure** on another round. Nothing should be confirmed.

**साथी के साथ अभ्यास करें।** मान लें आपको तकिया चाहिए। पहले कंबल चुनें। साथी संदेश दोहराएँ। **मिलकर जाँचें** और फिर **नहीं, फिर चुनें** दबाएँ। अब तकिया चुनें। साथी सही बात दोहराएँ तभी हाँ कहें। इशारा साफ़ न हो तो रुकें।

## When pointing is hard

| Access | How to use it |
| --- | --- |
| Touch | Choose a picture or use **Write**. Turn the message toward someone across the table. Each of 23 fixed phrases has an English and a Hindi recording. |
| Partner | Practise two distinct signals first. Offer a group, then one choice at a time. **They chose this** means you saw a clear yes. Wait, skip or pause otherwise. The board doesn’t watch or listen. |
| [One switch](https://baatboard.vercel.app/#switch) · [एक स्विच](https://baatboard.vercel.app/#hi-switch) | Bookmark this link. Press Space to start at 2.5 seconds per choice or set a different pace first. Space or the large button picks the highlight. Holding the button freezes it. Slide off to cancel. Waiting only moves the highlight. |

Need a name that isn’t on the board? Select **Spell a message** in Partner or One switch. Pick a script, row and letter. Choose **मात्राएँ** for a Hindi vowel sign. Typed and spelled messages stay exactly as written, with no audio or translation.

## Keep it usable without a network

- **Phone or tablet** · Open the board once online. Check for **Ready offline**, then try a reload with the network off. Browser storage can be cleared or evicted.
- **No first connection on the target device** · Transfer [BaatBoard.html](https://github.com/Thanatos9404/baatboard/releases/latest/download/BaatBoard.html) and open it in a JavaScript-enabled browser. This single file includes the voices, fonts, illustrations and PDF. Use a browser, since some file previewers can only display text.
- **No battery** · [Print the A4 board](https://baatboard.vercel.app/board.pdf). The pictures follow the on-screen order. Agree on yes and no signals. Offer a group and a choice, read back the message and wait for a reply.
- **Try it with someone** · The [bilingual practice kit](docs/try-together.pdf) includes hidden target cards and a blank observation sheet. Follow the [five-minute rehearsal](docs/field-guide.md) with invented requests.

> **Help now shows a message to the person beside you. It cannot send an alert or make a call.** A checked message records a selection on this screen. It cannot establish consent, assess a condition or replace a qualified interpreter. The voices, translations and illustrations still need review with intended users. No clinical validation is claimed.
>
> **मदद चाहिए** सिर्फ़ पास के व्यक्ति को संदेश दिखाता है। इससे फ़ोन या सूचना नहीं जाती। यह बोर्ड इलाज, सहमति या प्रशिक्षित दुभाषिए का विकल्प नहीं है।

The app has no account, analytics, conversation history, microphone or camera. All 46 recordings arrive in one file. Playing a phrase uses local bytes. The share link opens a blank board and the print view contains only fixed choices. Your keyboard, browser and hosting provider have their own data practices. Clear the screen before handing the device over.

## Run and check the source

Use Node 22.17+ or Node 24 with npm. No accounts, secret keys, model weights or database are required.

```sh
npm ci --ignore-scripts
npm run check
npm run preview
```

Open the local address printed by Vite. Use the production preview to test offline setup. For editing, run `npm run dev`. The build emits `dist/` for static HTTPS hosting at the origin root and `release/BaatBoard.html` for direct use.

```sh
npm run vocabulary
npm run format:check
npx playwright install --with-deps chromium firefox webkit
npm run e2e -- --all
```

[![Verify BaatBoard](https://github.com/Thanatos9404/baatboard/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Thanatos9404/baatboard/actions/workflows/verify.yml)

[Verification details](docs/verification.md) cover the 100,000-action test, slow-release regression, disconnected playback, accessibility checks and known limits of the Windows WebKit test port. Automated tests do not establish that people understood one another.

## Design and maintenance

- [Evidence and prior art](docs/research.md) · [Plan](docs/plan.md) · [Implementation and reviews](docs/development.md)
- [Codex project instructions](AGENTS.md) · [Vocabulary review skill](.agents/skills/board-vocabulary/SKILL.md) · [Verification workflow](.github/workflows/verify.yml)
- [Synthetic recordings](docs/audio.md) · [Original illustrations and prompts](docs/art.md) · [Third-party notices](public/credits.txt)
- [Report a confusing control](https://github.com/Thanatos9404/baatboard/issues/new?template=board.yml) using a fictional example. Please leave out real messages, personal details, photos, recordings and medical information.
