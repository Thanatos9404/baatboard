# What the tests actually do

Run `npm ci --ignore-scripts` and `npm run check` from a clean checkout. A fresh build writes `dist/` and a self-contained `release/BaatBoard.html`. Browser tests always use a production build. Restart the development server after editing the audio catalog so it rebuilds the speech bank.

## Reproduce the checks

```sh
npm run format:check
npm run vocabulary
npm run check
npx playwright install --with-deps chromium firefox webkit
npm run e2e -- --all
```

The default `npm run e2e` runs Chromium. Set `BROWSER` to one engine, or `SCENARIOS` to a comma-separated subset, for example `partner,offline` or `longPress,landscape,startWithSpace,tapSwitch`. Use `BOARD_URL` to check the root of your own deployed build. Fault injection, cache replacement and standalone-file checks run only on the local test setup. The runner creates new browser contexts and uses fictional messages. The [workflow](../.github/workflows/verify.yml) uses a clean checkout on every pull request and push to main.

| Layer | What fails the check |
| --- | --- |
| Vocabulary | Wrong positions, missing scripts, a stale paper or audio artifact, a silent change to a protected answer or a mismatch in one of 46 packed clips |
| Conversation | An unreachable phrase, a timer or key repeat acting as agreement, losing the route to correction, treating uncertainty as confirmation or a blocked stop request |
| Spelling | An unreachable letter, a broken combining mark, a last-key undo that erases the base or a message that survives clearing |
| Browser | The wrong sentence, no visible repair, an ignored language change, dead keyboard navigation, a key hold that produces two selections, or a 2.78-second pointer hold that changes No into Yes |
| Privacy | Test text in requests, URL, console, application storage or the printable view. A first-use request for a phrase name also fails. |
| Offline | A reload requiring network access, missing static assets, incorrect byte ranges or a “ready” indicator after audio is missing. An online reopening must restore an evicted paper PDF for the next disconnected visit. |
| Updates | A mismatched new download displaces a good copy, a waiting version forces a reload, or an old cache survives activation |
| Accessibility | A tagged axe violation, a target below the tested minimum, text overflow or horizontal scrolling on the tested screens |

The optional [walkthrough](https://baatboard.vercel.app/demo/) is checked separately. A visit to the board must neither request nor cache its files. The browser test then plays the movie, checks the Hindi caption track, verifies narrow-screen reflow and opens the written description. Use `npm run rehearsal` with Chromium installed to regenerate the bilingual role cards and check that they fit two A4 pages.

## Read the evidence

Each engine writes `test-results/<engine>-summary.json`. The file includes engine version, elapsed times and per-screen axe counts, including items needing manual inspection. Failure images contain only the synthetic cases. A single failed scenario exits nonzero. The generated-action test has a fixed seed, reaches genuine yes selections and checks all 100,000 steps. It supplements the explicit complete-phrase walks. It is not a proof of every possible input sequence.

The Linux Firefox and WebKit jobs start PulseAudio on their temporary runners so unmuted playback has an output device. The browser event observer reports actual playback or a media error. It does not simulate play success.

The local test origin can return 503 for every request. This matters because a Playwright offline flag alone may leave a native media stack or worker connected. The offline test checks a separate known-good MP3 before attributing a playback failure to BaatBoard. On the Windows WebKit test port, local MP3 blobs can return `NotSupportedError`. The suite in that exact case requires an explicit audio warning and both visible sentences and reports only the text fallback. Successful playback must fire a real media playing event on supported engines. No part of this test measures whether a listener heard or understood the sound.

Automated checks cannot verify translation quality, comfort, signal reliability, caregiver behavior, switch hardware or compatibility with every screen reader. Use a real device and two consenting adults for a non-clinical rehearsal. See the [field protocol](field-guide.md) for what to observe. Never include a real person's messages in a test result.
