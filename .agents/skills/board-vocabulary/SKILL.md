---
name: board-vocabulary
description: Review changes to BaatBoard’s bilingual message set, illustrated symbols, print labels and recorded sentences, or prepare a phrase edit for release. Skip unrelated UI and server work.
---

# BaatBoard vocabulary

A change to one line can make a device speak the opposite of the visible answer. Keep the speaker in control. Use invented examples only.

## Inspect the change

- From the project root run `node .agents/skills/board-vocabulary/scripts/check.mjs`. For a comparison with a known earlier catalog, add `--before path/to/earlier-phrases.json`. The check is read-only. Review the source diff for the requested IDs as well.
- Treat a red check as a release blocker for that content. A green check means the tracked files agree mechanically. Quick replies are also compared with separate fixed expectations. For a planned wording change to those five answers, get the meaning reviewed before updating the expectation. Do not loosen it to make a build green. It cannot tell whether two sentences mean the same thing or whether a person recognizes a symbol.
- For each changed ID, compare the **short label**, the full sentence in each language, the corresponding image cell, and what a listener would understand. Address negation, who is asking whom, urgency, certainty and requests that could sound like completed calls. Name an unsafe ambiguity even when every hash passes.
- Verify that the person can reject, pause or leave the message unresolved. Stop and help must be immediate. A timer, the listener's guess or a successful playback cannot confirm anything. Keep the ability to say no as direct as yes.

## Repair only what the user requested

- Keep a stable ID for the same meaning. Moving a card can put the wrong illustration under a label. The three picture sheets are read in rows of three. Keep the paper and screen in step.
- After editing spoken text, regenerate that pair following [the audio instructions](../../../docs/audio.md). Listen to both files. Do not edit a transcript or its digest just to silence a check. Ask a fluent human reviewer to verify changed wording and pronunciation before use in care.
- After changing labels, illustrations, print styles or the spelling key, run `npm run paper` with Playwright Chromium installed. Inspect the PDF and its QR code, then run `npm run check` and the relevant browser journeys. If a required tool is missing, report exactly what remains unverified.
- Return affected IDs, observed mismatches, the smallest safe correction, commands actually run and any unresolved review. For review-only requests leave the files unchanged. Never upload recordings, correspondence or chat logs as part of this skill.
