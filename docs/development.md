# Why a picture board needs an error path

**Failure case.** A listener offers a blanket when the person wants a pillow. A device that speaks the wrong sentence confidently can make the mix-up harder to correct. BaatBoard separates showing a request from checking that the listener got it right.

## One conversation, three ways to choose

The [exchange model](../src/exchange.ts) is a pure transition function. It takes the current state and one event. It returns a new state or ignores an event that is meaningless in that state. The person speaks through a fixed phrase or literal text. The listener reads it back. The screen asks for a response.

```text
Touch / partner / switch
  ├─ Stop or Help now ───────────────────────────► show immediately
  └─ Picture or own words ─► show ─► check ─┬─► No ─► same group or draft
                                             ├─► Unsure ─► wait, ask again or leave
                                             └─► Yes ─► show what was checked
```

A timer can move a highlight. It cannot pick the highlighted answer. The response list starts with a way to correct the message. A key press selects once even if the operating system repeats it. Pausing hides the message during scanning. A link may open a language, exercise or setup screen, with no way to load an answer. A human can still press the wrong button or misread another person's signal. “Checked” records a yes in this exchange and has no meaning beyond that.

The [speller](../src/spelling.ts) gives a switch user grouped keys. For नानी, choose न, then ा from the vowel signs, न again, and ी. Undo removes the last key including a single combining mark. This differs from erasing a whole displayed syllable. A person can correct a draft without starting over. The 140-unit text limit follows the browser's UTF-16 length behavior. A displayed character can occupy multiple units.

## Development with Codex

The project was built for the [GeeksforGeeks × OpenAI Build with Codex challenge](https://www.geeksforgeeks.org/build-with-codex-access-code). The organizer receives the separate session evidence. This repository contains the decisions, source and reproducible checks. The main Codex session used the desktop's fixed model and effort setting throughout. No model switch or live inference is required to use the board.

| Stage | Decision and trace |
| --- | --- |
| Understand | Reviewed studies, clinical perspectives, a textbook excerpt and existing tools. Focused on how to correct a misunderstanding. [Evidence](research.md) · [first commit](https://github.com/Thanatos9404/baatboard/commit/2b0cefd) |
| Plan | Set down the first-minute task, boundaries, offline checks and release blockers in [the plan](plan.md) and [AGENTS.md](../AGENTS.md) before feature code. [Plan commit](https://github.com/Thanatos9404/baatboard/commit/80b6a64) |
| Build | Codex implemented the [model and tests](https://github.com/Thanatos9404/baatboard/commit/01e8217), [rendered board](https://github.com/Thanatos9404/baatboard/commit/7c931cd), [spelling](https://github.com/Thanatos9404/baatboard/commit/2a67377), [local audio](audio.md) and [offline packaging](https://github.com/Thanatos9404/baatboard/commit/0de2a15). Original artwork was generated from [recorded prompts](art.md). |
| Test | Used seeded and complete catalog walks for logic. Playwright exercised focus, reflow, browser storage, recorded speech, printing, failure recovery and access methods. [How to reproduce](verification.md) |
| Review | Reproduced and fixed two failures that a successful demo could miss. Both the failing commits and corrections are retained below. [Pull request](https://github.com/Thanatos9404/baatboard/pull/1) |
| Document | Wrote a [partner guide](field-guide.md), a [bilingual handout](try-together.pdf), [captioned walkthrough](demo.md) and maintainers' instructions. |
| Ship | Published the [board](https://baatboard.vercel.app/), [walkthrough](https://baatboard.vercel.app/demo/), [print sheet](https://baatboard.vercel.app/board.pdf) and [downloadable release](https://github.com/Thanatos9404/baatboard/releases/latest). |
| Automate | Added [clean Ubuntu jobs](../.github/workflows/verify.yml) for pull requests and pushes to main. A local [Codex skill](../.agents/skills/board-vocabulary/SKILL.md) checks future changes to words, symbols and narration. |

Codex was useful for reasoning across different kinds of evidence, including contradictory outcome measures, a visual layout, network traffic and timer behavior. Re-running language-model prompts for each input sequence would make the results hard to compare. Fixed scripts handle file generation, case enumeration and repeatable checks. Kokoro speech was generated once on a local CPU from a finite catalog. The app carries the recordings. It never has to send a message to a speech service. Open-ended input remains unsynthesized because there is no uniformly available local bilingual voice here.

## What changed during review

### Request filenames revealed the choice

The first implementation fetched a named MP3 when the user pressed a speaker. An established offline cache concealed this problem. A [cold-start test with the worker disabled](https://github.com/Thanatos9404/baatboard/commit/bd088dd) saw meaningful filenames on the network. The [fix](https://github.com/Thanatos9404/baatboard/commit/b57c7a8) packages all 46 recordings in one verified bank. The new test uses different phrases in different languages and rejects any phrase-specific request. The board pays the small up-front download even for a silent session. A network observer could still see a visit to the site.

### A slow release changed “No” into “Yes”

A keyboard hold and a long press on a moving on-screen button are different inputs. At the 1.5-second pace, pressing **No, try again**, holding for 2.78 seconds and lifting could land on **Yes**. The ordinary keyboard tests passed. [This reproduction](https://github.com/Thanatos9404/baatboard/commit/6950098) entered the checked state. The [fix](https://github.com/Thanatos9404/baatboard/commit/21b800f) freezes the timer on contact and checks that the state is still the one the person saw. Sliding off cancels. The same regression also checks that both sentences fit above the controls on short landscape screens.

### A file the user needs later can go missing

The service worker installs a complete set of content-checked files into a new cache. An open tab keeps its worker. A mixed release is rejected. A later online visit can [repair an evicted paper PDF](https://github.com/Thanatos9404/baatboard/commit/9eea8ac) even if nobody opens the print panel. A deliberately broken test download verifies that an absent file prevents a false “Ready offline” message. The optional walkthrough has its own page to keep the video out of this download.

### A runner without audio is a poor test of sound

The first Linux Firefox job failed when asked to play unmuted sound. Its muted control could play the file. The [runner correction](https://github.com/Thanatos9404/baatboard/commit/4f04a33) provides a virtual output to Firefox. The application stayed unchanged and the playback assertion remained. See [the failed run](https://github.com/Thanatos9404/baatboard/actions/runs/50609335396) and [the next passing run](https://github.com/Thanatos9404/baatboard/actions/runs/50609597769).

### A transcript and its audio can agree on the wrong answer

If someone changes the Hindi for yes to mean no and regenerates the corresponding audio, a byte check alone can pass. An isolated rehearsal deliberately inverted the answer while keeping its other files aligned. The [review skill and independent expectations](https://github.com/Thanatos9404/baatboard/commit/5717a1f) caught it. The [mutation tests](../tests/vocabulary.test.mjs) protect the five quick replies, stable picture positions, print source and speech inventory. Mechanical checks cannot certify meaning or pronunciation.

## Before wider use

An actual field test should count the listener's independent understanding of a hidden target, including wrong agreements, help needed and abandoned attempts. Someone who cannot reliably signal may need a different communication method. The [field guide](field-guide.md) explains when to stop. No completed software test is evidence of patient benefit.
