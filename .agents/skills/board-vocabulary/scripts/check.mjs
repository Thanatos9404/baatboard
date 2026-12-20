import { readFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { digest, jsonAt, paperParts } from '../../../../scripts/paper-lock.mjs'

export function readBoard(root) {
  const catalog = jsonAt(join(root, 'src/phrases.json'))
  const manifest = jsonAt(join(root, 'src/voice-manifest.json'))
  const printed = jsonAt(join(root, 'docs/paper-lock.json'))
  const folder = join(root, 'recordings')
  const recordings = Object.fromEntries(
    readdirSync(folder).map((name) => [name, digest(readFileSync(join(folder, name)))]),
  )
  return { catalog, manifest, recordings, printed, files: paperParts(root) }
}

export function review({ catalog, manifest, recordings, printed, files }, before) {
  const seen = new Set(),
    expected = new Set(),
    problems = [],
    changed = []
  const previous = new Map(
    Object.entries(before ?? {}).flatMap(([group, cards]) =>
      cards.map((c, position) => [c.id, { ...c, group, position }]),
    ),
  )
  // This independent expectation is outside both the source list and the audio manifest.
  // A wording change to a quick response requires a separate meaning review.
  const protectedQuick = [
    ['yes', 'Yes', 'हाँ', 'Yes.', 'जी हाँ।'],
    ['no', 'No', 'नहीं', 'No.', 'जी नहीं।'],
    ['unsure', 'Not sure', 'पता नहीं', "I'm not sure.", 'मुझे ठीक से पता नहीं।'],
    ['stop', 'Stop', 'रुकिए', 'Please stop.', 'कृपया रुकिए।'],
    ['help', 'Help now', 'मदद चाहिए', 'I need help now.', 'मुझे अभी मदद चाहिए।'],
  ]
  const groups = ['quick', 'needs', 'feelings', 'people']
  if (!isDeepStrictEqual(Object.keys(catalog), groups)) problems.push('Group names or order changed')
  for (const group of groups) {
    const items = catalog[group]
    if (!Array.isArray(items) || items.length !== (group === 'quick' ? 5 : 6)) {
      problems.push('Unexpected number of choices in ' + group)
      continue
    }
    for (const [i, card] of items.entries()) {
      if (!card || typeof card.id !== 'string' || !/^[a-z]+$/.test(card.id)) {
        problems.push('Invalid card at ' + group + ' ' + i)
        continue
      }
      const id = card.id
      if (seen.has(id)) problems.push(id + ' has a duplicate ID')
      seen.add(id)
      const label = printed.labels[group]?.[i]
      if (label?.[0] !== id) problems.push(id + ' position differs from paper at ' + group + ' ' + i)
      if (
        group === 'quick' &&
        !isDeepStrictEqual(protectedQuick[i], [
          id,
          card.en?.[0],
          card.hi?.[0],
          card.en?.[1],
          card.hi?.[1],
        ])
      )
        problems.push(
          id +
            ' differs from its protected meaning. Verify label, sentence and playback before release.',
        )
      const after = { ...card, group, position: i }
      const earlier = previous.get(id)
      if (before && !isDeepStrictEqual(earlier, after)) {
        changed.push({ id, before: earlier ?? null, after })
        if (earlier && (earlier.group !== group || earlier.position !== i))
          problems.push(id + ' moved. Recheck the matching symbol and paper cell.')
      }
      for (const lang of ['en', 'hi']) {
        const pair = card[lang],
          key = id + '-' + lang + '.mp3'
        expected.add(key)
        const script = lang === 'en' ? /[A-Za-z]/u : /\p{Script=Devanagari}/u
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          pair.some((v) => typeof v !== 'string' || !script.test(v))
        ) {
          problems.push(id + ' has an incomplete ' + lang + ' pair')
          continue
        }
        if (label?.[lang === 'en' ? 1 : 2] !== pair[0])
          problems.push(id + ' ' + lang + ' label differs from the print source')
        if (manifest[key]?.text !== pair[1])
          problems.push(key + ' transcript does not match the sentence')
        if (!recordings[key] || recordings[key] !== manifest[key]?.sha256)
          problems.push(key + ' bytes missing or changed')
      }
    }
  }
  for (const id of previous.keys())
    if (!seen.has(id)) changed.push({ id, before: previous.get(id), after: null })
  for (const key of new Set([...Object.keys(manifest), ...Object.keys(recordings)])) {
    if (!expected.has(key)) problems.push('Unexpected recording or manifest entry ' + key)
  }
  for (const [path, hash] of Object.entries(files)) {
    if (hash !== printed.files[path]) problems.push('Paper needs review after changes to ' + path)
  }
  return {
    ok: !problems.length,
    humanReview: !problems.length
      ? 'Verify meaning and pronunciation before use in care'
      : 'Resolve discrepancies before use',
    cards: seen.size,
    recordings: expected.size,
    compared: Boolean(before),
    changed,
    problems,
    limit:
      'Mechanical checks only. Check meaning, symbol pairing, pronunciation and intent with people.',
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.length && !(args.length === 2 && args[0] === '--before'))
    throw Error('Usage: node check.mjs [--before earlier-phrases.json]')
  const result = review(readBoard(process.cwd()), args.length ? jsonAt(resolve(args[1])) : undefined)
  console.log(JSON.stringify(result, null, 2))
  if (!result.ok) process.exitCode = 1
}
