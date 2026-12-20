# Working on BaatBoard

BaatBoard lets someone who cannot speak tell a person beside them what they mean. Start with [the evidence](docs/research.md) and [the plan](docs/plan.md). Keep changes small enough to review by user task.

- **Respect authorship.** The person communicating owns the message. A partner may report a signal. A timer, key repeat, silence, audio playback or navigation must never confirm a message. A correction must be as reachable as confirmation. Stop and urgent help must remain direct and visible. The board has no way to contact anyone.
- **Keep words local.** No remote speech, analytics, history, patient identifiers, message URLs or message persistence. Cache only the versioned application files. Test with invented situations.
- Keep stable phrase IDs across touch, partner, switch, audio and print. Never reuse an ID for a different meaning. English and Hindi must agree. Flag human review needs. Free text stays verbatim. Do not make medical recommendations or imply outcome, consent or translation accuracy.
- Prefer a small pure state transition over UI-specific shortcuts. Add a regression case before a fix. Check touch, keyboard, 320 CSS px reflow, high zoom, language switching, offline reload and the paper fallback whenever relevant.
- Use the repository's local checks and existing dependencies. Document the exact checks run and what was unavailable. Keep private logs, credentials, participant correspondence and unpublished recordings out of this repository.

For a change to the message set, use the [board-vocabulary skill](.agents/skills/board-vocabulary/SKILL.md) and run `npm run vocabulary`. It checks the matching speech file and print source. Keep an independent expectation for the five quick responses and inspect moves against the previous catalog.

Before shipping, verify a clean install, smoke-test the actual published build without signing in, and check that the offline indicator corresponds to a complete cache. Do not replace a real test with a count in a document.
