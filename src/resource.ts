// Only the standalone HTML file has an embedded, read-only asset index.
const raw = typeof document === 'undefined' ? null : document.getElementById('board-assets')
const embedded: Record<string, string> | null = raw?.textContent ? JSON.parse(raw.textContent) : null
export const portable = Boolean(embedded)
export const asset = (path: string) => embedded?.[path] ?? path

export async function audioBytes(): Promise<ArrayBuffer> {
  if (embedded) {
    const value = embedded['/audio.bin']
    if (!value) throw Error('Missing embedded speech')
    const bytes = atob(value.slice(value.indexOf(',') + 1))
    return Uint8Array.from(bytes, (c) => c.charCodeAt(0)).buffer
  }
  const response = await fetch('/audio.bin', { credentials: 'omit' })
  if (!response.ok) throw Error('Speech unavailable')
  return response.arrayBuffer()
}
