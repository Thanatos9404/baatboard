declare const __AUDIO_INTEGRITY__: string
export type AudioBank = Map<string, Blob>
export function unpack(bytes: ArrayBuffer): AudioBank {
  const start = 4 + new DataView(bytes).getUint32(0, true)
  if (start < 6 || start > Math.min(16384, bytes.byteLength)) throw Error('Invalid speech index')
  const table = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, start - 4)))
  const bank: AudioBank = new Map()
  let next = 0
  for (const [key, pair] of Object.entries(table)) {
    if (!Array.isArray(pair) || pair.length !== 2 || !/^[a-z]+-(en|hi)\.mp3$/.test(key))
      throw Error('Invalid clip name')
    const [offset, length] = pair
    if (
      offset !== next ||
      !Number.isSafeInteger(length) ||
      length <= 0 ||
      start + offset + length > bytes.byteLength
    )
      throw Error('Invalid speech range')
    next += length
    bank.set(key, new Blob([bytes.slice(start + offset, start + next)], { type: 'audio/mpeg' }))
  }
  if (start + next !== bytes.byteLength || !bank.size) throw Error('Incomplete recordings')
  return bank
}

let loaded: AudioBank | undefined
let pending: Promise<AudioBank> | undefined
export function warmAudio() {
  if (!pending)
    pending = fetch('/audio.bin', { credentials: 'omit' })
      .then(async (response) => {
        if (!response.ok) throw Error('Speech unavailable')
        const bytes = await response.arrayBuffer()
        const hash = await crypto.subtle.digest('SHA-256', bytes)
        const digest = 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash)))
        if (digest !== __AUDIO_INTEGRITY__) throw Error('Recordings from a different build')
        loaded = unpack(bytes)
        return loaded
      })
      .catch((error) => {
        pending = undefined
        throw error
      })
  return pending
}

// The common path stays synchronous so mobile playback retains the tap gesture.
export function getAudio(name: string, receive: (data?: Blob) => void) {
  if (loaded) receive(loaded.get(name))
  else
    void warmAudio().then(
      (bank) => receive(bank.get(name)),
      () => receive(),
    )
}
