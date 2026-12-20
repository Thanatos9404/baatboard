# Build plan • 20 December 2026

## The first useful minute

Open a link, tap the illustrated pillow, let the person opposite read or hear the same request in Hindi or English, then check it. If they get it wrong, the original speaker can correct it. Put the phone in airplane mode and do it again. If a finger can't reach the screen, one partner can present choices and wait for a signal. If the battery dies, use the paper board.

**Primary design constraint.** An attempt to communicate is not proof that someone understood. A screen can make a correction easy. It cannot establish consent, summon assistance, diagnose a condition or make a clinical decision.

## Scope before implementation

1. Touch-first, bilingual, no login or instructions blocking the first choice. Keep Yes, No, Unsure, Stop and immediate help at hand. No automatic audio. No automatic language detection.
2. A shared choice vocabulary. Preserve IDs, visual order, corrections and two languages across touch, human-paced scanning, automatic single-switch scanning and paper. Separate immediate expression from a checked message.
3. A listener can repeat a phrase. The person can accept it, reject it or leave the exchange unresolved. No timeout, double press, key held down, sound completion or focus change may accept it.
4. Typed text is literal and transient. No machine translation or automatic clinical inferences. Explicit clear and reset. Do not preserve conversations across reloads.
5. Provide a usable fallback when audio, network, storage, printing or fine motor control is unavailable. A connection indicator must describe actual readiness. A paper key must work when the phone is off.
6. Make the core workflow discoverable in under a minute through the real interface, a small practice scenario, and a short demonstration. Avoid compulsory tours, splash screens, patient accounts, external analytics and speculative integrations.

## Architecture decisions

| Choice | Why | Failure to prevent |
| --- | --- | --- |
| Single-device web app with a versioned static build | Two adults already share a room. A URL, Android home screen or paper copy reaches more devices than a paired session. | Stale messages on another device, missing servers and logins |
| Pure transition model and exhaustive tests | A fixed vocabulary is a finite problem. Test the transition that gives meaning to a confirmation. | Different rules in partner and switch modes |
| Stable bilingual content, pre-rendered speech for core choices | Speech should still play after reload when the browser has no Hindi voice. | Cloud processing or translating words that were never selected |
| Responsive accessible HTML, print generated from the same data | Reuse actual labels and order. Keep typed text out of the print view. | Two inconsistent phrase lists after an edit |
| No sensor or camera interpretation | A person interprets an agreed signal, even if it is tiny. | A blink, fatigue or silence becoming an involuntary answer |

## Verification contract

- Exhaust every core phrase and access mode. Check unreachable actions, correction paths, ambiguous signals, discards and the difference between requesting help and sending an alert.
- Compare expected results to a separate oracle in generated action sequences. Exercise hold, repeat, accidental double press, pause, switch timing, interruption and resume in a real browser.
- Run keyboard, reduced-motion, high-zoom, narrow-screen, cross-engine and automated accessibility checks. Review the actual interface and paper visually. Mark untested devices and assistive technologies.
- Inspect generated assets and offline behavior. Block third-party requests, verify a cold start and a disconnected reload. Use a distinctive synthetic text canary to look for unintended retention or disclosure.
- Test a clean checkout. Require an unauthenticated live path, source, docs and an installable fallback. Retain regression cases for faults found during review.

## Codex workflow

Use the selected Codex desktop model for source synthesis, product trade-offs, implementation, test design and interpreting failures. Use scripts for enumeration, audio generation, file checks, builds, visual captures and measurements. The model chosen in the host is fixed during this work. Never claim an effort switch that isn't recorded. Keep raw conversations private and attach only task-specific, redacted evidence to the organizer. Re-evaluate the release as a stranger, including penalties for missing evidence and untested real-world assumptions.

**Stop conditions.** Do not publish a build that silently confirms a phrase, leaks user-entered content, fails when opened without an account, or claims to contact staff. Do not describe testing with simulated events as patient validation.
